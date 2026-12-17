import * as THREE from "three";
import africaJson from "@/lib/geo-africa.json";
import kenyaJson from "@/lib/geo-kenya.json";
import landJson from "@/lib/geo-land.json";

const earthVertex = `
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// From far off the Earth is the photograph of it, under its own weather. As the ground comes
// close the drawn map comes up through the photograph (the same coastlines, now with countries
// and then counties), because no photograph this size holds a county. Nothing is swapped: one
// surface, read two ways, mixed by how near the lens is.
const earthFragment = `
  uniform sampler2D map;
  uniform sampler2D detail;
  uniform vec4 detailBox;
  uniform sampler2D photo;
  uniform float photoReady;
  uniform sampler2D cloudMap;
  uniform float cloudReady;
  uniform float drawn;
  uniform float cloudCover;
  uniform vec3 sunDir;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 chart = texture2D(map, vUv).rgb;
    // East Africa is drawn a second time, nine times finer, for the descent onto it.
    vec2 d = (vUv - detailBox.xy) / detailBox.zw;
    float inside = smoothstep(0.0, 0.05, d.x) * smoothstep(0.0, 0.05, 1.0 - d.x) * smoothstep(0.0, 0.05, d.y) * smoothstep(0.0, 0.05, 1.0 - d.y);
    if (inside > 0.0) chart = mix(chart, texture2D(detail, d).rgb, inside);
    float ocean = smoothstep(0.02, 0.16, chart.b - max(chart.r, chart.g * 0.92));
    vec3 seen = texture2D(photo, vUv).rgb;
    // The photograph is exposed for print; lift it to how the day side looks to the eye.
    seen = seen * 2.1 + vec3(0.0, 0.012, 0.035) * ocean;
    seen = mix(chart, seen, photoReady);
    float amount = drawn * mix(1.0, 0.86, photoReady);
    vec3 base = mix(seen, chart, amount);
    vec3 light = normalize(sunDir);
    vec3 view = normalize(cameraPosition - vWorld);
    float ndl = dot(n, light);
    // Day into night through the air: a soft edge, not a line.
    float lit = smoothstep(-0.1, 0.4, ndl);
    vec3 col = base * (0.015 + lit);
    float cloud = texture2D(cloudMap, vUv).a * cloudReady * cloudCover;
    col = mix(col, vec3(0.92, 0.94, 0.97) * (0.02 + lit), cloud * 0.92);
    vec3 halfVec = normalize(light + view);
    col += vec3(1.0, 0.95, 0.84) * pow(max(dot(n, halfVec), 0.0), 140.0) * ocean * (1.0 - cloud) * (1.0 - drawn) * 0.5;
    // Air between the eye and the ground: there is more of it toward the limb, lit by the same sun.
    float ndv = max(dot(n, view), 0.0);
    float air = pow(1.0 - ndv, 2.4);
    col = mix(col, vec3(0.2, 0.42, 0.95) * (0.03 + lit), air * 0.8 * (1.0 - drawn * 0.6));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// The air above a planet's edge. For each line of sight it works out how close that line passes
// to the ground and thins the glow with that height, so the limb fades into space the way an
// atmosphere does and has no outline.
const haloFragment = `
  uniform vec3 centre;
  uniform float ground;
  uniform float top;
  uniform vec3 sunDir;
  uniform vec3 inner;
  uniform vec3 outer;
  uniform float amount;
  varying vec3 vWorld;
  void main() {
    vec3 from = cameraPosition - centre;
    vec3 along = normalize(vWorld - cameraPosition);
    vec3 nearest = from - dot(from, along) * along;
    float height = clamp((length(nearest) - ground) / (top - ground), 0.0, 1.0);
    float density = exp(-height * 5.0) * (1.0 - smoothstep(0.55, 1.0, height));
    float lit = smoothstep(-0.3, 0.35, dot(normalize(nearest), normalize(sunDir)));
    gl_FragColor = vec4(mix(inner, outer, density), density * lit * 0.85 * amount);
    #include <colorspace_fragment>
  }
`;

type Ring = [number, number][];

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function asRings(value: unknown): Ring[] {
  const rings: Ring[] = [];
  const visit = (node: unknown) => {
    if (!Array.isArray(node) || node.length === 0) return;
    if (typeof node[0] === "number") return;
    if (Array.isArray(node[0]) && typeof node[0][0] === "number") {
      rings.push(node as Ring);
      return;
    }
    for (const child of node) visit(child);
  };
  visit(value);
  return rings;
}

function project(lon: number, lat: number, width: number, height: number) {
  return { x: ((lon + 180) / 360) * width, y: ((90 - lat) / 180) * height };
}

function paintRing(ctx: CanvasRenderingContext2D, ring: Ring, width: number, height: number, fill: string | null, stroke: string | null, lineWidth: number) {
  let part: Ring = [];
  const flush = () => {
    if (part.length < 3) {
      part = [];
      return;
    }
    ctx.beginPath();
    part.forEach(([lon, lat], index) => {
      const point = project(lon, lat, width, height);
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
    part = [];
  };
  for (const point of ring) {
    const prev = part[part.length - 1];
    if (prev && Math.abs(point[0] - prev[0]) > 180) flush();
    part.push(point);
  }
  flush();
}

function paintOpen(ctx: CanvasRenderingContext2D, ring: Ring, width: number, height: number, stroke: string, lineWidth: number) {
  ctx.beginPath();
  let drawing = false;
  for (let index = 0; index < ring.length; index += 1) {
    const [lon, lat] = ring[index];
    const prev = ring[index - 1];
    const point = project(lon, lat, width, height);
    if (!drawing || (prev && Math.abs(lon - prev[0]) > 180)) {
      ctx.moveTo(point.x, point.y);
      drawing = true;
    } else ctx.lineTo(point.x, point.y);
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function countryColor(name: string) {
  if (name === "Kenya") return "#c4a15a";
  let seed = 0;
  for (const char of name) seed = (seed * 33 + char.charCodeAt(0)) % 997;
  const tilt = seed / 997;
  const dry = name === "Egypt" || name === "Libya" || name === "Algeria" || name === "Sudan" || name === "Niger" || name === "Chad" || name === "Mali" || name === "Mauritania" || name === "W. Sahara";
  if (dry) return `rgb(${150 + tilt * 28}, ${126 + tilt * 18}, ${78 + tilt * 12})`;
  return `rgb(${78 + tilt * 36}, ${108 + tilt * 28}, ${52 + tilt * 14})`;
}

type MapWindow = { lon0: number; lon1: number; latTop: number; latBottom: number };

/** The whole world by default; with a window, just that part of it, filling the canvas. */
export function paintEarth(canvas: HTMLCanvasElement, view?: MapWindow) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("earth");
  // Everything below draws onto a world-sized sheet; a window slides that sheet under the canvas.
  const width = view ? (canvas.width * 360) / (view.lon1 - view.lon0) : canvas.width;
  const height = view ? (canvas.height * 180) / (view.latTop - view.latBottom) : canvas.height;
  if (view) ctx.translate(-((view.lon0 + 180) / 360) * width, -((90 - view.latTop) / 180) * height);
  const ocean = ctx.createLinearGradient(0, 0, 0, height);
  ocean.addColorStop(0, "#16324c");
  ocean.addColorStop(0.18, "#1a5278");
  ocean.addColorStop(0.5, "#1e6f9a");
  ocean.addColorStop(0.82, "#184e78");
  ocean.addColorStop(1, "#14283c");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, width, height);

  const land = landJson as unknown as { rings: Ring[] };
  for (const ring of land.rings) paintRing(ctx, ring, width, height, "#6d8a52", null, 0);
  ctx.lineJoin = "round";
  for (const ring of land.rings) paintRing(ctx, ring, width, height, null, "rgba(28, 36, 24, 0.45)", Math.max(1, width / 1400));

  const africa = africaJson as unknown as Record<string, unknown>;
  for (const [name, value] of Object.entries(africa)) {
    for (const ring of asRings(value)) paintRing(ctx, ring, width, height, countryColor(name), null, 0);
  }
  for (const value of Object.values(africa)) {
    for (const ring of asRings(value)) paintRing(ctx, ring, width, height, null, "rgba(36, 28, 16, 0.72)", Math.max(1, width / 1600));
  }

  const kenya = kenyaJson as unknown as { arcs: Ring[]; uasin: Ring };
  for (const arc of kenya.arcs) paintOpen(ctx, arc, width, height, "rgba(62, 44, 22, 0.8)", Math.max(1, width / 1800));
  paintOpen(ctx, kenya.uasin, width, height, "rgba(120, 78, 18, 0.95)", Math.max(1.4, width / 1200));

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const index = (y * canvas.width + x) * 4;
      const fine = hash(x, y);
      const broad = hash(x >> 3, y >> 3);
      const shade = 0.94 + fine * 0.04 + broad * 0.04;
      image.data[index] = Math.min(255, image.data[index] * shade);
      image.data[index + 1] = Math.min(255, image.data[index + 1] * shade);
      image.data[index + 2] = Math.min(255, image.data[index + 2] * shade);
    }
  }
  ctx.putImageData(image, 0, 0);
}

type MapLoader = (ready: { value: number }) => THREE.Texture;

export function createPlanetMaterials(sunDir: THREE.Vector3, load: { photo: MapLoader; clouds: MapLoader }) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  paintEarth(canvas);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  // The arrival comes down on Kenya until the lens is a metre off the ground, where the world map
  // would be magnified twelve times. This window is drawn at nine times the density.
  const region: MapWindow = { lon0: 16, lon1: 56, latTop: 20, latBottom: -20 };
  const close = document.createElement("canvas");
  close.width = 2048;
  close.height = 2048;
  paintEarth(close, region);
  const detail = new THREE.CanvasTexture(close);
  detail.colorSpace = THREE.SRGBColorSpace;
  detail.anisotropy = 8;
  const photoReady = { value: 0 };
  const cloudReady = { value: 0 };
  const uniforms = {
    map: { value: map },
    detail: { value: detail },
    // Left, bottom, width, height of the window in the globe's texture coordinates.
    detailBox: {
      value: new THREE.Vector4(
        (region.lon0 + 180) / 360,
        (region.latBottom + 90) / 180,
        (region.lon1 - region.lon0) / 360,
        (region.latTop - region.latBottom) / 180,
      ),
    },
    photo: { value: load.photo(photoReady) },
    photoReady,
    cloudMap: { value: load.clouds(cloudReady) },
    cloudReady,
    /** 0 from orbit, 1 close to the ground: how much of the drawn map shows through the photograph. */
    drawn: { value: 0 },
    cloudCover: { value: 1 },
    sunDir: { value: sunDir.clone().normalize() },
  };
  const earth = new THREE.ShaderMaterial({ vertexShader: earthVertex, fragmentShader: earthFragment, uniforms });
  return {
    earth,
    uniforms,
    dispose() {
      map.dispose();
      detail.dispose();
      earth.dispose();
    },
  };
}

export function createHaloMaterial(centre: THREE.Vector3, ground: number, top: number, sunDir: THREE.Vector3, inner: string, outer: string) {
  const uniforms = {
    centre: { value: centre.clone() },
    ground: { value: ground },
    top: { value: top },
    sunDir: { value: sunDir.clone().normalize() },
    inner: { value: new THREE.Color(inner) },
    outer: { value: new THREE.Color(outer) },
    amount: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: earthVertex,
    fragmentShader: haloFragment,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
  });
  return { material, uniforms };
}
