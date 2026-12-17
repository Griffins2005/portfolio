import * as THREE from "three";

/**
 * Lightmaps for the study.
 *
 * The Three.js scene is the only source of geometry. This module gives every static mesh a second
 * UV set (box-projected charts packed into one atlas), writes the scene out for Blender
 * (tools/bake/bake-room.py renders light into that atlas with Cycles), and at runtime swaps the
 * static materials for copies that take their diffuse light from the baked maps.
 *
 * Two maps share the atlas: "sky" (window + overcast sky) and "lamp" (desk lamp + screens). They
 * are mixed in the shader so the balance can be tuned without a rebake.
 */

export const LM_SIZE = 2048;
/** Empty texels kept around every chart so neighbours never bleed into each other. */
const PAD = 2;
/** Chart extents travel in the manifest as integers of this many metres (0.1 mm). */
const EXT_UNIT = 1e-4;
/** A chart may drift this far from the baked one before the bake is considered stale. */
const EXT_TOLERANCE = 6e-4;

export type BakeRole = "lm" | "occluder" | "skip";
export type BakeLayer = "sky" | "lamp";

export type LmChart = {
  mesh: number;
  minU: number;
  minV: number;
  extU: number;
  extV: number;
  density: number;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type LmLayout = {
  meshes: THREE.Mesh[];
  charts: LmChart[];
  /** Per mesh: which chart each vertex belongs to, and its position inside that chart in metres. */
  raw: { chart: Int32Array; uv: Float32Array }[];
};

export type BakeLight =
  | {
      kind: "point";
      layer: BakeLayer;
      position: number[];
      color: number[];
      /** Candela, the same number a THREE.PointLight takes. */
      intensity: number;
      radius: number;
    }
  | {
      kind: "area";
      layer: BakeLayer;
      position: number[];
      /** Direction the panel shines in. */
      normal: number[];
      width: number;
      height: number;
      color: number[];
      /** Radiance of the panel; a white wall facing it up close ends up about this bright. */
      radiance: number;
      /** A portal adds no light of its own: it marks the opening the sky shines through. */
      portal?: boolean;
    };

export type BakeManifest = {
  version: number;
  size: number;
  texelsPerMeter: number;
  charts: string;
  layers: Record<BakeLayer, { file: string; range: number }>;
};

function isStandard(material: THREE.Material): material is THREE.MeshStandardMaterial {
  return (material as THREE.MeshStandardMaterial).isMeshStandardMaterial === true;
}

function materialsOf(mesh: THREE.Mesh) {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}

/**
 * What a mesh does in the bake. `userData.bake` on the mesh or the nearest tagged ancestor wins;
 * untagged opaque PBR meshes are lightmapped, everything else (glass, sprites, sky) is left out.
 */
export function bakeRole(mesh: THREE.Mesh): BakeRole {
  let tag: BakeRole | undefined;
  for (let node: THREE.Object3D | null = mesh; node; node = node.parent) {
    if (!node.visible) return "skip";
    if (!tag && node.userData.bake) tag = node.userData.bake as BakeRole;
  }
  if (tag === "skip") return "skip";
  const materials = materialsOf(mesh);
  if (!materials.every(isStandard)) return "skip";
  if (tag) return tag;
  if (materials.some((material) => material.transparent)) return "skip";
  return "lm";
}

/**
 * Split every mesh into up to six planar charts (one per dominant face direction, measured in the
 * mesh's own frame so boxes unwrap into clean rectangles whatever their rotation).
 */
export function prepareCharts(meshes: THREE.Mesh[], track: (geometry: THREE.BufferGeometry) => THREE.BufferGeometry): LmLayout {
  const charts: LmChart[] = [];
  const raw: LmLayout["raw"] = [];
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const inverse = new THREE.Quaternion();
  const point = new THREE.Vector3();
  const seen = new Set<THREE.BufferGeometry>();

  meshes.forEach((mesh, meshIndex) => {
    if (mesh.geometry.index) mesh.geometry = track(mesh.geometry.toNonIndexed());
    else if (seen.has(mesh.geometry)) mesh.geometry = track(mesh.geometry.clone());
    seen.add(mesh.geometry);

    mesh.updateWorldMatrix(true, false);
    mesh.matrixWorld.decompose(position, rotation, scale);
    inverse.copy(rotation).invert();

    const source = mesh.geometry.getAttribute("position");
    const count = source.count;
    const local = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      point.fromBufferAttribute(source, i).applyMatrix4(mesh.matrixWorld).sub(position).applyQuaternion(inverse);
      local[i * 3] = point.x;
      local[i * 3 + 1] = point.y;
      local[i * 3 + 2] = point.z;
    }

    const chartOf = new Int32Array(count);
    const uv = new Float32Array(count * 2);
    const slots = [-1, -1, -1, -1, -1, -1];
    // lmScale sharpens or coarsens a whole mesh; lmFaces does it per face direction
    // (+x, -x, +y, -y, +z, -z in the mesh's own frame), e.g. to starve a wall's outdoor side.
    const scaleAll = (mesh.userData.lmScale as number | undefined) ?? 1;
    const perFace = mesh.userData.lmFaces as number[] | undefined;

    for (let tri = 0; tri < count; tri += 3) {
      const a = tri * 3;
      const ux = local[a + 3] - local[a];
      const uy = local[a + 4] - local[a + 1];
      const uz = local[a + 5] - local[a + 2];
      const vx = local[a + 6] - local[a];
      const vy = local[a + 7] - local[a + 1];
      const vz = local[a + 8] - local[a + 2];
      const normal = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      let axis = 0;
      if (Math.abs(normal[1]) > Math.abs(normal[axis])) axis = 1;
      if (Math.abs(normal[2]) > Math.abs(normal[axis])) axis = 2;
      const slot = axis * 2 + (normal[axis] < 0 ? 1 : 0);
      if (slots[slot] === -1) {
        slots[slot] = charts.length;
        const density = scaleAll * (perFace?.[slot] ?? 1);
        charts.push({ mesh: meshIndex, minU: Infinity, minV: Infinity, extU: -Infinity, extV: -Infinity, density, x: 0, y: 0, w: 1, h: 1 });
      }
      const chart = charts[slots[slot]];
      const uAxis = (axis + 1) % 3;
      const vAxis = (axis + 2) % 3;
      for (let corner = 0; corner < 3; corner += 1) {
        const vertex = tri + corner;
        const u = local[vertex * 3 + uAxis];
        const v = local[vertex * 3 + vAxis];
        chartOf[vertex] = slots[slot];
        uv[vertex * 2] = u;
        uv[vertex * 2 + 1] = v;
        chart.minU = Math.min(chart.minU, u);
        chart.minV = Math.min(chart.minV, v);
        // extU / extV hold the running maximum until the pass below turns them into extents.
        chart.extU = Math.max(chart.extU, u);
        chart.extV = Math.max(chart.extV, v);
      }
    }
    raw.push({ chart: chartOf, uv });
  });

  for (const chart of charts) {
    chart.extU = Math.max(EXT_UNIT, Math.round((chart.extU - chart.minU) / EXT_UNIT) * EXT_UNIT);
    chart.extV = Math.max(EXT_UNIT, Math.round((chart.extV - chart.minV) / EXT_UNIT) * EXT_UNIT);
  }
  return { meshes, charts, raw };
}

function tryPack(charts: LmChart[], size: number, texelsPerMeter: number, commit: boolean) {
  const dims = charts.map((chart) => ({
    w: Math.max(1, Math.ceil(chart.extU * texelsPerMeter * chart.density)),
    h: Math.max(1, Math.ceil(chart.extV * texelsPerMeter * chart.density)),
  }));
  const order = charts.map((_, index) => index).sort((a, b) => dims[b].h - dims[a].h || dims[b].w - dims[a].w || a - b);
  let x = 0;
  let y = 0;
  let row = 0;
  for (const index of order) {
    const w = dims[index].w + PAD * 2;
    const h = dims[index].h + PAD * 2;
    if (w > size) return false;
    if (x + w > size) {
      x = 0;
      y += row;
      row = 0;
    }
    if (y + h > size) return false;
    if (commit) {
      charts[index].x = x + PAD;
      charts[index].y = y + PAD;
      charts[index].w = dims[index].w;
      charts[index].h = dims[index].h;
    }
    x += w;
    row = Math.max(row, h);
  }
  return true;
}

/** Shelf-pack the charts at the highest whole texel density that fits. Returns texels per metre. */
export function packCharts(layout: LmLayout, size = LM_SIZE) {
  let low = 8;
  let high = 4096;
  if (!tryPack(layout.charts, size, low, false)) throw new Error("lightmap charts do not fit the atlas");
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (tryPack(layout.charts, size, mid, false)) low = mid;
    else high = mid;
  }
  tryPack(layout.charts, size, low, true);
  return low;
}

function toBase64(view: ArrayBufferView) {
  const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000) as unknown as number[]);
  }
  return btoa(binary);
}

function fromBase64(text: string) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Chart rectangles and sizes as the manifest stores them: [x, y, w, h, extU, extV] per chart. */
export function encodeCharts(layout: LmLayout) {
  const table = new Uint16Array(layout.charts.length * 6);
  layout.charts.forEach((chart, index) => {
    table.set([chart.x, chart.y, chart.w, chart.h, Math.round(chart.extU / EXT_UNIT), Math.round(chart.extV / EXT_UNIT)], index * 6);
  });
  return toBase64(table);
}

/**
 * Take the chart rectangles from a bake. Fails (and leaves the layout alone) when the room no
 * longer matches the geometry that was baked, so a stale bake is never stretched over new meshes.
 */
export function adoptCharts(layout: LmLayout, encoded: string) {
  const bytes = fromBase64(encoded);
  const table = new Uint16Array(bytes.buffer, 0, bytes.byteLength >> 1);
  if (table.length !== layout.charts.length * 6) return false;
  for (let index = 0; index < layout.charts.length; index += 1) {
    const chart = layout.charts[index];
    if (Math.abs(chart.extU - table[index * 6 + 4] * EXT_UNIT) > EXT_TOLERANCE) return false;
    if (Math.abs(chart.extV - table[index * 6 + 5] * EXT_UNIT) > EXT_TOLERANCE) return false;
  }
  layout.charts.forEach((chart, index) => {
    chart.x = table[index * 6];
    chart.y = table[index * 6 + 1];
    chart.w = table[index * 6 + 2];
    chart.h = table[index * 6 + 3];
  });
  return true;
}

/** Write the packed charts into each mesh as the `uv1` attribute the lightmaps sample. */
export function assignLightmapUVs(layout: LmLayout, size = LM_SIZE) {
  layout.meshes.forEach((mesh, meshIndex) => {
    const { chart: chartOf, uv } = layout.raw[meshIndex];
    const out = new Float32Array(uv.length);
    for (let vertex = 0; vertex < chartOf.length; vertex += 1) {
      const chart = layout.charts[chartOf[vertex]];
      out[vertex * 2] = (chart.x + ((uv[vertex * 2] - chart.minU) / chart.extU) * chart.w) / size;
      out[vertex * 2 + 1] = (chart.y + ((uv[vertex * 2 + 1] - chart.minV) / chart.extV) * chart.h) / size;
    }
    mesh.geometry.setAttribute("uv1", new THREE.BufferAttribute(out, 2));
  });
}

const textureMeans = new WeakMap<THREE.Texture, [number, number, number]>();

function srgbToLinear(value: number) {
  return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}

/** Mean linear colour of a texture: what a surface wearing it bounces back into the room. */
function textureMean(texture: THREE.Texture | null): [number, number, number] {
  if (!texture?.image) return [1, 1, 1];
  const cached = textureMeans.get(texture);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  let mean: [number, number, number] = [1, 1, 1];
  if (ctx) {
    ctx.drawImage(texture.image as CanvasImageSource, 0, 0, 32, 32);
    const { data } = ctx.getImageData(0, 0, 32, 32);
    let r = 0;
    let g = 0;
    let b = 0;
    let weight = 0;
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3] / 255;
      r += srgbToLinear(data[i] / 255) * alpha;
      g += srgbToLinear(data[i + 1] / 255) * alpha;
      b += srgbToLinear(data[i + 2] / 255) * alpha;
      weight += alpha;
    }
    if (weight > 0) mean = [r / weight, g / weight, b / weight];
  }
  textureMeans.set(texture, mean);
  return mean;
}

function describeMaterial(material: THREE.MeshStandardMaterial) {
  const map = textureMean(material.map);
  // bakeAlbedo: how much light the surface returns in the bake when that should differ from its looks.
  const albedo = material.userData.bakeAlbedo as number | undefined;
  const glow = textureMean(material.emissiveMap);
  return {
    color: albedo !== undefined ? [albedo, albedo, albedo] : [material.color.r * map[0], material.color.g * map[1], material.color.b * map[2]],
    emissive: [
      material.emissive.r * material.emissiveIntensity * glow[0],
      material.emissive.g * material.emissiveIntensity * glow[1],
      material.emissive.b * material.emissiveIntensity * glow[2],
    ],
    roughness: material.roughness,
    metalness: material.metalness,
  };
}

function describeMesh(mesh: THREE.Mesh, role: BakeRole) {
  const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  mesh.updateWorldMatrix(true, false);
  const source = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");
  const count = source.count;
  const pos = new Float32Array(count * 3);
  const nrm = new Float32Array(count * 3);
  const point = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < count; i += 1) {
    point.fromBufferAttribute(source, i).applyMatrix4(mesh.matrixWorld);
    pos.set([point.x, point.y, point.z], i * 3);
    if (normals) {
      point.fromBufferAttribute(normals, i).applyMatrix3(normalMatrix).normalize();
      nrm.set([point.x, point.y, point.z], i * 3);
    }
  }
  const materials = materialsOf(mesh) as THREE.MeshStandardMaterial[];
  const triMat = new Uint8Array(count / 3);
  if (materials.length > 1) {
    for (const group of geometry.groups) {
      const start = Math.floor(group.start / 3);
      const end = Math.min(triMat.length, Math.floor((group.start + group.count) / 3));
      triMat.fill(group.materialIndex ?? 0, start, end);
    }
  }
  const uv1 = geometry.getAttribute("uv1") as THREE.BufferAttribute | undefined;
  if (geometry !== mesh.geometry) geometry.dispose();
  return {
    name: mesh.name || mesh.parent?.name || "mesh",
    role,
    pos: toBase64(pos),
    nrm: normals ? toBase64(nrm) : null,
    uv: role === "lm" && uv1 ? toBase64(uv1.array as Float32Array) : null,
    triMat: toBase64(triMat),
    // bakeDark: the part glows on screen but should not light the room in the bake.
    mats: materials.map((material) => {
      const described = describeMaterial(material);
      return mesh.userData.bakeDark ? { ...described, emissive: [0, 0, 0] } : described;
    }),
  };
}

/** Everything Blender needs: geometry in world space, lightmap UVs, surface colours and lights. */
export function buildBakeScene(
  layout: LmLayout,
  occluders: THREE.Mesh[],
  rig: {
    lights: BakeLight[];
    world: { color: number[]; strength: number };
    /** Outdoor ground the sky bounces off before it reaches the ceiling. */
    ground?: { y: number; color: number[] };
    texelsPerMeter: number;
    size?: number;
  },
) {
  return JSON.stringify({
    version: 1,
    size: rig.size ?? LM_SIZE,
    texelsPerMeter: rig.texelsPerMeter,
    charts: encodeCharts(layout),
    // Lets the bake spend its 8-bit range on the faces people look at, not on outdoor walls.
    chartDensity: layout.charts.map((chart) => chart.density),
    lights: rig.lights,
    world: rig.world,
    ground: rig.ground ?? null,
    meshes: [
      ...layout.meshes.map((mesh) => describeMesh(mesh, "lm")),
      ...occluders.map((mesh) => describeMesh(mesh, "occluder")),
    ],
  });
}

export type LightmapSet = {
  sky: THREE.Texture;
  lamp: THREE.Texture;
  /** x scales the sky map, y the lamp map (already includes each map's stored range). */
  gain: { value: THREE.Vector2 };
  ranges: Record<BakeLayer, number>;
  dispose: () => void;
};

/** Fetch a bake and, if it still matches the room, lay its charts onto the meshes. */
export async function loadLightmaps(layout: LmLayout, base = "/room/bake"): Promise<LightmapSet | null> {
  let manifest: BakeManifest;
  try {
    const response = await fetch(`${base}/room-lm.json`, { cache: "no-cache" });
    if (!response.ok) return null;
    manifest = (await response.json()) as BakeManifest;
  } catch {
    return null;
  }
  if (!adoptCharts(layout, manifest.charts)) {
    console.warn("[room] The lightmap bake no longer matches the room geometry. Re-run tools/bake to refresh it.");
    return null;
  }
  assignLightmapUVs(layout, manifest.size);

  const loader = new THREE.TextureLoader();
  const load = async (file: string) => {
    const texture = await loader.loadAsync(`${base}/${file}`);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.channel = 1;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    return texture;
  };
  try {
    const [sky, lamp] = await Promise.all([load(manifest.layers.sky.file), load(manifest.layers.lamp.file)]);
    return {
      sky,
      lamp,
      gain: { value: new THREE.Vector2(1, 1) },
      ranges: { sky: manifest.layers.sky.range, lamp: manifest.layers.lamp.range },
      dispose: () => {
        sky.dispose();
        lamp.dispose();
      },
    };
  } catch {
    return null;
  }
}

const LIGHTMAP_CHUNK = /* glsl */ `
	// Baked surfaces take all of their diffuse light from the two lightmaps: no ambient, no
	// image-based diffuse, and (below) no direct diffuse. Live lights still add their speculars.
	irradiance = vec3( 0.0 );
	#include <lights_fragment_maps>
	#ifdef USE_LIGHTMAP
		vec3 lmSky = irradiance * lmGain.x;
		irradiance = lmSky + texture2D( lmLamp, vLightMapUv ).rgb * lmGain.y;
		// The reflection map is shot from one spot on the desk, so a surface tucked inside the
		// shelf would still "see" the bright window in it. Where the baked sky light does not
		// reach, that reflection cannot either: fade it out by how much sky the texel received.
		#if defined( RE_IndirectSpecular )
			float lmOpen = clamp( dot( lmSky, vec3( 0.3333 ) ) * 0.6, 0.0, 1.0 );
			radiance *= lmOpen;
			#ifdef USE_CLEARCOAT
				clearcoatRadiance *= lmOpen;
			#endif
		#endif
	#endif
	iblIrradiance = vec3( 0.0 );
`;

/**
 * Returns a function that maps a live material to its lightmapped twin (cached per material).
 * The twin keeps every map and parameter of the original.
 */
export function createBakedMaterials(set: LightmapSet, track: <T extends THREE.Material>(material: T) => T) {
  const cache = new Map<THREE.Material, THREE.Material>();
  const lamp = { value: set.lamp };
  return (source: THREE.Material) => {
    const hit = cache.get(source);
    if (hit) return hit;
    const material = track(source.clone()) as THREE.MeshStandardMaterial;
    material.lightMap = set.sky;
    material.lightMapIntensity = 1;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.lmLamp = lamp;
      shader.uniforms.lmGain = set.gain;
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", "uniform sampler2D lmLamp;\nuniform vec2 lmGain;\nvoid main() {")
        .replace("#include <lights_fragment_maps>", LIGHTMAP_CHUNK)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n\treflectedLight.directDiffuse = vec3( 0.0 );");
    };
    material.customProgramCacheKey = () => "room-lightmap";
    cache.set(source, material);
    return material;
  };
}
