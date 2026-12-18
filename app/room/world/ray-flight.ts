import * as THREE from "three";
import kenyaJson from "@/lib/geo-kenya.json";
import { GEO_CREDIT } from "@/lib/room-content";
import { createHaloMaterial, createPlanetMaterials } from "./earth-surface";

/**
 * The arrival film: one ray of light from the Sun to the screen on the desk, and the camera that
 * flies with it. Three stretches, flown without a cut:
 *
 *   space    the Sun, past Mercury and Venus, down onto Kenya and into the cloud over it;
 *   land     out of the cloud base, down across the fields toward the open window;
 *   home     through the casement and round the desk into the chair, the ray into the glass.
 *
 * Space and the land are two places drawn at two scales, so the ray flies two paths. It changes
 * from one to the other inside the cloud, in the few frames where the cloud is all there is to see.
 */

type Ring = number[][];
const kenya = kenyaJson as unknown as { arcs: Ring[]; uasin: Ring };

const REST_POSITION = new THREE.Vector3(0.06, 1.2, 0.37);
const REST_LOOK = new THREE.Vector3(0.0, 0.94, -0.9);
const SCREEN_GLASS = new THREE.Vector3(0.22, 0.892, -0.53);
const WORLD_UP = new THREE.Vector3(0, 1, 0);

const SUN = new THREE.Vector3(-1.2, 1.6, -250);
const SUN_RADIUS = 13;
const EARTH = new THREE.Vector3(-1.5, -2.2, -70);
const EARTH_RADIUS = 6.15;
/** Where the ground is, on the line the ray comes down. */
const SURFACE_Z = EARTH.z - EARTH_RADIUS;

// The planets keep their true order, their true share of the distance to the Sun (0.39 and 0.72 of
// the Earth's) and their true sizes beside the Earth's. Only the Sun is drawn small and the whole
// distance short. They lie in one plane through the Sun, tipped so each orbit reads as a curve.
const TO_EARTH = EARTH.clone().sub(SUN);
const AU = TO_EARTH.length();
const ORBIT_AHEAD = TO_EARTH.clone().normalize();
const ORBIT_NORMAL = new THREE.Vector3(-0.45, 0.893, 0).projectOnPlane(ORBIT_AHEAD).normalize();
const ORBIT_ACROSS = new THREE.Vector3().crossVectors(ORBIT_NORMAL, ORBIT_AHEAD);
function onOrbit(au: number, degrees: number) {
  const angle = THREE.MathUtils.degToRad(degrees);
  return SUN.clone()
    .addScaledVector(ORBIT_AHEAD, Math.cos(angle) * AU * au)
    .addScaledVector(ORBIT_ACROSS, Math.sin(angle) * AU * au);
}
const MERCURY = { at: onOrbit(0.39, 4), radius: EARTH_RADIUS * 0.383 };
const VENUS = { at: onOrbit(0.72, -3.6), radius: EARTH_RADIUS * 0.95 };

// The ray leaves the Sun's face straight out, swings by Mercury on one side and Venus on the
// other, and comes down on Uasin Gishu.
const LAUNCH = new THREE.Vector3(0.25, 0.3, 0.92).normalize();
const SPACE_POINTS = [
  SUN.clone().addScaledVector(LAUNCH, SUN_RADIUS),
  SUN.clone().addScaledVector(LAUNCH, SUN_RADIUS + 9),
  new THREE.Vector3(1.6, 5.4, -214),
  new THREE.Vector3(0.1, 3.0, -196),
  MERCURY.at.clone().add(new THREE.Vector3(-3.5, -1.3, 0.4)),
  new THREE.Vector3(-0.6, 1.2, -160),
  new THREE.Vector3(-1.0, 0.4, -138),
  VENUS.at.clone().add(new THREE.Vector3(7.1, 4.2, 0.4)),
  new THREE.Vector3(-1.5, -1.05, -104),
  new THREE.Vector3(-1.5, -1.6, -92),
  new THREE.Vector3(-1.5, -1.95, -84),
  new THREE.Vector3(-1.5, -2.08, -79.2),
  new THREE.Vector3(-1.5, -2.16, -77.2),
  // On into the cloud that lies on the land; the lens stops short of it.
  new THREE.Vector3(-1.5, -2.2, SURFACE_Z + 0.95),
];
// Under the cloud, already close: a low run at the open window. High and far, the same run framed
// the whole house, and the outside of the house does not bear a long look.
// Short on purpose. From further out the whole house stands in the middle of the field, and the
// outside of it does not hold up to being looked at. The cloud opens with the window already large.
// Out of the cloud base high over the pasture, down onto the level strip the ground keeps clear for it,
// and on at head height toward the open window.
const LAND_POINTS = [
  new THREE.Vector3(-1.45, 9.5, -34),
  new THREE.Vector3(-1.4, 5.2, -24),
  new THREE.Vector3(-1.32, 2.4, -15),
  new THREE.Vector3(-1.24, 1.62, -8.5),
  new THREE.Vector3(-1.16, 1.52, -5.6),
  new THREE.Vector3(-1.1, 1.49, -3.8),
];
const LAND_FROM_Z = -34;
const LAND_TO_Z = -4.8;
/** The open half of the window: x -0.93..-0.51, in the wall at z -1.12. */
const CASEMENT = new THREE.Vector3(-0.74, 1.32, -1.12);

function smooth(amount: number) {
  const x = Math.max(0, Math.min(1, amount));
  return x * x * (3 - 2 * x);
}

type Key = readonly [number, number];
/** A value set at a few places along the way and eased between them. */
function track(keys: readonly Key[], linear = false) {
  return (at: number) => {
    if (at <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i += 1) {
      if (at <= keys[i][0]) {
        const t = (at - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
        return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * (linear ? t : smooth(t));
      }
    }
    return keys[keys.length - 1][1];
  };
}

// ---- Space: how fast the ray flies, and where the camera rides, by the ray's z -----------------
// Units a second. It leaves at speed (nothing waits on the Sun), eases past each planet, and slows
// onto the Earth so the place names can be read.
const spaceSpeed = track([
  [-238, 22], [-228, 36], [-200, 34], [-187, 20], [-176, 20], [-166, 32], [-142, 32], [-129, 19],
  [-114, 19], [-106, 24], [-98, 13], [-92, 6], [-88, 2.4], [-86, 1.95], [-83.6, 2.15], [-81.5, 2.8],
  // The name has been read. The rest of the deck is cloud and nothing else, so it does not linger.
  // Into the top of the deck slowly enough to see it close over: about half a second of the two in cloud.
  [-79.8, 5], [-78.2, 4.6], [-76.2, 4.4], [-75, 4.4],
]);
const spaceFov = track([[-238, 44], [-190, 42], [-110, 38], [-88, 36], [-79.8, 36], [-76, 40]]);

// ---- The land: by metres flown since the cloud ------------------------------------------------
// The first dozen metres are inside the cloud; it thins out over the next four.
const LAND_CLEAR_FROM = 8.5;
const LAND_CLEAR_OVER = 4;
const landSpeed = track([[0, 7.5], [10, 7], [18, 5.6], [30, 4.6], [34, 4.4]]);
// The camera is the ray: a hand's breadth behind its point, looking where it is going.
const landFollow = track([[0, 0.3], [34, 0.3]]);
const landRise = track([[0, 0], [34, 0]]);
const landLateral = track([[0, 0], [34, 0]]);
const landLead = track([[0, 3], [34, 3]]);
const REST_FOV = 50;

function latLon(lat: number, lon: number, radius: number) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  const sinPhi = Math.sin(phi);
  return new THREE.Vector3(-radius * Math.cos(theta) * sinPhi, radius * Math.cos(phi), radius * Math.sin(theta) * sinPhi);
}

function lineGeometry(rings: Ring[], radius: number) {
  const positions: number[] = [];
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i += 1) {
      const a = latLon(ring[i - 1][1], ring[i - 1][0], radius);
      const b = latLon(ring[i][1], ring[i][0], radius);
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function puffTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("puff");
  const glow = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  glow.addColorStop(0, "rgba(255,255,255,0.95)");
  glow.addColorStop(0.4, "rgba(226,234,242,0.55)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Cloud is drawn from one small sheet of noise that repeats without a seam: three unrelated
 * fields, one a channel. Read at several sizes it gives every card its own shape for the price of
 * a few texture reads, where working the noise out in the shader cost forty a pixel.
 */
function noiseTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const lattice = (x: number, y: number, seed: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const field = (x: number, y: number, seed: number, first: number, octaves: number) => {
    let value = 0;
    let weight = 0.5;
    let total = 0;
    for (let octave = 0; octave < octaves; octave += 1) {
      const period = first << octave;
      const px = x * period;
      const py = y * period;
      const ix = Math.floor(px);
      const iy = Math.floor(py);
      const fx = px - ix;
      const fy = py - iy;
      const ux = fx * fx * (3 - 2 * fx);
      const uy = fy * fy * (3 - 2 * fy);
      const at = (cx: number, cy: number) => lattice(cx % period, cy % period, seed + octave * 13);
      const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * ux;
      const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * ux;
      value += weight * (top + (bottom - top) * uy);
      total += weight;
      weight *= 0.5;
    }
    return value / total;
  };
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      data[i] = Math.round(field(u, v, 1, 4, 5) * 255);
      data[i + 1] = Math.round(field(u, v, 2, 4, 5) * 255);
      data[i + 2] = Math.round(field(u, v, 3, 16, 3) * 255);
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/**
 * A photograph for a planet's face. It is decoded off the main thread where the browser can do
 * that, so nothing stalls the frame it is first drawn in; until it arrives the body is drawn in
 * its plain colour.
 */
function loadMap(url: string, ready: { value: number }, done: () => void) {
  const texture = new THREE.Texture();
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  const arrived = (image: ImageBitmap | HTMLImageElement, flipped: boolean) => {
    texture.image = image;
    texture.flipY = !flipped;
    texture.needsUpdate = true;
    ready.value = 1;
    done();
  };
  // Safari decodes bitmaps upside down for WebGL in some versions; it takes the plain image path.
  const safari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  const plain = () => new THREE.ImageLoader().load(url, (image) => arrived(image, false), undefined, done);
  if (typeof createImageBitmap === "undefined" || safari) plain();
  else new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "flipY" }).load(url, (image) => arrived(image, true), undefined, plain);
  return texture;
}

const bodyVertex = `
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

export function createRayFlight(scene: THREE.Scene) {
  const spaceCurve = new THREE.CatmullRomCurve3(SPACE_POINTS, false, "centripetal");
  spaceCurve.arcLengthDivisions = 1400;
  const spaceLength = spaceCurve.getLength();
  const landCurve = new THREE.CatmullRomCurve3(LAND_POINTS, false, "centripetal");
  landCurve.arcLengthDivisions = 600;
  const landFull = landCurve.getLength();
  function distanceAtZ(curve: THREE.Curve<THREE.Vector3>, full: number, z: number) {
    let lo = 0;
    let hi = 1;
    for (let step = 0; step < 30; step += 1) {
      const mid = (lo + hi) / 2;
      if (curve.getPointAt(mid).z < z) lo = mid;
      else hi = mid;
    }
    return ((lo + hi) / 2) * full;
  }
  const landStart = distanceAtZ(landCurve, landFull, LAND_FROM_Z + 1e-3);
  // The film opens past Venus with the Earth ahead: from here on it is all seen from the ray.
  const spaceStart = distanceAtZ(spaceCurve, spaceLength, -104);
  const landLength = distanceAtZ(landCurve, landFull, LAND_TO_Z) - landStart;

  // A point on a path with the frame the camera hangs from: along it, to its right, and above it.
  type Frame = { point: THREE.Vector3; tangent: THREE.Vector3; side: THREE.Vector3; lift: THREE.Vector3 };
  const makeFrame = (): Frame => ({ point: new THREE.Vector3(), tangent: new THREE.Vector3(), side: new THREE.Vector3(), lift: new THREE.Vector3() });
  function frameAt(curve: THREE.Curve<THREE.Vector3>, u: number, out: Frame) {
    const at = Math.max(0, Math.min(1, u));
    curve.getPointAt(at, out.point);
    curve.getTangentAt(at, out.tangent).normalize();
    out.side.crossVectors(out.tangent, WORLD_UP);
    if (out.side.lengthSq() < 1e-5) out.side.set(1, 0, 0);
    else out.side.normalize();
    out.lift.crossVectors(out.side, out.tangent).normalize();
    return out;
  }
  const spaceFrame = (distance: number, out: Frame) => frameAt(spaceCurve, distance / spaceLength, out);
  const landFrame = (distance: number, out: Frame) => frameAt(landCurve, (landStart + distance) / landFull, out);

  // Where the land camera has got to when the ray is at the end of its dive: the last leg starts there.
  const rigged = makeFrame();
  landFrame(landLength, rigged);
  const landEndCamera = rigged.point
    .clone()
    .addScaledVector(rigged.tangent, -landFollow(landLength))
    .addScaledVector(rigged.lift, landRise(landLength))
    .addScaledVector(rigged.side, landLateral(landLength));
  const landEndLook = rigged.point.clone().addScaledVector(rigged.tangent, landLead(landLength));
  const landEndRay = rigged.point.clone();
  // Home, camera only: on down the same line to the open casement, through it close by the frame,
  // and round the end of the desk into the chair. It turns one way the whole time.
  const homeCurve = new THREE.CatmullRomCurve3(
    [
      landEndCamera.clone(),
      landEndCamera.clone().addScaledVector(rigged.tangent, 0.8),
      new THREE.Vector3(-0.92, 1.4, -2.2),
      CASEMENT.clone(),
      // Rising as it comes in, well clear of the lamp (rim about 1.2 m) and the CRT, so the room opens
      // out below rather than crowding the lens; then back and down to standing eye height.
      new THREE.Vector3(-0.6, 1.56, -0.8),
      new THREE.Vector3(-0.3, 1.6, -0.2),
      new THREE.Vector3(-0.05, 1.42, 0.28),
      REST_POSITION.clone(),
    ],
    false,
    "centripetal",
  );
  homeCurve.arcLengthDivisions = 600;
  const homeLength = homeCurve.getLength();
  const homeWindow = distanceAtZ(homeCurve, homeLength, CASEMENT.z);
  const homeInside = homeLength - homeWindow;
  // Fast while the lens is still inside the cloud (the first two metres), then the old pace to the sash.
  const homeSpeed = track([[0, 4.4], [Math.max(0.1, homeWindow - 1.2), 3.2], [homeWindow, 1.9]]);
  // The ray's own last leg: in through the casement ahead of the camera, over the desk, and round
  // onto the glass of the screen it was sent to.
  const rayHome = new THREE.CatmullRomCurve3(
    [
      landEndRay.clone(),
      new THREE.Vector3(-0.98, 1.4, -2.5),
      new THREE.Vector3(-0.74, 1.3, -1.12),
      new THREE.Vector3(-0.35, 1.16, -0.68),
      new THREE.Vector3(0.08, 1.02, -0.5),
      SCREEN_GLASS,
    ],
    false,
    "centripetal",
  );

  const clock = { value: 0 };
  const noise = noiseTexture();
  const maps: THREE.Texture[] = [];
  let pendingMaps = 0;
  let mapsDone: () => void = () => {};
  /** Resolves when every photograph has arrived (or failed): the caller uploads them before the film. */
  const ready = new Promise<void>((resolve) => {
    mapsDone = resolve;
  });
  const fetchMap = (url: string, flag: { value: number }) => {
    pendingMaps += 1;
    const texture = loadMap(url, flag, () => {
      pendingMaps -= 1;
      if (pendingMaps === 0) mapsDone();
    });
    maps.push(texture);
    return texture;
  };

  const cosmos = new THREE.Group();
  const tops = new THREE.Group();
  const scud = new THREE.Group();
  const veil = new THREE.Group();
  scene.add(cosmos, tops, scud, veil);

  // ---- The Sun -----------------------------------------------------------------------------------
  const sunReady = { value: 0 };
  const sunMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: fetchMap("/room/space/sun.webp", sunReady) }, ready: sunReady, time: clock },
    vertexShader: bodyVertex,
    fragmentShader: `
      uniform sampler2D map;
      uniform float ready;
      uniform float time;
      varying vec3 vNormalW;
      varying vec3 vWorld;
      varying vec2 vUv;
      void main() {
        float mu = max(dot(normalize(vNormalW), normalize(cameraPosition - vWorld)), 0.0);
        // The surface boils: the same map read twice, the readings drifting apart and trading places.
        vec2 drift = vec2(time * 0.0035, 0.0);
        float a = dot(texture2D(map, vUv + drift).rgb, vec3(0.45, 0.45, 0.1));
        float b = dot(texture2D(map, vUv * vec2(2.0, 2.0) - drift * 1.6 + vec2(0.37, 0.21)).rgb, vec3(0.45, 0.45, 0.1));
        float turn = 0.5 + 0.5 * sin(time * 0.9 + vUv.x * 31.0 + vUv.y * 17.0);
        float cell = mix(0.42, a * 0.72 + mix(a, b, turn) * 0.28, ready);
        vec3 col = mix(vec3(0.62, 0.13, 0.02), vec3(1.0, 0.5, 0.1), smoothstep(0.08, 0.42, cell));
        col = mix(col, vec3(1.0, 0.9, 0.62), smoothstep(0.36, 0.8, cell));
        // The edge of the disc is cooler gas seen through more of itself: dimmer and redder.
        col *= 0.4 + 0.6 * pow(mu, 0.55);
        col = mix(col * vec3(1.0, 0.62, 0.36), col, pow(mu, 0.45));
        gl_FragColor = vec4(col * 1.22, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_RADIUS, 96, 64), sunMat);
  sun.position.copy(SUN);
  sun.rotation.set(0.3, 1.2, 0.1);
  // The corona is a card that always faces the lens: a thin bright skin at the limb, then
  // streamers that thin out over about a radius.
  const coronaMat = new THREE.ShaderMaterial({
    uniforms: { noise: { value: noise }, time: clock, limb: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D noise;
      uniform float time;
      uniform float limb;
      varying vec2 vUv;
      void main() {
        vec2 q = (vUv - 0.5) * 6.0;
        float r = length(q);
        float out_ = max(r - limb, 0.0);
        float angle = atan(q.y, q.x) / 6.2831853;
        float streak = texture2D(noise, vec2(angle * 3.0, r * 0.07 - time * 0.006)).r;
        float fine = texture2D(noise, vec2(angle * 9.0 + 0.5, r * 0.11 - time * 0.011)).g;
        float skin = exp(-out_ * 16.0);
        float body = exp(-out_ * 2.3) * (0.4 + 1.1 * streak * streak + 0.35 * fine);
        float fade = 1.0 - smoothstep(2.2, 2.95, r);
        vec3 col = mix(vec3(1.0, 0.46, 0.12), vec3(1.0, 0.86, 0.6), skin);
        gl_FragColor = vec4(col * (skin * 0.9 + body * 0.5) * fade * step(limb * 0.98, r), 1.0);
      }
    `,
  });
  const corona = new THREE.Mesh(new THREE.PlaneGeometry(SUN_RADIUS * 6, SUN_RADIUS * 6), coronaMat);
  corona.position.copy(SUN);
  cosmos.add(sun, corona);

  // ---- Mercury and Venus ---------------------------------------------------------------------------
  const bodyFragment = `
    uniform sampler2D map;
    uniform float ready;
    uniform vec3 plain;
    uniform vec3 sunAt;
    uniform float relief;
    uniform float wrap;
    uniform float gain;
    uniform vec3 air;
    uniform float airAmount;
    varying vec3 vNormalW;
    varying vec3 vWorld;
    varying vec2 vUv;
    float height(vec2 uv) { return dot(texture2D(map, uv).rgb, vec3(0.34, 0.5, 0.16)); }
    void main() {
      vec3 round_ = normalize(vNormalW);
      vec3 n = round_;
      vec3 albedo = mix(plain, texture2D(map, vUv).rgb, ready);
      if (relief > 0.0 && ready > 0.5) {
        // Bright ground on these maps is mostly raised rim and ejecta: tilt the surface by it, so
        // craters stand up along the line between day and night.
        float e = 1.0 / 900.0;
        float h = height(vUv);
        vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), round_));
        vec3 north = cross(round_, east);
        n = normalize(round_ - relief * ((height(vUv + vec2(e, 0.0)) - h) * east + (height(vUv + vec2(0.0, e)) - h) * north));
      }
      vec3 light = normalize(sunAt - vWorld);
      vec3 view = normalize(cameraPosition - vWorld);
      // With air, daylight is carried a little way round into the night; without, the edge is hard.
      float lit = clamp((dot(n, light) + wrap) / (1.0 + wrap), 0.0, 1.0);
      lit *= smoothstep(-wrap - 0.02, 0.06, dot(round_, light));
      vec3 col = albedo * gain * lit + albedo * 0.006;
      float rim = pow(1.0 - max(dot(round_, view), 0.0), 2.6);
      col = mix(col, air * (0.03 + lit), rim * airAmount);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }
  `;
  function makeBody(
    spec: { at: THREE.Vector3; radius: number },
    url: string,
    look: { plain: string; relief: number; wrap: number; gain: number; air: string; airAmount: number },
  ) {
    const flag = { value: 0 };
    const material = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: fetchMap(url, flag) },
        ready: flag,
        plain: { value: new THREE.Color(look.plain) },
        sunAt: { value: SUN },
        relief: { value: look.relief },
        wrap: { value: look.wrap },
        gain: { value: look.gain },
        air: { value: new THREE.Color(look.air) },
        airAmount: { value: look.airAmount },
      },
      vertexShader: bodyVertex,
      fragmentShader: bodyFragment,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(spec.radius, 72, 48), material);
    mesh.position.copy(spec.at);
    cosmos.add(mesh);
    return { mesh, material };
  }
  const mercury = makeBody(MERCURY, "/room/space/mercury.webp", { plain: "#8a8580", relief: 3.5, wrap: 0, gain: 1.5, air: "#000000", airAmount: 0 });
  mercury.mesh.rotation.set(0.1, 2.2, 0.03);
  const venus = makeBody(VENUS, "/room/space/venus.webp", { plain: "#d8c79a", relief: 0, wrap: 0.22, gain: 1.25, air: "#fff0c8", airAmount: 0.7 });
  venus.mesh.rotation.set(0.05, 0.6, -0.05);
  const venusHalo = createHaloMaterial(VENUS.at, VENUS.radius, VENUS.radius * 1.05, SUN.clone().sub(VENUS.at), "#fff1cf", "#ffe2a8");
  const venusAir = new THREE.Mesh(new THREE.SphereGeometry(VENUS.radius * 1.05, 64, 40), venusHalo.material);
  venusAir.position.copy(VENUS.at);
  cosmos.add(venusAir);

  // ---- The orbits ----------------------------------------------------------------------------------
  // The part of each orbit that lies ahead of the Sun, as a hairline that is brightest where it is
  // near: three lanes the ray crosses, which is all the map of the solar system the film needs.
  const orbitMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { strength: { value: 1 } },
    vertexShader: `
      attribute float edge;
      varying float vAlpha;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        float away = distance(world.xyz, cameraPosition);
        vAlpha = edge * mix(0.34, 0.07, smoothstep(12.0, 150.0, away)) * smoothstep(1.5, 9.0, away);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float strength;
      varying float vAlpha;
      void main() { gl_FragColor = vec4(0.66, 0.74, 0.9, vAlpha * strength); }
    `,
  });
  for (const au of [0.39, 0.72, 1]) {
    const positions: number[] = [];
    const edges: number[] = [];
    const steps = 220;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const at = onOrbit(au, -52 + t * 104);
      positions.push(at.x, at.y, at.z);
      edges.push(smooth(Math.min(t, 1 - t) / 0.3));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("edge", new THREE.Float32BufferAttribute(edges, 1));
    const line = new THREE.Line(geometry, orbitMat);
    line.frustumCulled = false;
    cosmos.add(line);
  }

  // ---- The Earth -----------------------------------------------------------------------------------
  const earthPivot = new THREE.Group();
  earthPivot.position.copy(EARTH);
  const planet = createPlanetMaterials(SUN.clone().sub(EARTH), {
    photo: (flag) => fetchMap("/room/earth.jpg", flag),
    clouds: (flag) => fetchMap("/room/earth-clouds.png", flag),
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS, 128, 96), planet.earth);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshBasicMaterial({ color: "#ffe08a", transparent: true }));
  pin.position.copy(latLon(0.6, 35.03, EARTH_RADIUS + 0.06));
  const countyMat = new THREE.LineBasicMaterial({ color: "#2c2418", transparent: true, opacity: 0 });
  const uasinMat = new THREE.LineBasicMaterial({ color: "#e2a63a", transparent: true, opacity: 0 });
  const counties = new THREE.LineSegments(lineGeometry(kenya.arcs, 6.165), countyMat);
  const uasin = new THREE.LineSegments(lineGeometry([kenya.uasin], 6.175), uasinMat);
  earth.add(pin, counties, uasin);
  earth.quaternion.setFromUnitVectors(latLon(0.6, 35.03, 1).normalize(), new THREE.Vector3(0, 0, -1));
  earthPivot.add(earth);
  const earthHalo = createHaloMaterial(EARTH, EARTH_RADIUS, EARTH_RADIUS * 1.045, SUN.clone().sub(EARTH), "#4f8dff", "#bfe0ff");
  const earthAir = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.045, 96, 64), earthHalo.material);
  earthPivot.add(earthAir);
  cosmos.add(earthPivot);

  // ---- Stars and dust ------------------------------------------------------------------------------
  // The stars ride with the camera, as far off as the lens reaches: they never slide. What slides
  // is a little dust along the route, which is the only thing in empty space that can show speed.
  const STAR_COUNT = 900;
  const starPositions = new Float32Array(STAR_COUNT * 3);
  const starLooks = new Float32Array(STAR_COUNT * 2);
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < STAR_COUNT; i += 1) {
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    starPositions[i * 3] = 400 * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = 400 * Math.cos(phi);
    starPositions[i * 3 + 2] = 400 * Math.sin(phi) * Math.sin(theta);
    // Many faint, a few bright.
    starLooks[i * 2] = Math.pow(random(), 3.2);
    starLooks[i * 2 + 1] = random();
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute("look", new THREE.BufferAttribute(starLooks, 2));
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    uniforms: { opacity: { value: 1 }, scale: { value: 1 } },
    vertexShader: `
      attribute vec2 look;
      uniform float scale;
      varying vec2 vLook;
      void main() {
        vLook = look;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (1.1 + look.x * 2.4) * scale;
      }
    `,
    fragmentShader: `
      uniform float opacity;
      varying vec2 vLook;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        vec3 tint = mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.9, 0.76), vLook.y);
        gl_FragColor = vec4(tint, (1.0 - smoothstep(0.35, 1.0, d)) * (0.28 + 0.72 * vLook.x) * opacity);
      }
    `,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  cosmos.add(stars);
  const DUST_COUNT = 260;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const scratch = makeFrame();
  for (let i = 0; i < DUST_COUNT; i += 1) {
    spaceFrame(random() * spaceLength * 0.8, scratch);
    const angle = random() * Math.PI * 2;
    const out = 2.5 + random() * 14;
    scratch.point.addScaledVector(scratch.side, Math.cos(angle) * out).addScaledVector(scratch.lift, Math.sin(angle) * out);
    dustPositions.set(scratch.point.toArray(), i * 3);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({ color: "#c9d4ee", size: 0.05, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  cosmos.add(dust);

  // ---- Cloud ---------------------------------------------------------------------------------------
  // One shader for every bank of cloud that stands in the world. Its shape comes from the noise
  // sheet; its relief from reading the sheet again a step toward the light, so the side of each
  // billow that faces the light is bright and the far side is in its own shade.
  const cardVertex = `
    varying vec2 vUv;
    varying vec3 vWorld;
    void main() {
      vUv = uv;
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `;
  const cardFragment = `
    uniform sampler2D noise;
    uniform float cover;
    uniform float grain;
    uniform vec2 shift;
    uniform float amount;
    uniform vec3 lit;
    uniform vec3 shade;
    uniform vec2 lane;
    uniform float laneWidth;
    uniform vec2 fadeNear;
    uniform vec2 fadeFar;
    varying vec2 vUv;
    varying vec3 vWorld;
    float shape(vec2 p) {
      return texture2D(noise, p).r * 0.6 + texture2D(noise, p * 2.7 + 0.37).g * 0.3 + texture2D(noise, p * 6.1).b * 0.1;
    }
    void main() {
      vec2 p = vUv * grain + shift;
      float n = shape(p);
      float level = mix(0.74, 0.22, cover);
      float body = smoothstep(level, level + 0.15, n);
      float toward = shape(p + vec2(0.011, 0.016));
      float relief = clamp(0.5 + (n - toward) * 8.0, 0.0, 1.0);
      float deep = smoothstep(level, level + 0.4, n);
      vec3 col = mix(shade, lit, relief * 0.7 + deep * 0.3);
      // No bank of cloud has a straight edge: it thins raggedly toward the rim of its card.
      float rim = 1.0 - smoothstep(0.5, 0.98, length((vUv - 0.5) * 2.0) + (n - 0.5) * 0.5);
      // The ray comes down a lane the upper layers leave open.
      float open = laneWidth > 0.0 ? smoothstep(laneWidth * 0.3, laneWidth, length(vWorld.xy - lane) + (n - 0.5) * laneWidth) : 1.0;
      float gap = distance(vWorld, cameraPosition);
      // It thins out at the lens (flying through is a fade, not a cut) and with distance.
      float near = smoothstep(fadeNear.x, fadeNear.y, gap);
      float far = 1.0 - smoothstep(fadeFar.x, fadeFar.y, gap);
      gl_FragColor = vec4(col, body * rim * open * near * far * amount);
      #include <colorspace_fragment>
    }
  `;
  type Card = { mesh: THREE.Mesh; material: THREE.ShaderMaterial };
  function makeCard(
    parent: THREE.Group,
    size: number,
    look: { cover: number; grain: number; shift: [number, number]; lit: string; shade: string; laneWidth?: number; near: [number, number]; far: [number, number] },
  ): Card {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        noise: { value: noise },
        cover: { value: look.cover },
        grain: { value: look.grain },
        shift: { value: new THREE.Vector2(...look.shift) },
        amount: { value: 1 },
        lit: { value: new THREE.Color(look.lit) },
        shade: { value: new THREE.Color(look.shade) },
        lane: { value: new THREE.Vector2(EARTH.x, EARTH.y) },
        laneWidth: { value: look.laneWidth ?? 0 },
        fadeNear: { value: new THREE.Vector2(...look.near) },
        fadeFar: { value: new THREE.Vector2(...look.far) },
      },
      vertexShader: cardVertex,
      fragmentShader: cardFragment,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
    mesh.frustumCulled = false;
    parent.add(mesh);
    return { mesh, material };
  }
  // Over Kenya: five layers of cloud above the land, each closer-knit than the one above, the
  // last unbroken. The ray goes down the gap the upper ones leave.
  const topCards = (
    [
      [3.4, 0.34, 1.7, 0.6],
      [2.8, 0.44, 1.5, 0.45],
      [2.25, 0.56, 1.3, 0.3],
      [1.75, 0.72, 1.6, 0.12],
      [1.3, 1, 1.4, 0],
    ] as const
  ).map(([height, cover, grain, laneWidth], index) => {
    const card = makeCard(tops, 15, {
      cover,
      grain,
      shift: [index * 0.31 + 0.1, index * 0.17 + 0.4],
      lit: "#ffffff",
      shade: index < 3 ? "#9fb0c8" : "#8c9bb2",
      laneWidth: laneWidth * 2.2,
      near: [0.08, 0.7],
      far: [200, 201],
    });
    card.mesh.position.set(EARTH.x, EARTH.y, SURFACE_Z - height);
    card.mesh.rotation.y = Math.PI;
    card.mesh.renderOrder = 2 + index;
    return card;
  });
  // Under the cloud base: torn scud the camera drops past, either side of the line it flies.
  const scudCards = (
    [
      [9.4, -1.4, 0.55, 4.5, 0.5],
      [10.4, 1.5, -0.15, 4, 0.4],
      [11.5, -1.6, 0.4, 3.6, 0.32],
      [12.6, 1.3, 0.7, 3.2, 0.24],
    ] as const
  ).map(([along, across, above, size, cover], index) => {
    const card = makeCard(scud, size, {
      cover,
      grain: 0.9 + (index % 3) * 0.25,
      shift: [index * 0.43 + 0.7, index * 0.29],
      lit: "#d9dde0",
      shade: "#8d949c",
      near: [0.6, 3.2],
      far: [18, 34],
    });
    landFrame(along, scratch);
    card.mesh.position.copy(scratch.point).addScaledVector(scratch.side, across).addScaledVector(scratch.lift, above);
    card.mesh.lookAt(card.mesh.position.clone().sub(scratch.tangent));
    card.mesh.renderOrder = 2;
    return card;
  });
  // Inside the cloud nothing stands still to be flown past, so the cloud is hung on the lens:
  // three sheets of it streaming outward from the ray, the nearest fastest, lit from where the ray
  // is. It is a short blind beat between the highland and the window, not a wait.
  const veilFragment = `
    uniform sampler2D noise;
    uniform float amount;
    uniform float solid;
    uniform float time;
    uniform float layer;
    uniform float aspect;
    uniform vec2 centre;
    uniform vec3 bright;
    uniform vec3 dark;
    varying vec2 vUv;
    float wisp(vec2 p) { return texture2D(noise, p).r * 0.65 + texture2D(noise, p * 2.3 + 0.41).g * 0.35; }
    void main() {
      vec2 q = (vUv - centre) * vec2(aspect, 1.0);
      float r = length(q);
      // Two readings a half-step apart, each swelling outward and fading as the other takes over:
      // the cloud never stops coming.
      float phase = fract(time * (0.9 + layer * 0.55) + layer * 0.37);
      float other = fract(phase + 0.5);
      float n = mix(wisp(q * (0.5 / (0.3 + phase * 1.5)) + layer * 0.31), wisp(q * (0.5 / (0.3 + other * 1.5)) + layer * 0.31 + 0.5), abs(phase * 2.0 - 1.0));
      float glow = exp(-r * 2.4);
      // Steep on purpose: a gentle mix graded out to one flat grey.
      vec3 col = mix(dark, bright, smoothstep(0.28, 0.74, n) * 0.85 + glow * 0.15);
      col += vec3(1.0, 0.86, 0.62) * glow * 0.1;
      float thin = smoothstep(0.34, 0.7, n) * 0.8;
      gl_FragColor = vec4(col, mix(thin, 1.0, solid) * amount);
      #include <colorspace_fragment>
    }
  `;
  const veilSheets = [5, 2.2, 0.9].map((depth, index) => {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        noise: { value: noise },
        amount: { value: 0 },
        solid: { value: 0 },
        time: clock,
        layer: { value: index },
        aspect: { value: 1 },
        centre: { value: new THREE.Vector2(0.5, 0.5) },
        bright: { value: new THREE.Color() },
        dark: { value: new THREE.Color() },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: veilFragment,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    mesh.position.z = -depth;
    mesh.frustumCulled = false;
    mesh.renderOrder = 20 + index;
    veil.add(mesh);
    return { mesh, material, depth };
  });
  // Kept well under white. The film grade lifts highlights, and a white cloud flattens to a blank field.
  const VEIL_TOP = { bright: new THREE.Color("#e7eef6"), dark: new THREE.Color("#3a4452") };
  const VEIL_BASE = { bright: new THREE.Color("#d5dbe2"), dark: new THREE.Color("#3e444c") };

  // ---- The ray -------------------------------------------------------------------------------------
  const puff = puffTexture();
  // Soft ray = stacked additive sprites (always face the camera, never a hard cone or cylinder).
  const trail = new THREE.Group();
  const trailSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 40; i += 1) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: puff, color: "#ffd9a0", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    );
    trail.add(sprite);
    trailSprites.push(sprite);
  }
  const headMat = new THREE.SpriteMaterial({ map: puff, color: "#ffe8b8", transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const head = new THREE.Sprite(headMat);
  head.renderOrder = 30;
  // Where the ray breaks the Sun's surface: a flash that opens and is gone in under a second.
  const burstMat = new THREE.SpriteMaterial({ map: puff, color: "#fff2cf", transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const burst = new THREE.Sprite(burstMat);
  burst.position.copy(SPACE_POINTS[0]);
  scene.add(head, trail, burst);

  const sunLight = new THREE.DirectionalLight("#fff1cc", 0);
  sunLight.position.set(-6, 8, -20);
  scene.add(sunLight);

  const roomSky = new THREE.Color("#d7ebe3");
  const night = new THREE.Color("#04060c");
  // Once the cloud opens, the sky is the same late-day yellow the window looks onto.
  const day = new THREE.Color("#f3e2ae");
  const sky = new THREE.Color();

  // 0 space, 1 the land, 2 home.
  let stage: 0 | 1 | 2 = 0;
  let travelled = 0;
  let primed = false;
  let speed = -1;
  let roll = 0;
  const smoothed = new THREE.Vector3();
  const smoothedLook = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const look = new THREE.Vector3();
  const at = makeFrame();
  const next = makeFrame();
  const local = new THREE.Vector3();
  const localLook = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const seen = new THREE.Vector3();
  const lookGap = landEndLook.clone().sub(landEndRay);

  const flightObjects = new Set<THREE.Object3D>([cosmos, tops, scud, veil, head, trail, burst, sunLight]);

  function setHouseVisible(on: boolean) {
    for (const child of scene.children) {
      if (flightObjects.has(child) || child instanceof THREE.Light || child.userData.landscape) continue;
      // Procedural shell meshes replaced by Cycles bake must stay hidden when bake owns them.
      // Forcing visible=true here after flight/showRoom stacked both shells (audit finding A).
      if (child.userData.proceduralShell) {
        if (!on) child.visible = false;
        else if (!child.userData.replacedByBake) child.visible = true;
        continue;
      }
      child.visible = on;
    }
  }

  function setLandscapeVisible(on: boolean) {
    for (const child of scene.children) {
      if (child.userData.landscape && child.userData.landscape !== "plate") child.visible = on;
    }
  }

  function caption(z: number) {
    if (stage === 1) return "Rift highlands";
    if (stage === 2) return "";
    if (z < -97) return "Sunlight · 8 minutes 20 seconds from the Sun";
    if (z < -91) return "Earth";
    if (z < -86.5) return "Africa";
    if (z < -83.5) return "Kenya";
    if (z < -78.4) return `Uasin Gishu\n${GEO_CREDIT}`;
    return "";
  }

  function begin() {
    stage = 0;
    travelled = spaceStart;
    primed = false;
    speed = -1;
    roll = 0;
    clock.value = 0;
    cosmos.visible = true;
    tops.visible = false;
    scud.visible = false;
    veil.visible = false;
    head.visible = true;
    trail.visible = true;
    burst.visible = true;
    sunLight.intensity = 0;
    setHouseVisible(false);
    setLandscapeVisible(false);
  }

  /** Carry the camera from the end of one path to the start of the next, holding its place beside the ray. */
  function crossToLand() {
    const from = spaceFrame(spaceLength, at);
    const into = (v: THREE.Vector3, out: THREE.Vector3) => {
      offset.copy(v).sub(from.point);
      return out.set(offset.dot(from.tangent), offset.dot(from.side), offset.dot(from.lift));
    };
    into(smoothed, local);
    into(smoothedLook, localLook);
    stage = 1;
    travelled = 0;
    const to = landFrame(0, at);
    const outOf = (v: THREE.Vector3, out: THREE.Vector3) => out.copy(to.point).addScaledVector(to.tangent, v.x).addScaledVector(to.side, v.y).addScaledVector(to.lift, v.z);
    outOf(local, smoothed);
    outOf(localLook, smoothedLook);
    speed = landSpeed(0);
  }

  function update(dt: number, camera: THREE.PerspectiveCamera) {
    clock.value += dt;
    // ---- How far along --------------------------------------------------------------------------
    if (stage === 0) {
      const target = spaceSpeed(spaceFrame(travelled, at).point.z);
      speed = speed < 0 ? target : speed + (target - speed) * (1 - Math.exp(-dt * 3.2));
      travelled += speed * dt;
      if (travelled >= spaceLength) {
        travelled = spaceLength;
        if (primed) crossToLand();
        else {
          stage = 1;
          travelled = 0;
        }
      }
    } else if (stage === 1) {
      const target = landSpeed(travelled);
      speed = speed < 0 ? target : speed + (target - speed) * (1 - Math.exp(-dt * 3.2));
      travelled += speed * dt;
      if (travelled >= landLength) {
        stage = 2;
        travelled = 0;
      }
    } else {
      // Outside it carries the speed it came in with; inside it coasts round the desk to a stop.
      const left = homeLength - travelled;
      const pace = left > homeInside ? homeSpeed(travelled) : Math.max(0.05, 1.9 * Math.pow(left / homeInside, 0.62));
      travelled = Math.min(homeLength, travelled + pace * dt);
    }
    const approach = stage === 2 ? travelled / homeLength : 0;

    // ---- The ray and the camera's place beside it ----------------------------------------------
    let fov = 40;
    let bank = 0;
    let immersed = 0;
    let veilTone = 0;
    let z = 0;
    if (stage === 0) {
      spaceFrame(travelled, at);
      z = at.point.z;
      head.position.copy(at.point);
      // Seen from the ray itself: the Earth straight ahead, growing, and Kenya under the point of it.
      desired.copy(at.point).addScaledVector(at.tangent, -0.35);
      look.copy(at.point).addScaledVector(at.tangent, 6);
      fov = spaceFov(z);
      immersed = smooth((z - (SURFACE_Z - 1.4)) / 1.3);
    } else if (stage === 1) {
      landFrame(travelled, at);
      z = at.point.z;
      head.position.copy(at.point);
      desired.copy(at.point).addScaledVector(at.tangent, -landFollow(travelled)).addScaledVector(at.lift, landRise(travelled)).addScaledVector(at.side, landLateral(travelled));
      look.copy(at.point).addScaledVector(at.tangent, landLead(travelled));
      landFrame(Math.min(landLength, travelled + 2.5), next);
      bank = THREE.MathUtils.clamp(next.tangent.dot(at.side) * 1.5, -0.08, 0.08);
      fov = 44;
    } else {
      // The ray stays ahead of the camera through the casement and across the desk, and is on the
      // glass before the camera has come round far enough to see the screen square on.
      const run = Math.min(1, approach / 0.86);
      const landing = run + 0.35 * run * (1 - run);
      rayHome.getPointAt(Math.min(1, landing), head.position);
      z = head.position.z;
      homeCurve.getPointAt(approach, desired);
      // The camera watches the ray all the way in, then lets its eye settle on the desk.
      const lead = 1 - smooth(approach / 0.4);
      look.copy(head.position).addScaledVector(lookGap, lead).lerp(REST_LOOK, smooth((approach - 0.8) / 0.2));
      at.point.copy(head.position);
      rayHome.getTangentAt(Math.min(1, landing), at.tangent).normalize();
      fov = THREE.MathUtils.lerp(44, REST_FOV, smooth((approach - 0.45) / 0.5));
    }

    if (!primed) {
      smoothed.copy(desired);
      smoothedLook.copy(look);
      primed = true;
    }
    const damp = 1 - Math.exp(-dt * 4.8);
    smoothed.lerp(desired, damp);
    smoothedLook.lerp(look, damp);
    roll += (bank - roll) * (1 - Math.exp(-dt * 2.6));
    // The film is over when the damped camera has actually come to rest in the
    // chair (within a millimetre), so handing over to the room moves nothing.
    const home = approach >= 1 && smoothed.distanceToSquared(REST_POSITION) < 1e-6 && smoothedLook.distanceToSquared(REST_LOOK) < 1e-6;
    if (home) {
      smoothed.copy(REST_POSITION);
      smoothedLook.copy(REST_LOOK);
      roll = 0;
    }
    camera.position.copy(smoothed);
    camera.up.set(0, 1, 0);
    camera.lookAt(smoothedLook);
    if (Math.abs(roll) > 1e-4) camera.rotateZ(-roll);
    camera.fov = fov;
    camera.near = stage === 2 ? 0.08 : 0.2;
    camera.far = 900;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const gap = smoothed.distanceTo(head.position);

    // ---- Space ----------------------------------------------------------------------------------
    const inSpace = stage === 0;
    cosmos.visible = inSpace;
    tops.visible = inSpace && z > -90;
    burst.visible = false;
    if (inSpace) {
      stars.position.copy(smoothed);
      corona.quaternion.copy(camera.quaternion);
      // Seen close to, a ball's outline is wider than its radius: the corona starts at the outline.
      const sunAway = smoothed.distanceTo(SUN);
      // A little inside the silhouette, so the corona meets the disc instead of leaving a dark ring.
      coronaMat.uniforms.limb.value = 0.9 / Math.sqrt(Math.max(0.05, 1 - (SUN_RADIUS * SUN_RADIUS) / (sunAway * sunAway)));
      const height = smoothed.distanceTo(EARTH) - EARTH_RADIUS;
      // The drawn map comes up through the photograph as the ground comes close.
      // The painted chart is for naming places from orbit; by the cloud top the ground is the photograph again.
      const drawn = smooth((27 - height) / 17) * (1 - smooth((z + 81) / 3));
      planet.uniforms.drawn.value = drawn;
      planet.uniforms.cloudCover.value = 1 - 0.9 * smooth((20 - height) / 11);
      earthHalo.uniforms.amount.value = 1 - smooth((7 - height) / 4);
      const lowering = smooth((8.5 - height) / 3.2);
      for (const card of topCards) card.material.uniforms.amount.value = lowering;
      // The map lines are for reading the place from orbit; they are gone before the ray meets the cloud.
      const countyFade = smooth((z + 91) / 5.5) * (1 - smooth((z + 81) / 3));
      countyMat.opacity = countyFade * 0.9;
      uasinMat.opacity = smooth((z + 86) / 2.5) * (1 - smooth((z + 81) / 3));
      (pin.material as THREE.MeshBasicMaterial).opacity = smooth((z + 89) / 3) * (1 - smooth((z + 81) / 3));
      starMat.uniforms.opacity.value = 1 - 0.85 * smooth((9 - height) / 5);
      starMat.uniforms.scale.value = Math.min(2, window.devicePixelRatio || 1);
      // Orbits are a diagram, not something light passes: the ray never sees them.
      orbitMat.uniforms.strength.value = 0;
      dustMat.opacity = 0.55 * (1 - smooth((z + 110) / 14));
      const opened = Math.min(1, travelled / 24);
      burst.scale.setScalar(3 + 16 * opened);
      burstMat.opacity = (1 - opened) * (1 - opened) * 0.9;
    }

    // ---- Cloud ----------------------------------------------------------------------------------
    // The cloud stays shut until the window is already large. Further out, the building is the
    // whole picture, and the outside of it does not hold up. It opens a little sooner than the
    // sill so the pasture shows on the way in.
    if (stage === 1) {
      immersed = 1 - smooth((travelled - LAND_CLEAR_FROM) / LAND_CLEAR_OVER);
      veilTone = 1;
    }
    scud.visible = stage === 1 && immersed < 0.85;
    veil.visible = immersed > 0.002;
    if (veil.visible) {
      veil.position.copy(camera.position);
      veil.quaternion.copy(camera.quaternion);
      const tall = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.08;
      seen.copy(head.position).project(camera);
      veilSheets.forEach(({ mesh, material, depth }, index) => {
        mesh.scale.set(tall * depth * camera.aspect, tall * depth, 1);
        material.uniforms.aspect.value = camera.aspect;
        material.uniforms.centre.value.set(seen.x * 0.5 + 0.5, seen.y * 0.5 + 0.5);
        material.uniforms.amount.value = immersed;
        // The farthest sheet closes to solid; the nearer two stay wisps streaming over it.
        // The far sheet closes the view; it stays short of solid, so the cloud keeps a shape.
        material.uniforms.solid.value = index === 0 ? 0.62 * smooth((immersed - 0.2) / 0.7) : 0;
        material.uniforms.bright.value.copy(VEIL_TOP.bright).lerp(VEIL_BASE.bright, veilTone);
        material.uniforms.dark.value.copy(VEIL_TOP.dark).lerp(VEIL_BASE.dark, veilTone);
      });
    }

    // ---- The ray ----------------------------------------------------------------------------------
    // Below the clouds it is daylight: the ray is a small bright bead, not a floodlight.
    const daylight = stage === 0 ? 0 : stage === 1 ? smooth((travelled - LAND_CLEAR_FROM) / 6) : 1;
    const run = stage === 2 ? Math.min(1, approach / 0.86) : 0;
    const sink = stage === 2 ? smooth((approach - 0.9) / 0.04) : 0;
    const waking = stage === 2 ? Math.max(0, Math.min(1, (approach - 0.905) / 0.055)) : 0;
    const wake = stage === 2 ? smooth(waking) * (1 + 0.7 * Math.sin(Math.PI * waking)) : 0;
    const glow = stage === 0 ? 0.55 : THREE.MathUtils.lerp(0.5, 0.22, daylight);
    // Never wider than about a tenth of the view, however close the camera trails it. In the room it
    // is a point of light a few centimetres across, smaller still as it meets the glass.
    const indoors = THREE.MathUtils.lerp(1, 0.6, run) * (1 - sink * 0.7);
    const bead = 1 - immersed * 0.72;
    head.scale.setScalar(Math.max(0.001, Math.min(glow * (1 - daylight * 0.5) * indoors * bead, gap * 0.14 * bead)));
    // Against the lit room it has to be brighter than against the grey field to be seen at all;
    // inside the cloud it is the one thing that shows where the flight is going.
    headMat.opacity = Math.min(1, THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.7, 0.4, daylight), 0.9, run) + immersed * 0.3) * (1 - sink);
    headMat.depthTest = immersed < 0.02;
    // The camera rides the ray until the window; past the sill the ray goes on ahead, to the glass.
    head.visible = stage === 2 && smoothed.z > CASEMENT.z + 0.15 && sink < 1;
    // The trail stops well short of the lens, or its last beads fill the frame.
    const trailLen = Math.min(stage === 0 ? THREE.MathUtils.lerp(16, 3, smooth((z + 104) / 22)) : 1.2, gap * 0.6);
    const trailWidth = stage === 0 ? THREE.MathUtils.lerp(0.42, 0.14, smooth((z + 104) / 22)) : 0.16 * (1 - daylight * 0.45);
    // Followed from behind, the beads line up along the view and add up to white: thin them by how end-on they are.
    const endOn = gap > 1e-3 ? Math.abs(at.tangent.dot(offset.copy(head.position).sub(smoothed).normalize())) : 0;
    const stacked = THREE.MathUtils.lerp(1, 0.16, Math.pow(endOn, 4));
    // The trail is left outside: it must not wash out the room. The bead itself goes all the way.
    const outside = stage === 2 ? 1 - smooth(Math.min(1, approach / 0.35)) : 1;
    const trailOpacity = THREE.MathUtils.lerp(0.5, 0.3, daylight) * outside * stacked * (1 - immersed * 0.7);
    trail.visible = false;
    void trailOpacity;
    trailSprites.forEach((sprite, i) => {
      const t = i / (trailSprites.length - 1);
      sprite.position.copy(head.position).addScaledVector(at.tangent, -trailLen * t);
      const size = trailWidth * (1.1 - t * 0.55);
      sprite.scale.setScalar(size);
      // Additive sprites that overlap add up, so each carries less the more closely they are packed:
      // the streak is as bright as one sprite however long or short it is.
      const packed = Math.min(1, trailLen / (trailSprites.length - 1) / (size * 0.3));
      (sprite.material as THREE.SpriteMaterial).opacity = trailOpacity * (1 - t * 0.75) * packed;
    });

    // ---- The land and the house -------------------------------------------------------------------
    const below = stage > 0;
    // Hidden until the cloud opens on the window. Drawn any sooner, the whole house is the picture.
    const reveal = stage === 2 ? 1 : stage === 1 ? 1 - immersed : 0;
    setLandscapeVisible(reveal > 0.35);
    setHouseVisible(reveal > 0.35);
    // This light has no shadows, so it shines through the wall onto the desk. It goes out as the
    // camera comes in through the window, over the same stretch as the room's own exposure change;
    // left on, the room dimmed in one frame when the film ended.
    sunLight.intensity = below ? 1.15 * smooth((-0.5 - smoothed.z) / 1.1) : 0;
    sky.copy(below ? day : night);
    // Soft handoff into room sky (avoid one-frame pop).
    if (below && smoothed.z > -4) sky.lerp(roomSky, smooth((smoothed.z + 4) / 4));
    scene.background = sky;
    // Dropping out of the cloud base: the land comes up out of the murk over the next few metres.
    const murk = stage === 1 ? 1 - smooth((travelled - LAND_CLEAR_FROM) / (LAND_CLEAR_OVER + 3)) : 0;

    const progress = stage === 0 ? 0.58 * ((travelled - spaceStart) / (spaceLength - spaceStart)) : stage === 1 ? 0.58 + 0.2 * (travelled / landLength) : 0.78 + 0.22 * approach;
    // The highland is named once the cloud has opened enough to see it.
    const text = immersed > 0.45 ? "" : caption(z);
    return { done: home, progress, caption: text, clearAir: below, approach, house: below, murk, wake: below ? wake : 0, immersed };
  }

  function end(camera?: THREE.PerspectiveCamera) {
    cosmos.visible = false;
    tops.visible = false;
    scud.visible = false;
    veil.visible = false;
    head.visible = false;
    trail.visible = false;
    burst.visible = false;
    sunLight.intensity = 0;
    setHouseVisible(true);
    setLandscapeVisible(true);
    scene.background = roomSky;
    if (camera) {
      camera.position.copy(REST_POSITION);
      camera.up.set(0, 1, 0);
      camera.lookAt(REST_LOOK);
      camera.fov = 40;
      camera.near = 0.08;
      camera.far = 500;
      camera.updateProjectionMatrix();
      smoothed.copy(REST_POSITION);
      smoothedLook.copy(REST_LOOK);
    }
  }

  function dispose() {
    scene.remove(cosmos, tops, scud, veil, head, trail, burst, sunLight);
    planet.dispose();
    earthHalo.material.dispose();
    venusHalo.material.dispose();
    maps.forEach((texture) => texture.dispose());
    noise.dispose();
    sunMat.dispose();
    coronaMat.dispose();
    mercury.material.dispose();
    venus.material.dispose();
    orbitMat.dispose();
    starMat.dispose();
    dustMat.dispose();
    [...topCards, ...scudCards].forEach((card) => card.material.dispose());
    veilSheets.forEach((sheet) => sheet.material.dispose());
    trailSprites.forEach((sprite) => (sprite.material as THREE.SpriteMaterial).dispose());
    headMat.dispose();
    burstMat.dispose();
    puff.dispose();
  }

  /** Audit: scrub to a normalized progress without advancing time. */
  function scrub(progress: number, camera: THREE.PerspectiveCamera) {
    const p = Math.max(0, Math.min(0.9999, progress));
    if (p < 0.58) {
      stage = 0;
      travelled = (p / 0.58) * spaceLength * 0.9999;
    } else if (p < 0.78) {
      stage = 1;
      travelled = ((p - 0.58) / 0.2) * landLength * 0.9999;
    } else {
      stage = 2;
      travelled = ((p - 0.78) / 0.22) * homeLength;
    }
    primed = false;
    speed = -1;
    roll = 0;
    return update(1e-4, camera);
  }

  function diagnostics(camera: THREE.PerspectiveCamera) {
    const landscape: Record<string, boolean> = {};
    for (const child of scene.children) {
      if (child.userData.landscape) {
        landscape[child.name || child.type] = child.visible;
      }
    }
    return {
      stage,
      travelled,
      lengths: { space: spaceLength, land: landLength, home: homeLength, homeWindow },
      uClear: 0.58,
      uHouse: 0.78,
      uHome: 1,
      cosmos: cosmos.visible,
      clouds: tops.visible || scud.visible || veil.visible,
      head: head.visible,
      trail: trail.visible,
      sunLight: sunLight.intensity,
      mapsPending: pendingMaps,
      background: scene.background instanceof THREE.Color ? `#${scene.background.getHexString()}` : null,
      camera: {
        position: camera.position.toArray(),
        fov: camera.fov,
        near: camera.near,
        far: camera.far,
      },
      landscape,
      houseHiddenSample: scene.children.filter((c) => !c.visible && !flightObjects.has(c)).length,
    };
  }

  return { begin, update, end, dispose, scrub, diagnostics, maps, ready };
}
