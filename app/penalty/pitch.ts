import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Quality } from "../room/quality";

/*
 * A night penalty at a lit stadium. Units are metres; the goal line is z = 0, the mouth spans
 * x ±3.66 and y 0–2.44, and the spot is 11 m out at z = 11. The kicker runs towards -z.
 */
const GOAL_W = 7.32;
const GOAL_H = 2.44;
const POST = 0.06;
const SPOT = new THREE.Vector3(0, 0.11, 11);
const BALL_R = 0.11;
// Retargeted CMU 11_01 kick: the right toe meets the ball 1.45 s into the clip, here in model space.
const CONTACT_TIME = 1.45;
const CONTACT_LOCAL = new THREE.Vector3(-1.4, 0, 2.3);
const FLIGHT = 0.56;
const FADE_AT = 5.1;
const LEAVE_AT = 5.9;
// The floodlight the camera finally turns into, behind the penalty spot.
const FLOOD = new THREE.Vector3(-17, 31, 52);

export type PitchHandle = {
  ready: Promise<void>;
  /** Target in goal coordinates (x across, y up), clamped inside the frame. */
  setTarget: (x: number, y: number) => void;
  nudge: (dx: number, dy: number) => void;
  /** Screen position (client px) to goal coordinates, or null outside the goal mouth. */
  pickGoal: (clientX: number, clientY: number) => { x: number; y: number } | null;
  shoot: () => boolean;
  dispose: () => void;
};

export const GOAL_LIMITS = { x: GOAL_W / 2 - BALL_R - POST, yMin: BALL_R + 0.05, yMax: GOAL_H - BALL_R - 0.04 };

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const clamp = THREE.MathUtils.clamp;

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function grassTexture() {
  return canvasTexture(512, 512, (g) => {
    g.fillStyle = "#3f7a33";
    g.fillRect(0, 0, 512, 512);
    const img = g.getImageData(0, 0, 512, 512);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 34;
      const blade = Math.random() < 0.08 ? 18 : 0;
      img.data[i] += n * 0.6;
      img.data[i + 1] += n + blade;
      img.data[i + 2] += n * 0.4;
    }
    g.putImageData(img, 0, 0);
  });
}

// Classic 32-panel ball: a dark pentagon around each of the 12 icosahedron vertices, seams between panels.
function ballTexture() {
  const phi = (1 + Math.sqrt(5)) / 2;
  const verts = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ].map((v) => new THREE.Vector3(...v).normalize());
  const neighbours = verts.map((v) => verts.filter((u) => u !== v && u.dot(v) > 0.4));
  // Hexagon centres: normalised centroids of the 20 icosahedron faces.
  const hexes: THREE.Vector3[] = [];
  verts.forEach((a, i) => neighbours[i].forEach((b) => neighbours[i].forEach((c) => {
    if (b !== c && b.dot(c) > 0.4) {
      const m = a.clone().add(b).add(c).normalize();
      if (!hexes.some((h) => h.dot(m) > 0.999)) hexes.push(m);
    }
  })));
  const centres = [...verts.map((v) => ({ v, dark: true })), ...hexes.map((v) => ({ v, dark: false }))];
  return canvasTexture(1024, 512, (g) => {
    const img = g.createImageData(1024, 512);
    const p = new THREE.Vector3();
    for (let y = 0; y < 512; y++) {
      const lat = (0.5 - (y + 0.5) / 512) * Math.PI;
      for (let x = 0; x < 1024; x++) {
        const lon = ((x + 0.5) / 1024) * Math.PI * 2;
        p.set(-Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
        let best = -2;
        let second = -2;
        let dark = false;
        for (const c of centres) {
          // Pentagons are smaller than hexagons on a truncated icosahedron: weight their reach.
          const d = p.dot(c.v) * (c.dark ? 1 : 0.985);
          if (d > best) {
            second = best;
            best = d;
            dark = c.dark;
          } else if (d > second) second = d;
        }
        const seam = best - second < 0.006;
        const v = seam ? 70 : dark ? 26 : 236;
        const i = (y * 1024 + x) * 4;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = dark && !seam ? 30 : v - 4;
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  });
}

function netTexture() {
  const t = canvasTexture(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    g.strokeStyle = "rgba(240,240,236,1)";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(32, 0);
    g.lineTo(32, 64);
    g.moveTo(0, 32);
    g.lineTo(64, 32);
    g.stroke();
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function crowdTexture() {
  const t = canvasTexture(1024, 256, (g) => {
    g.fillStyle = "#15171c";
    g.fillRect(0, 0, 1024, 256);
    const shirts = ["#b8221c", "#c9c4b8", "#1d2f55", "#202020", "#c79a2a", "#7a1d1a", "#e7e2d6", "#2a5a3a"];
    for (let row = 0; row < 16; row++) {
      for (let x = 0; x < 1024; x += 6 + Math.random() * 3) {
        if (Math.random() < 0.12) continue;
        const y = row * 16 + 4 + Math.random() * 3;
        g.fillStyle = shirts[(Math.random() * shirts.length) | 0];
        g.fillRect(x, y + 5, 5, 7);
        g.fillStyle = Math.random() < 0.5 ? "#3a2a22" : "#6b4a36";
        g.fillRect(x + 1, y, 3, 4);
      }
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function glowTexture() {
  return canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,250,235,1)");
    r.addColorStop(0.18, "rgba(255,240,210,0.65)");
    r.addColorStop(0.5, "rgba(255,230,190,0.12)");
    r.addColorStop(1, "rgba(255,230,190,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
}

function ribbon(points: THREE.Vector2[], width: number, closed = false) {
  const pos: number[] = [];
  const idx: number[] = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const d = b.clone().sub(a).normalize();
    const nx = -d.y * width / 2;
    const nz = d.x * width / 2;
    pos.push(points[i].x + nx, 0, points[i].y + nz, points[i].x - nx, 0, points[i].y - nz);
    if (i < n - 1 || closed) {
      const j = (i + 1) % n;
      idx.push(i * 2, j * 2, i * 2 + 1, i * 2 + 1, j * 2, j * 2 + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function markings() {
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const lines: THREE.BufferGeometry[] = [];
  const w = 0.12;
  lines.push(ribbon([v(-34, 0), v(34, 0)], w));
  lines.push(ribbon([v(-9.16, 0), v(-9.16, 5.5), v(9.16, 5.5), v(9.16, 0)], w));
  lines.push(ribbon([v(-20.16, 0), v(-20.16, 16.5), v(20.16, 16.5), v(20.16, 0)], w));
  const arc: THREE.Vector2[] = [];
  const half = Math.acos(5.5 / 9.15);
  for (let i = 0; i <= 28; i++) {
    const a = -half + (2 * half * i) / 28;
    arc.push(v(Math.sin(a) * 9.15, 11 + Math.cos(a) * 9.15));
  }
  lines.push(ribbon(arc, w));
  const spot: THREE.Vector2[] = [];
  for (let i = 0; i < 20; i++) spot.push(v(Math.cos((i / 20) * Math.PI * 2) * 0.06, 11 + Math.sin((i / 20) * Math.PI * 2) * 0.06));
  lines.push(ribbon(spot, 0.12, true));
  const mat = new THREE.MeshStandardMaterial({ color: 0xe9e9e2, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
  const group = new THREE.Group();
  for (const geo of lines) {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = 0.004;
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

type Net = { group: THREE.Group; bulge: (x: number, y: number, amount: number) => void };

function goalFrame(): Net {
  const group = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.35, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.6 });
  const post = new THREE.CylinderGeometry(POST, POST, GOAL_H + POST, 20);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(post, white);
    m.position.set(s * (GOAL_W / 2 + POST), (GOAL_H + POST) / 2, 0);
    m.castShadow = true;
    group.add(m);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(POST, POST, GOAL_W + POST * 4, 20), white);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, GOAL_H + POST, 0);
  bar.castShadow = true;
  group.add(bar);
  // Back stanchions: a frame 2 m deep at the ground and 1 m under the roof.
  const tube = (a: THREE.Vector3, b: THREE.Vector3, r = 0.025) => {
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), dark);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    group.add(m);
  };
  const X = GOAL_W / 2 + POST;
  for (const s of [-1, 1]) {
    tube(new THREE.Vector3(s * X, GOAL_H, 0), new THREE.Vector3(s * X, GOAL_H, -1));
    tube(new THREE.Vector3(s * X, GOAL_H, -1), new THREE.Vector3(s * X, 0, -2));
    tube(new THREE.Vector3(s * X, 0.02, 0), new THREE.Vector3(s * X, 0.02, -2));
  }
  tube(new THREE.Vector3(-X, GOAL_H, -1), new THREE.Vector3(X, GOAL_H, -1));
  tube(new THREE.Vector3(-X, 0.02, -2), new THREE.Vector3(X, 0.02, -2));

  const tex = netTexture();
  const netMat = (rx: number, ry: number) => {
    const t = tex.clone();
    t.needsUpdate = true;
    t.repeat.set(rx / 0.12, ry / 0.12);
    return new THREE.MeshStandardMaterial({ map: t, alphaMap: t, alphaTest: 0.35, transparent: false, side: THREE.DoubleSide, roughness: 0.9, color: 0xdedbd4 });
  };
  // Roof, sides and the sloped back panel; the back panel is subdivided so the ball can stretch it.
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, 1), netMat(2 * X, 1));
  roof.rotation.x = -Math.PI / 2;
  roof.position.set(0, GOAL_H, -0.5);
  group.add(roof);
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2, 0), new THREE.Vector2(1, GOAL_H), new THREE.Vector2(0, GOAL_H)]);
    const geo = new THREE.ShapeGeometry(shape);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, geo.attributes.position.getX(i) / 2, geo.attributes.position.getY(i) / GOAL_H);
    const side = new THREE.Mesh(geo, netMat(2, GOAL_H));
    side.rotation.y = Math.PI / 2;
    side.position.set(s * X, 0, 0);
    group.add(side);
  }
  const slope = Math.hypot(1, GOAL_H);
  const backGeo = new THREE.PlaneGeometry(2 * X, slope, 36, 14);
  const back = new THREE.Mesh(backGeo, netMat(2 * X, slope));
  back.position.set(0, GOAL_H / 2, -1.5);
  back.rotation.x = -Math.atan2(1, GOAL_H);
  group.add(back);
  const rest = Float32Array.from(backGeo.attributes.position.array);
  const bulge = (x: number, y: number, amount: number) => {
    const p = backGeo.attributes.position;
    const v = (y / GOAL_H - 0.5) * slope;
    for (let i = 0; i < p.count; i++) {
      const dx = rest[i * 3] - x;
      const dy = rest[i * 3 + 1] - v;
      // Pinned at the frame: the stretch fades to zero at the edges of the panel.
      const edge = Math.min(1, (X - Math.abs(rest[i * 3])) / 0.6, (slope / 2 - Math.abs(rest[i * 3 + 1])) / 0.4);
      p.setZ(i, -amount * Math.exp(-(dx * dx + dy * dy) / 0.5) * Math.max(0, edge));
    }
    p.needsUpdate = true;
  };
  return { group, bulge };
}

function stadium(scene: THREE.Scene, glow: THREE.Texture) {
  const crowd = crowdTexture();
  const concrete = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.95 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2c2f36, emissive: 0x0c0d10, roughness: 0.8, side: THREE.DoubleSide });
  const stand = (cx: number, cz: number, length: number, yaw: number) => {
    const g = new THREE.Group();
    const depth = 26;
    const rise = 17;
    const slope = Math.hypot(depth, rise);
    const t = crowd.clone();
    t.needsUpdate = true;
    t.repeat.set(length / 40, 1);
    const seats = new THREE.Mesh(
      new THREE.PlaneGeometry(length, slope),
      new THREE.MeshStandardMaterial({ map: t, roughness: 1, color: 0x9a9a9a }),
    );
    seats.position.set(0, 1.2 + rise / 2, -depth / 2);
    seats.rotation.x = -Math.PI / 2 + Math.atan2(rise, depth);
    g.add(seats);
    const board = new THREE.Mesh(new THREE.BoxGeometry(length, 1.1, 0.2), new THREE.MeshStandardMaterial({ color: 0x0d1f3a, emissive: 0x1b3a72, emissiveIntensity: 0.6, roughness: 0.5 }));
    board.position.set(0, 0.55, 1.5);
    g.add(board);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(length, 1.2, 0.4), concrete);
    wall.position.set(0, 0.6, 0);
    g.add(wall);
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(length + 6, depth + 8), roofMat);
    roof.rotation.x = Math.PI / 2 + 0.08;
    roof.position.set(0, rise + 7.5, -depth / 2 + 1);
    g.add(roof);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(length, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: 0xfff1d8 }));
    strip.position.set(0, rise + 6.6, 2.6);
    g.add(strip);
    g.position.set(cx, 0, cz);
    g.rotation.y = yaw;
    scene.add(g);
  };
  stand(0, -9, 92, 0);
  stand(0, 62, 92, Math.PI);
  stand(-44, 26, 80, Math.PI / 2);
  stand(44, 26, 80, -Math.PI / 2);
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.7, metalness: 0.3 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6e4 });
  for (const [x, z] of [[-17, -14], [17, -14], [-17, 52], [17, 52]] as const) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 30, 10), mastMat);
    mast.position.set(x * 2.6, 15, z < 0 ? z - 16 : z + 16);
    scene.add(mast);
    const head = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(7, 3.6, 0.4), mastMat);
    head.add(frame);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.1), lampMat);
        lamp.position.set(-2.8 + c * 1.12, -1.15 + r * 1.15, 0.25);
        head.add(lamp);
      }
    }
    const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    flare.scale.set(26, 26, 1);
    flare.position.z = 0.6;
    head.add(flare);
    head.position.set(mast.position.x, 31, mast.position.z);
    head.lookAt(0, 0, 18);
    scene.add(head);
  }
}

export function mountPitch(
  canvas: HTMLCanvasElement,
  options: { quality: Quality; reducedMotion: boolean; onScored: () => void; onLeave: () => void; onFade: (white: number) => void },
): PitchHandle {
  let alive = true;
  const deviceRatio = window.devicePixelRatio || 1;
  const cap = options.quality === "hifi" ? Math.min(deviceRatio, 2) : options.quality === "lite" ? 1 : Math.min(deviceRatio, 1.5);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: deviceRatio < 1.5, powerPreference: "high-performance" });
  renderer.setPixelRatio(cap);
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = options.quality !== "lite";
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070a12);
  scene.fog = new THREE.Fog(0x0a0d16, 60, 160);
  let baseFov = 38;
  const camera = new THREE.PerspectiveCamera(baseFov, canvas.clientWidth / canvas.clientHeight, 0.1, 400);

  scene.add(new THREE.HemisphereLight(0x8fa4c8, 0x1d2a16, 0.55));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.6);
  key.position.set(-26, 34, 40);
  key.target.position.set(0, 0, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 10, far: 110 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xe8eeff, 1.1);
  fill.position.set(30, 30, -24);
  scene.add(fill);

  const grass = grassTexture();
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  grass.repeat.set(36, 36);
  const pitchGeo = new THREE.PlaneGeometry(90, 90, 1, 180);
  // Mowing stripes 5.5 m wide across the length, soft-edged as a roller leaves them.
  const colors: number[] = [];
  const pp = pitchGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const z = -pp.getY(i) + 26;
    const band = Math.floor((z + 100) / 5.5) % 2 === 0 ? 1 : 0.8;
    colors.push(band, band, band);
  }
  pitchGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const pitch = new THREE.Mesh(pitchGeo, new THREE.MeshStandardMaterial({ map: grass, vertexColors: true, roughness: 0.95 }));
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.z = 26;
  pitch.receiveShadow = true;
  scene.add(pitch);
  scene.add(markings());
  const net = goalFrame();
  scene.add(net.group);
  const glow = glowTexture();
  stadium(scene, glow);

  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 40, 24), new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.42 }));
  ball.castShadow = true;
  ball.position.copy(SPOT);
  scene.add(ball);

  const reticle = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false });
  reticle.add(new THREE.Mesh(new THREE.RingGeometry(0.2, 0.235, 48), ringMat));
  reticle.add(new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), ringMat));
  reticle.renderOrder = 5;
  reticle.position.set(0, 1.2, 0.05);
  scene.add(reticle);
  const target = new THREE.Vector2(-1.9, 1.5);


  // Characters.
  type Actor = { root: THREE.Object3D; mover: THREE.Group; mixer: THREE.AnimationMixer; actions: Record<string, THREE.AnimationAction>; curves: Record<string, { times: Float32Array; xz: Float32Array }>; hips: THREE.Object3D | null };
  let kicker: Actor | null = null;
  let keeper: Actor | null = null;
  const kickerBase = new THREE.Group();
  kickerBase.rotation.y = Math.PI;
  const contact = CONTACT_LOCAL.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  kickerBase.position.set(SPOT.x - contact.x, 0, SPOT.z - contact.z);
  scene.add(kickerBase);
  const keeperBase = new THREE.Group();
  keeperBase.position.set(0, 0, 0.35);
  scene.add(keeperBase);

  const makeActor = (source: THREE.Object3D, clips: THREE.AnimationClip[], parent: THREE.Group, kit?: { shirt: number; shorts: number }): Actor => {
    const root = cloneSkinned(source);
    const mover = new THREE.Group();
    mover.add(root);
    parent.add(mover);
    root.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshStandardMaterial[];
      const next = mats.map((m) => {
        const c = m.clone();
        // Skin, shoes and clothes are solid; only hair, brows and lashes keep their cut-out edges.
        c.transparent = false;
        c.depthWrite = true;
        c.alphaTest = /body|shoes|Kit/.test(m.name) ? 0 : 0.5;
        if (kit && m.name === "Kit.shirt") c.color.setHex(kit.shirt);
        if (kit && m.name === "Kit.shorts") c.color.setHex(kit.shorts);
        return c;
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0];
    });
    const mixer = new THREE.AnimationMixer(root);
    const actions: Record<string, THREE.AnimationAction> = {};
    const curves: Actor["curves"] = {};
    for (const source of clips) {
      const clip = source.clone();
      // Root motion comes out of the hips track and moves the whole figure, so clips can blend in place.
      const track = clip.tracks.find((t) => /Hips\.position$/.test(t.name));
      if (track) {
        const v = track.values;
        const xz = new Float32Array((v.length / 3) * 2);
        const x0 = v[0];
        const z0 = v[2];
        for (let i = 0; i < v.length / 3; i++) {
          xz[i * 2] = v[i * 3] - x0;
          xz[i * 2 + 1] = v[i * 3 + 2] - z0;
          v[i * 3] = x0;
          v[i * 3 + 2] = z0;
        }
        curves[clip.name] = { times: Float32Array.from(track.times), xz };
      }
      actions[clip.name] = mixer.clipAction(clip);
    }
    let hips: THREE.Object3D | null = null;
    root.traverse((o) => {
      if (!hips && /Hips$/.test(o.name)) hips = o;
    });
    return { root, mover, mixer, actions, curves, hips };
  };
  const rootAt = (actor: Actor, name: string, time: number, out: THREE.Vector2) => {
    const c = actor.curves[name];
    if (!c) return out.set(0, 0);
    const t = c.times;
    let i = 0;
    while (i < t.length - 2 && t[i + 1] < time) i++;
    const f = clamp((time - t[i]) / Math.max(1e-6, t[i + 1] - t[i]), 0, 1);
    return out.set(c.xz[i * 2] + (c.xz[i * 2 + 2] - c.xz[i * 2]) * f, c.xz[i * 2 + 1] + (c.xz[i * 2 + 3] - c.xz[i * 2 + 1]) * f);
  };

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const ready = loader.loadAsync("/penalty/player.glb").then((gltf) => {
    if (!alive) return;
    kicker = makeActor(gltf.scene, gltf.animations, kickerBase);
    keeper = makeActor(gltf.scene, gltf.animations, keeperBase, { shirt: 0x1f6b3a, shorts: 0x161616 });
    kicker.actions.idle.setLoop(THREE.LoopPingPong, Infinity).play();
    keeper.actions.idle.setLoop(THREE.LoopPingPong, Infinity).play();
    keeper.actions.idle.timeScale = 0.55;
    keeper.mixer.update(0.4);
    for (const name of ["kick", "celebrate"]) {
      kicker.actions[name].setLoop(THREE.LoopOnce, 1);
      kicker.actions[name].clampWhenFinished = true;
    }
    renderer.compile(scene, camera);
  });

  // Shot state.
  let shotAt = -1;
  let clock = 0;
  let scored = false;
  let celebrating = false;
  let left = false;
  const aimFrom = new THREE.Vector3(-0.5, 1.85, 19.4);
  const aimLook = new THREE.Vector3(0, 1.1, 0);
  const from = new THREE.Vector3();
  const flightEnd = new THREE.Vector3();
  const ctrl = new THREE.Vector3();
  const diveSide = { s: 1 };
  const root = new THREE.Vector2();
  const hipsWorld = new THREE.Vector3(0, 1, 10);
  const hipsSmooth = new THREE.Vector3(0, 1, 10);
  const camPos = new THREE.Vector3().copy(aimFrom);
  const camLook = new THREE.Vector3().copy(aimLook);
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();

  function setTarget(x: number, y: number) {
    target.set(clamp(x, -GOAL_LIMITS.x, GOAL_LIMITS.x), clamp(y, GOAL_LIMITS.yMin, GOAL_LIMITS.yMax));
  }
  setTarget(target.x, target.y);

  const ray = new THREE.Raycaster();
  const goalPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  function pickGoal(cx: number, cy: number) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.ray.intersectPlane(goalPlane, tmpA);
    if (!hit || Math.abs(hit.x) > GOAL_W / 2 + 0.25 || hit.y < -0.1 || hit.y > GOAL_H + 0.25) return null;
    return { x: hit.x, y: hit.y };
  }

  function shoot() {
    if (shotAt >= 0 || !kicker || !keeper) return false;
    shotAt = clock;
    const kick = kicker.actions.kick;
    kick.reset().play();
    kicker.actions.idle.crossFadeTo(kick, 0.25, false);
    // A goal every time: the keeper commits early to the other side, and down the middle he still goes.
    diveSide.s = Math.abs(target.x) < 0.9 ? (Math.random() < 0.5 ? -1 : 1) : -Math.sign(target.x);
    flightEnd.set(target.x, target.y, -0.25);
    ctrl.copy(SPOT).lerp(flightEnd, 0.5);
    ctrl.y = Math.max(SPOT.y, target.y) + 0.35 + target.y * 0.12;
    return true;
  }

  function nudge(dx: number, dy: number) {
    if (shotAt < 0) setTarget(target.x + dx, target.y + dy);
  }

  function updateBall(t: number) {
    const s = t - CONTACT_TIME;
    if (s < 0) {
      ball.position.copy(SPOT);
      return;
    }
    if (s < FLIGHT) {
      const u = s / FLIGHT;
      // A quadratic arc: driven low shots stay low, chipped corners rise first.
      ball.position.set(
        (1 - u) * (1 - u) * SPOT.x + 2 * (1 - u) * u * ctrl.x + u * u * flightEnd.x,
        (1 - u) * (1 - u) * SPOT.y + 2 * (1 - u) * u * ctrl.y + u * u * flightEnd.y,
        (1 - u) * (1 - u) * SPOT.z + 2 * (1 - u) * u * ctrl.z + u * u * flightEnd.z,
      );
      ball.rotation.x -= 0.9;
      ball.rotation.y += target.x * 0.05;
      return;
    }
    // Into the net: it stretches the back panel, gives, and the ball drops to the grass.
    const n = s - FLIGHT;
    const depth = (y: number) => -1 - (1 - y / GOAL_H) * 1;
    const backZ = depth(flightEnd.y) + 0.05;
    const reach = Math.min(1, n / 0.12);
    const z = THREE.MathUtils.lerp(flightEnd.z, backZ - 0.25, ease(reach));
    const drop = Math.max(0, n - 0.12);
    const y = Math.max(BALL_R, flightEnd.y - 4.9 * drop * drop);
    ball.position.set(flightEnd.x, y, z + Math.min(0.25, drop * 0.6));
    const give = n < 0.12 ? n / 0.12 : Math.exp(-(n - 0.12) * 5) * Math.cos((n - 0.12) * 14);
    net.bulge(flightEnd.x, flightEnd.y, 0.42 * give);
    if (!scored && n > 0.05) {
      scored = true;
      options.onScored();
    }
  }

  function updateKeeper(t: number) {
    if (!keeper) return;
    const d = t - (CONTACT_TIME - 0.18);
    if (d <= 0) return;
    const u = Math.min(1, d / 0.55);
    const s = diveSide.s;
    keeperBase.position.x = s * 1.9 * ease(u);
    keeperBase.position.y = Math.sin(Math.min(1, u) * Math.PI) * 0.55 * (1 - Math.max(0, d - 0.55));
    keeperBase.rotation.z = -s * 1.25 * ease(Math.min(1, d / 0.45));
    keeper.actions.idle.timeScale = 0.2;
  }

  function frame(dt: number) {
    clock += dt;
    kicker?.mixer.update(dt);
    keeper?.mixer.update(dt);
    const t = shotAt < 0 ? -1 : clock - shotAt;
    if (kicker) {
      if (t >= 0) {
        if (!celebrating && t > 2.45) {
          celebrating = true;
          const cel = kicker.actions.celebrate;
          cel.reset().play();
          kicker.actions.kick.crossFadeTo(cel, 0.35, false);
          // Root motion of the kick is spent; keep the figure where it stopped.
          rootAt(kicker, "kick", 2.45, root);
          kicker.curves.kickEnd = { times: Float32Array.of(0, 1), xz: Float32Array.of(root.x, root.y, root.x, root.y) };
        }
        if (celebrating) {
          rootAt(kicker, "kickEnd", 0, root);
          const extra = rootAt(kicker, "celebrate", t - 2.45, new THREE.Vector2());
          kicker.mover.position.set(root.x + extra.x, 0, root.y + extra.y);
        } else {
          rootAt(kicker, "kick", t, root);
          kicker.mover.position.set(root.x, 0, root.y);
        }
      }
      kicker.hips?.getWorldPosition(hipsWorld);
    }
    if (t >= 0) {
      updateBall(t);
      updateKeeper(t);
    }
    hipsSmooth.lerp(hipsWorld, 1 - Math.exp(-dt * 6));

    // Camera: behind the taker for the aim and the strike, round to his face for the celebration,
    // then up into the floodlight over his shoulder; the glare carries the cut to the study.
    const sway = options.reducedMotion ? 0 : Math.sin(clock * 0.6) * 0.04;
    if (t < 0) {
      camPos.copy(aimFrom).add(tmpA.set(sway, sway * 0.5, 0));
      camLook.copy(aimLook);
    } else {
      const push = ease(t / 2.2);
      camPos.copy(aimFrom).lerp(tmpA.set(-0.2, 1.7, 17.6), push);
      camLook.copy(aimLook).lerp(tmpB.set(ball.position.x * 0.5, 1.15, 0), push * 0.6);
      const round = ease((t - 2.2) / 1.9);
      if (round > 0) {
        const front = tmpA.set(hipsSmooth.x + 2.3, 0.75, hipsSmooth.z - 4.6);
        const orbitFrom = from.copy(camPos);
        const a = round * Math.PI * 0.5;
        // Swing out to the right on an arc rather than cutting straight through the taker.
        const mid = orbitFrom.clone().lerp(front, round);
        mid.x += Math.sin(a * 2) * 2.4;
        camPos.copy(mid);
        camLook.lerp(tmpB.set(hipsSmooth.x, hipsSmooth.y + 0.55, hipsSmooth.z), ease(((t - 2.2) / 1.9) * 1.8));
      }
      const rise = ease((t - 4.1) / (LEAVE_AT - 4.1));
      if (rise > 0) {
        camLook.lerp(FLOOD, rise * 0.92);
        camPos.y += rise * 1.2;
        camera.fov = baseFov - rise * 10;
        camera.updateProjectionMatrix();
      }
      const white = clamp((t - FADE_AT) / (LEAVE_AT - FADE_AT), 0, 1);
      renderer.toneMappingExposure = 1.05 + rise * 1.6 + white * 6;
      options.onFade(white);
      if (!left && t >= LEAVE_AT) {
        left = true;
        options.onLeave();
      }
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    reticle.visible = shotAt < 0 && Boolean(kicker);
    reticle.position.set(target.x, target.y, 0.05);
    reticle.scale.setScalar(1 + Math.sin(clock * 3) * 0.04);
    renderer.render(scene, camera);
  }

  let last = performance.now();
  let raf = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    // Fixed film time down to 10 fps, so a slow device sees the same shot, only with fewer frames.
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    frame(dt);
  };
  raf = requestAnimationFrame(loop);

  const resize = () => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    // Portrait screens need a wider lens to keep both posts in frame.
    baseFov = camera.aspect < 1 ? 58 : 38;
    camera.fov = baseFov;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    ready,
    setTarget,
    nudge,
    pickGoal,
    shoot,
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        for (const mat of mats as THREE.MeshStandardMaterial[]) {
          mat.map?.dispose();
          mat.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
