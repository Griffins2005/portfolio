import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { journals, places, shelves, type ShelfId } from "@/lib/room-content";
import type { Shot, StudyPick } from "../study";
import { paintEarth } from "./earth-surface";
import { curve3, FocusDirector, type FocusPose, type Vec3 } from "./focus-director";
import {
  assertStackGaps,
  createJournalStack,
  interruptStack,
  removeFromStack,
  returnToStack,
  type JournalStackState,
} from "./inventory";
import {
  assignLightmapUVs,
  bakeRole,
  buildBakeScene,
  createBakedMaterials,
  loadLightmaps,
  packCharts,
  prepareCharts,
  type BakeLight,
  type LightmapSet,
} from "./lightmap";
import { createSurfaces, fbm } from "./surfaces";

type Pose = { position: THREE.Vector3; look: THREE.Vector3; fov: number };

const DESK_TOP = 0.74; // slab mesh center
const DESK_SLAB = 0.042;
/** True desk face — props/contacts sit here (audit finding B). */
const DESK_SURFACE = DESK_TOP + DESK_SLAB / 2;
const DESK_X = -0.31;
const DESK_Z = -0.6;
const SCREEN = new THREE.Vector3(DESK_X + 0.38, DESK_SURFACE + 0.13, DESK_Z + 0.06);
const READ = new THREE.Vector3(DESK_X - 0.2, DESK_SURFACE + 0.02, DESK_Z + 0.16);
/** Where a book lies open on the desk: between the journal stack and the desk's front edge. */
// Where a book lies open: between the journal stack and the front edge of the desk, clear of the
// stack by a couple of millimetres and of the loose sheets beside the mug, and turned a touch as a
// book put down by hand is.
const SPREAD_AT = new THREE.Vector3(READ.x - 0.052, DESK_SURFACE + 0.002, READ.z + 0.014);
const SPREAD_TURN = 0.02;
const COVER = { width: 0.152, depth: 0.17 };
/**
 * Reading: leaning over the open book, looking almost straight down at it, with the note pad beside it.
 * From the chair the page lay nearly edge-on, and a journal opened from there landed below the frame.
 */
const READ_POSE = {
  position: [READ.x - 0.085, DESK_SURFACE + 0.52, READ.z + 0.24] as [number, number, number],
  look: [READ.x - 0.085, DESK_SURFACE, READ.z - 0.06] as [number, number, number],
  fov: 37,
};
/** The note pad lies on the desk to the left of the open book: centre, width, depth, thickness, turn. */
const PAD = { x: READ.x - 0.252, z: READ.z - 0.012, width: 0.16, depth: 0.22, thick: 0.008, yaw: 0.05 };
const ROOM_L = -1.12;
const ROOM_R = 0.86;
const WALL_Z = -1.12;
const ROOM_FRONT = 0.42;
const ROOM_H = 1.96;

const POSES: Record<Shot, Pose> = {
  // Standing just inside the door, behind the chair: the whole desk, the window and the lamp at once, the
  // way a visitor first takes in a room. Closer and lower, the desk filled the view.
  rest: { position: new THREE.Vector3(0.06, 1.2, 0.37), look: new THREE.Vector3(0.0, 0.94, -0.9), fov: 50 },
  // Out through the open half of the window, clear of the lamp.
  window: { position: new THREE.Vector3(-0.72, 1.2, -0.32), look: new THREE.Vector3(-0.74, 1.12, -12), fov: 34 },
  computer: { position: new THREE.Vector3(SCREEN.x, SCREEN.y - 0.02, SCREEN.z + 0.68), look: new THREE.Vector3(SCREEN.x, SCREEN.y - 0.02, SCREEN.z), fov: 30 },
  work: { position: new THREE.Vector3(READ.x + 0.04, 0.98, READ.z + 0.5), look: new THREE.Vector3(READ.x, DESK_SURFACE + 0.03, READ.z), fov: 28 },
  // From the front-left corner of the desk, so the journal stack and the lamp stay out of the way.
  globe: { position: new THREE.Vector3(DESK_X - 0.36, 1.14, DESK_Z + 0.3), look: new THREE.Vector3(DESK_X - 0.42, DESK_SURFACE + 0.19, DESK_Z - 0.12), fov: 32 },
  phone: { position: new THREE.Vector3(-0.46, 1.22, -0.52), look: new THREE.Vector3(-1.08, 1.22, -0.52), fov: 34 },
  // Far enough back that all three shelves and their labels are in frame (the top and bottom rows were cut off).
  shelf: { position: new THREE.Vector3(0.5, 1.15, 0.3), look: new THREE.Vector3(0.63, 1.14, -0.98), fov: 40 },
  // The whole set on its table in frame (the top of the screen was cut off), from far enough to the right that
  // the desk keyboard stays clear of the picture.
  tv: { position: new THREE.Vector3(-0.3, 0.92, 0.02), look: new THREE.Vector3(0.73, 0.78, -0.16), fov: 32 },
};

type VolumeMesh = {
  mesh: THREE.Mesh;
  home: THREE.Vector3;
  homeQuat: THREE.Quaternion;
  /** Where the shut volume is set down on the desk, and how it lies there: on the right half of where it will open. */
  read: THREE.Vector3;
  readQuat: THREE.Quaternion;
  pullOffset: THREE.Vector3;
  thickness: number;
  index: number;
  shelf?: ShelfId;
  /**
   * home: in its place. out: on the short straight run between its place and the point just clear
   * of it. carry: in the air between there and the desk. read: on the desk, opening, open or shutting.
   */
  phase: "home" | "out" | "carry" | "read";
  /** How far along the run out of its place: 0 in it, 1 clear of it. */
  slide: number;
  /** How far along the carry: 0 just clear of its place, 1 set down on the desk. */
  trip: number;
  /** Where it rests when it is in its place: its home, or leaning, or on the way between the two. */
  rest: THREE.Vector3;
  restQuat: THREE.Quaternion;
  spread: THREE.Group;
  /** How far the book on the desk has been opened: 0 shut, 1 lying flat. */
  opened: number;
  /** A shelf book whose left-hand neighbour is out tips into the gap: where it rests then. */
  lean?: { position: THREE.Vector3; quat: THREE.Quaternion };
};

/** The facing pages of the open book, each a little narrower than it is deep. */
const PAGE = { width: 0.146, depth: 0.156 };

type Bin = { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
let bin: Bin = { geometries: [], materials: [], textures: [] };

function trackGeometry(geometry: THREE.BufferGeometry) {
  bin.geometries.push(geometry);
  return geometry;
}

function trackMaterial<T extends THREE.Material>(material: T) {
  bin.materials.push(material);
  return material;
}

function trackTexture(texture: THREE.Texture, colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace) {
  bin.textures.push(texture);
  texture.colorSpace = colorSpace;
  texture.anisotropy = 8;
  return texture;
}

function canvasTexture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return trackTexture(texture);
}

function standard(params: THREE.MeshStandardMaterialParameters) {
  return trackMaterial(new THREE.MeshStandardMaterial(params));
}

function addBox(
  parent: THREE.Object3D,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material | THREE.Material[],
  pick?: StudyPick,
) {
  const mesh = new THREE.Mesh(trackGeometry(new THREE.BoxGeometry(...size)), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (pick) mesh.userData.pick = pick;
  parent.add(mesh);
  return mesh;
}

function addRound(
  parent: THREE.Object3D,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material,
  radius: number,
  pick?: StudyPick,
) {
  const mesh = new THREE.Mesh(trackGeometry(new RoundedBoxGeometry(...size, 2, radius)), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (pick) mesh.userData.pick = pick;
  parent.add(mesh);
  return mesh;
}

function spineTexture(title: string, color: string, vertical: boolean) {
  const width = vertical ? 160 : 640;
  const height = vertical ? 640 : 180;
  return canvasTexture(width, height, (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#e4c48a";
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, width - 20, height - 20);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#f0d7a4";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.save();
    if (vertical) {
      ctx.translate(width / 2, height / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.font = "600 54px Georgia, serif";
      ctx.fillText(title, 0, 0, height - 80);
    } else {
      ctx.font = "600 48px Georgia, serif";
      ctx.fillText(title, width / 2, height / 2, width - 48);
    }
    ctx.restore();
  });
}

/** Turn a shell inside out: same shape, facing inwards (the inside of a mug or a shade). */
function inward(geometry: THREE.BufferGeometry) {
  const index = geometry.index;
  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      const b = index.getX(i + 1);
      index.setX(i + 1, index.getX(i + 2));
      index.setX(i + 2, b);
    }
  }
  const normal = geometry.getAttribute("normal");
  for (let i = 0; i < normal.count; i += 1) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  return geometry;
}

/**
 * The cut edge of a block of pages: fine leaves, a few slightly proud or shadowed, so the block
 * reads as paper and not as a painted face. `upright` turns the leaves for a book standing on a shelf.
 */
function pageEdge(upright = false) {
  const map = canvasTexture(8, 256, (ctx) => {
    for (let row = 0; row < 256; row += 2) {
      const n = Math.sin(row * 12.9898) * 43758.5453;
      const r = n - Math.floor(n);
      // Most leaves sit level; now and then one is set back and takes a shadow.
      const shade = r < 0.08 ? 0.8 : 0.93 + r * 0.07;
      ctx.fillStyle = `rgb(${Math.round(239 * shade)}, ${Math.round(230 * shade)}, ${Math.round(212 * shade)})`;
      ctx.fillRect(0, row, 8, 2);
    }
  });
  if (upright) {
    map.center.set(0.5, 0.5);
    map.rotation = Math.PI / 2;
  }
  return standard({ map, roughness: 0.9, metalness: 0 });
}

/** A square-ended keycap: sides lean in to a smaller top, with a narrow bevel that catches the light. */
function keycapGeometry(width: number, depth: number, height: number) {
  const ring = (y: number, side: number, front: number, back: number) => [
    new THREE.Vector3(-width / 2 + side, y, depth / 2 - front),
    new THREE.Vector3(width / 2 - side, y, depth / 2 - front),
    new THREE.Vector3(width / 2 - side, y, -depth / 2 + back),
    new THREE.Vector3(-width / 2 + side, y, -depth / 2 + back),
  ];
  const base = ring(0, 0, 0, 0);
  // The top sits a little towards the back, as on a sculpted cap.
  const shoulder = ring(height - 0.0007, 0.0017, 0.0012, 0.0024);
  const top = ring(height, 0.0024, 0.0019, 0.0031);
  const points: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    for (const v of [a, b, c, a, c, d]) points.push(v.x, v.y, v.z);
  };
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
    quad(base[i], base[j], shoulder[j], shoulder[i]);
    quad(shoulder[i], shoulder[j], top[j], top[i]);
  }
  quad(top[0], top[1], top[2], top[3]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** Every open book shares one set of page textures: they are identical, and sixteen copies cost 37 MB. */
let spreadKit: { owner: object; leaf: THREE.Material; cut: THREE.Material } | null = null;

function makeOpenBook(cover: THREE.Material, leaves = 0.008) {
  const group = new THREE.Group();
  const paper = standard({ color: "#f7f1e4", roughness: 0.94 });
  // The open book moves, so it cannot be in the lightmap: it carries its own soft contact shadow.
  const blob = canvasTexture(64, 64, (ctx) => {
    const fade = ctx.createRadialGradient(32, 32, 10, 32, 32, 32);
    fade.addColorStop(0, "rgba(20, 12, 8, 0.55)");
    fade.addColorStop(0.6, "rgba(20, 12, 8, 0.3)");
    fade.addColorStop(1, "rgba(20, 12, 8, 0)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 64, 64);
  });
  const softShadow = trackMaterial(new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }));
  const contact = new THREE.Mesh(trackGeometry(new THREE.PlaneGeometry(0.42, 0.26)), softShadow);
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, 0.001, 0);
  // Sized to lie between the journal stack and the front edge of the desk without touching either.
  // The left board and the left half of the leaves turn about the spine, so the book is seen to open
  // and to shut: it used to change from a shut block to an open one between two frames.
  const HINGE = 0.0045 + leaves;
  const turning = new THREE.Group();
  turning.position.set(0, HINGE, 0);
  const leftCover = new THREE.Mesh(trackGeometry(new THREE.BoxGeometry(COVER.width, 0.005, COVER.depth)), cover);
  // The boards splay a little from the spine; lifted by that much so their outer edges rest on the desk, not in it.
  leftCover.position.set(-0.077, 0.005 - HINGE, 0);
  leftCover.rotation.z = 0.03;
  leftCover.castShadow = true;
  const rightCover = new THREE.Mesh(trackGeometry(new THREE.BoxGeometry(COVER.width, 0.005, COVER.depth)), cover);
  rightCover.position.set(0.077, 0.005, 0);
  rightCover.rotation.z = -0.03;
  rightCover.castShadow = true;
  if (!spreadKit || spreadKit.owner !== bin) spreadKit = { owner: bin, ...openPages() };
  const { leaf, cut } = spreadKit;
  // Each half of the block shows its own half of the spread.
  const half = (side: -1 | 1) => {
    const geometry = trackGeometry(new THREE.BoxGeometry(PAGE.width, leaves, PAGE.depth));
    const uv = geometry.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i += 1) uv.setX(i, uv.getX(i) * 0.5 + (side > 0 ? 0.5 : 0));
    return new THREE.Mesh(geometry, [cut, cut, leaf, paper, cut, cut]);
  };
  const leftPages = half(-1);
  leftPages.position.set(-PAGE.width / 2, 0.005 + leaves / 2 - HINGE, 0);
  const rightPages = half(1);
  rightPages.position.set(PAGE.width / 2, 0.005 + leaves / 2, 0);
  turning.add(leftCover, leftPages);
  group.add(contact, turning, rightCover, rightPages);
  group.visible = false;
  group.userData.spread = true;
  /** Height of the open pages' faces above the desk, in the book's own frame. */
  group.userData.pageTop = 0.005 + leaves + 0.0004;
  /** 0 shut (the left half folded over onto the right), 1 lying flat. */
  group.userData.swing = (amount: number) => {
    turning.rotation.z = -Math.PI * (1 - amount);
    // The shadow belongs to the half that is on the desk until the other half comes down beside it.
    contact.scale.x = 0.5 + 0.5 * amount;
    contact.position.x = 0.075 * (1 - amount);
  };
  return group;
}

/** The two facing pages: plain leaves that darken into the fold and at the outer edges, as paper does. */
function openPages() {
  const leaves = canvasTexture(1024, 568, (ctx) => {
    ctx.fillStyle = "#f4eddc";
    ctx.fillRect(0, 0, 1024, 568);
    // Plain leaves: what is written in the book is set onto them in the page's own coordinates
    // (see `pageCorners`), so the paper itself carries no rules for the lines of text to fight with.
    for (let i = 0; i < 2600; i += 1) {
      const n = Math.sin(i * 78.233) * 43758.5453;
      const m = Math.sin(i * 12.9898) * 24634.6345;
      ctx.fillStyle = `rgba(120, 96, 60, ${0.018 + 0.03 * (m - Math.floor(m))})`;
      ctx.fillRect((n - Math.floor(n)) * 1024, (m - Math.floor(m)) * 568, 2 + (i % 3), 1);
    }
    const fold = ctx.createLinearGradient(452, 0, 572, 0);
    fold.addColorStop(0, "rgba(58, 44, 30, 0)");
    fold.addColorStop(0.44, "rgba(58, 44, 30, 0.2)");
    fold.addColorStop(0.5, "rgba(40, 30, 20, 0.5)");
    fold.addColorStop(0.56, "rgba(58, 44, 30, 0.2)");
    fold.addColorStop(1, "rgba(58, 44, 30, 0)");
    ctx.fillStyle = fold;
    ctx.fillRect(452, 0, 120, 568);
    for (const [from, to] of [
      [0, 30],
      [1024, 994],
    ]) {
      const edge = ctx.createLinearGradient(from, 0, to, 0);
      edge.addColorStop(0, "rgba(58, 44, 30, 0.16)");
      edge.addColorStop(1, "rgba(58, 44, 30, 0)");
      ctx.fillStyle = edge;
      ctx.fillRect(Math.min(from, to), 0, 30, 568);
    }
  });
  leaves.anisotropy = 8;
  return { leaf: standard({ map: leaves, roughness: 0.94 }), cut: pageEdge() };
}

export function createStudyRoom(opts: { reducedMotion?: boolean } = {}) {
  bin = { geometries: [], materials: [], textures: [] };
  const localBin = bin;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#d7ebe3");
  // Mist for the outdoor leg of the arrival. Attached from the start with no density, so turning it up rebuilds no shader.
  const HAZE_DENSITY = 0.045;
  // Warm mist, the same air as the late-day sky. Grey fog turned the pasture back into an overcast.
  const haze = new THREE.FogExp2(new THREE.Color().setRGB(0.86, 0.9, 0.78, THREE.SRGBColorSpace), 0);
  scene.fog = haze;
  const camera = new THREE.PerspectiveCamera(POSES.rest.fov, 1, 0.08, 500);
  camera.position.copy(POSES.rest.position);
  const look = POSES.rest.look.clone();
  camera.up.set(0, 1, 0);
  camera.lookAt(look);

  const goal = POSES.rest.position.clone();
  const goalLook = POSES.rest.look.clone();
  const yawOffset = new THREE.Vector3();
  const yawAxis = new THREE.Vector3(0, 1, 0);
  let goalFov = POSES.rest.fov;
    let frameReady = false;
  let focusKey = "rest";
  const reducedMotion =
    opts.reducedMotion ??
    (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const focusDirector = new FocusDirector(
    {
      name: "rest",
      position: POSES.rest.position.toArray() as Vec3,
      look: POSES.rest.look.toArray() as Vec3,
      fov: POSES.rest.fov,
    },
    { reducedMotion: Boolean(reducedMotion), duration: 0.82, contentAt: 0.9 },
  );

  // ---- Views that frame a thing -----------------------------------------------------------------
  // A screen, a shelf row or an open book is a rectangle in the room. Its view is worked out from
  // that rectangle and the shape of the window, so it fills the picture on a wide monitor and still
  // fits, whole, on a phone held upright.
  let viewAspect = 1.6;
  type Subject = { center: THREE.Vector3; normal: THREE.Vector3; up: THREE.Vector3; width: number; height: number };
  type Framing = {
    fov: number;
    /** The most of the picture's width and height the rectangle may take. */
    fillX: number;
    fillY: number;
    /** Stand this far round to the side of / above the rectangle's axis (radians). */
    yaw?: number;
    pitch?: number;
    /** Slide the rectangle off the middle of the picture, as a share of the picture (+ is right / up). */
    shiftX?: number;
    shiftY?: number;
    /** The room is small: past this distance the lens widens instead of the camera backing through a wall. */
    maxDistance?: number;
    /**
     * Seen at a slant, a rectangle's near edge is longer than its far one. With this set the camera
     * backs off until all four corners are inside the share of the picture asked for.
     */
    corners?: boolean;
  };
  function framePose(name: string, subject: Subject, f: Framing): FocusPose {
    let tan = Math.tan(THREE.MathUtils.degToRad(f.fov) / 2);
    let distance = Math.max(subject.width / (f.fillX * 2 * tan * viewAspect), subject.height / (f.fillY * 2 * tan));
    if (f.maxDistance && distance > f.maxDistance) {
      tan *= distance / f.maxDistance;
      distance = f.maxDistance;
    }
    const right = new THREE.Vector3().crossVectors(subject.up, subject.normal).normalize();
    const yaw = f.yaw ?? 0;
    const pitch = f.pitch ?? 0;
    const from = subject.normal
      .clone()
      .multiplyScalar(Math.cos(yaw) * Math.cos(pitch))
      .addScaledVector(right, Math.sin(yaw) * Math.cos(pitch))
      .addScaledVector(subject.up, Math.sin(pitch));
    if (f.corners) {
      // Looking at the rectangle's middle from `from`: how far out, in the picture, its corners fall.
      const forward = from.clone().negate();
      const side = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
      if (side.lengthSq() < 1e-6) side.copy(right);
      side.normalize();
      const upward = new THREE.Vector3().crossVectors(side, forward).normalize();
      const corner = new THREE.Vector3();
      for (let pass = 0; pass < 4; pass += 1) {
        let grow = 0;
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          corner
            .copy(subject.center)
            .addScaledVector(right, (sx * subject.width) / 2)
            .addScaledVector(subject.up, (sy * subject.height) / 2)
            .sub(subject.center)
            .addScaledVector(from, -distance);
          const depth = corner.dot(forward);
          grow = Math.max(grow, Math.abs(corner.dot(side)) / (depth * tan * viewAspect * f.fillX), Math.abs(corner.dot(upward)) / (depth * tan * f.fillY));
        }
        distance *= grow;
      }
    }
    const position = subject.center.clone().addScaledVector(from, distance);
    const lookAt = subject.center
      .clone()
      .addScaledVector(right, -(f.shiftX ?? 0) * 2 * tan * viewAspect * distance)
      .addScaledVector(subject.up, -(f.shiftY ?? 0) * 2 * tan * distance);
    return {
      name,
      position: position.toArray() as Vec3,
      look: lookAt.toArray() as Vec3,
      fov: THREE.MathUtils.radToDeg(2 * Math.atan(tan)),
    };
  }
  /** Filled in as the room is built. */
  const framed: Record<string, (() => FocusPose) | undefined> = {};

  function poseFromShot(
    shot: Shot,
    journalIndex: number | null,
    bookShelf: ShelfId | null,
    bookIndex: number | null,
    row: ShelfId | null = null,
  ): FocusPose {
    // Opening a book moves attention to the reading surface, wherever the camera was.
    if (journalIndex !== null || (shot === "shelf" && bookShelf !== null && bookIndex !== null)) {
      return framed.read ? framed.read() : { name: "read", position: READ_POSE.position, look: READ_POSE.look, fov: READ_POSE.fov };
    }
    const key = shot === "shelf" && row ? `shelf:${row}` : shot;
    const made = framed[key] ?? framed[shot];
    if (made) return made();
    const pose = POSES[shot];
    return {
      name: shot,
      position: pose.position.toArray() as Vec3,
      look: pose.look.toArray() as Vec3,
      fov: pose.fov,
    };
  }

  function liveCameraPose(name: string): FocusPose {
    return {
      name,
      position: camera.position.toArray() as Vec3,
      look: look.toArray() as Vec3,
      fov: camera.fov,
    };
  }

  // ---- Looking around ---------------------------------------------------------------------------
  // The camera has one path between views (the FocusDirector). On top of it the visitor may turn
  // their head: a yaw and a pitch about the camera's own position, held inside limits that belong
  // to the view they are in. Nothing coasts: a drag turns the view by exactly what was dragged, and
  // a key press is eased over a fixed time and then stops dead.
  /** Turned since the current view was asked for. Positive yaw is to the left, positive pitch is up. */
  const turn = { yaw: 0, pitch: 0 };
  /** What the resting view had been turned by when it was last asked for: part of that view. */
  const folded = { yaw: 0, pitch: 0 };
  /** Where the visitor last left the resting view looking; coming back returns there. */
  const overview = { yaw: 0, pitch: 0 };
  /** A key press still being played out. */
  const pending = { yaw: 0, pitch: 0 };
  /** [yaw right, yaw left, pitch down, pitch up], radians. */
  const LOOK: Record<string, [number, number, number, number]> = {
    // From the chair: as far right as the television, as far left as the telephone, up to the top shelf.
    rest: [-1.1, 1.02, -0.3, 0.44],
    window: [-0.3, 0.3, -0.14, 0.14],
    // The terminal's text is laid over the tube square-on.
    computer: [0, 0, 0, 0],
    work: [-0.2, 0.2, -0.1, 0.12],
    globe: [-0.2, 0.2, -0.1, 0.12],
    phone: [-0.2, 0.2, -0.12, 0.12],
    shelf: [-0.2, 0.2, -0.14, 0.14],
    tv: [-0.12, 0.12, -0.08, 0.08],
    read: [-0.05, 0.05, -0.04, 0.04],
  };
  const lookLimits = (key: string) => LOOK[key.split(":")[0]] ?? LOOK.work;
  const turnRight = new THREE.Vector3();
  function turnDir(direction: THREE.Vector3, yaw: number, pitch: number) {
    if (yaw) direction.applyAxisAngle(yawAxis, yaw);
    if (pitch) {
      turnRight.crossVectors(direction, yawAxis);
      if (turnRight.lengthSq() > 1e-8) direction.applyAxisAngle(turnRight.normalize(), pitch);
    }
    return direction;
  }

  const surfaces = createSurfaces(trackTexture);
  const darkWood = trackMaterial(surfaces.timber([58, 36, 24], [26, 14, 8], [2, 1]));
  const deskWood = trackMaterial(surfaces.timber([118, 76, 46], [62, 36, 20], [1.2, 1.6]));
  // The case of the bookshelf. The window frame's near-black timber left the recess with nothing to
  // reflect, so a fifth of the resting view held no detail.
  const shelfWood = trackMaterial(surfaces.timber([104, 64, 40], [56, 32, 19], [1, 2]));
  let photosPending = 0;
  /**
   * Replace a painted timber's maps with photographed ones once they have decoded. The images go into
   * the existing textures, so every material sharing them (the baked twins too) picks them up, and the
   * painted timber shows in the meantime.
   */
  function photograph(material: THREE.MeshStandardMaterial, name: string, repeat: [number, number]) {
    const loader = new THREE.ImageLoader();
    const slots = [
      [material.map, "color"],
      [material.normalMap, "normal"],
      [material.roughnessMap, "roughness"],
    ] as const;
    // Set now, not on arrival: the baked twin copies these numbers when it is made.
    material.roughness = 1;
    material.normalScale.set(1, 1);
    photosPending += 1;
    Promise.all(slots.map(([, kind]) => loader.loadAsync(`/room/materials/${name}-${kind}.webp`)))
      .then((images) => {
        if (bin !== localBin) return;
        slots.forEach(([texture], index) => {
          if (!texture) return;
          texture.image = images[index];
          texture.repeat.set(repeat[0], repeat[1]);
          texture.needsUpdate = true;
        });
      })
      .catch(() => {})
      .finally(() => {
        photosPending -= 1;
      });
  }
  // Poly Haven "Dark Wood" (CC0): a 2 m tile, laid at about its true size along the desk.
  photograph(deskWood, "mahogany", [0.62, 0.28]);
  const floorMat = trackMaterial(surfaces.timber([72, 44, 28], [32, 18, 10], [2, 6]));
  const wall = trackMaterial(surfaces.plaster([162, 118, 86], [2, 2]));
  const plaster = trackMaterial(surfaces.plaster([178, 138, 102], [1.4, 1.4]));
  const facade = trackMaterial(surfaces.plaster([168, 140, 110], [2, 2]));
  floorMat.normalScale.set(0.18, 0.18);
  floorMat.roughness = 0.96;
  const front = [wall, wall, wall, wall, wall, facade];
  const brass = standard({ color: "#b8893e", roughness: 0.28, metalness: 0.92 });
  // Powered-on but idle tube: a faint phosphor field with scanlines behind dark glass.
  const phosphor = canvasTexture(256, 192, (ctx) => {
    const glow = ctx.createRadialGradient(128, 96, 10, 128, 96, 150);
    glow.addColorStop(0, "#5c8f6e");
    glow.addColorStop(0.7, "#2c4a38");
    glow.addColorStop(1, "#0c1410");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    for (let y = 0; y < 192; y += 2) ctx.fillRect(0, y, 256, 1);
  });
  const screenMat = standard({
    color: "#060908",
    roughness: 0.16,
    metalness: 0,
    emissive: "#ffffff",
    emissiveMap: phosphor,
    emissiveIntensity: 0.16,
  });
  const tvMat = standard({ color: "#070b12", roughness: 0.12, metalness: 0.2, emissive: "#0a1018", emissiveIntensity: 0.35 });

  // Light. The lamp and the sky are baked into lightmaps (tools/bake/bake-room.py); what stays
  // live is the lamp as a spot for the few things that move, and for highlights everywhere.
  const LAMP_COLOR = new THREE.Color(1.0, 0.71, 0.42);
  const SKY_COLOR = new THREE.Color(0.82, 0.88, 1.0);
  // Behind the journals, in front of the window: in frame from the resting chair.
  const lampX = DESK_X - 0.09;
  const lampZ = DESK_Z - 0.16;
  const bulbY = DESK_SURFACE + 0.365;
  const lampLight = new THREE.SpotLight(LAMP_COLOR, 1, 0, 1.05, 0.35, 2);
  lampLight.position.set(lampX, bulbY, lampZ);
  lampLight.target.position.set(lampX, DESK_SURFACE, lampZ);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  lampLight.shadow.camera.near = 0.04;
  lampLight.shadow.camera.far = 3;
  lampLight.shadow.bias = -0.0004;
  lampLight.shadow.normalBias = 0.01;
  scene.add(lampLight, lampLight.target);
  // Ceiling light: an opal glass dome on a brass ring. It is the room's soft fill, so the faces
  // turned away from both the window and the desk lamp (the monitor, the spines) are not in the dark.
  const CEILING_RATIO = 2.5; // its strength next to the desk lamp's
  const DOME_GLOW = 5;
  const ceilingLampAt = new THREE.Vector3((ROOM_L + ROOM_R) / 2, ROOM_H - 0.05, -0.12);
  const ceilingLight = new THREE.PointLight(LAMP_COLOR, CEILING_RATIO, 0, 2);
  ceilingLight.position.copy(ceilingLampAt).setY(ceilingLampAt.y - 0.07);
  scene.add(ceilingLight);
  const domeMat = standard({ color: "#fff6e6", emissive: "#ffd9a8", emissiveIntensity: DOME_GLOW, roughness: 0.35 });
  const dome = new THREE.Mesh(trackGeometry(new THREE.SphereGeometry(0.11, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), domeMat);
  dome.scale.y = 0.5;
  dome.position.copy(ceilingLampAt);
  dome.userData.bake = "skip";
  dome.raycast = () => {};
  scene.add(dome);
  const domeRing = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(0.118, 0.118, 0.014, 48)), brass);
  domeRing.position.copy(ceilingLampAt).setY(ceilingLampAt.y - 0.007);
  domeRing.raycast = () => {};
  scene.add(domeRing);
  // Stand-in lighting, used only while (or if) the baked lightmaps are not available.
  const fallbackSky = new THREE.HemisphereLight("#dfe6f0", "#6a5040", 1.1);
  const fallbackWindow = new THREE.DirectionalLight("#dbe6f4", 1.4);
  fallbackWindow.position.set(-0.5, 1.6, -2.4);
  scene.add(fallbackSky, fallbackWindow);

  const roomCx = (ROOM_L + ROOM_R) / 2;
  const roomCz = (WALL_Z + ROOM_FRONT) / 2;
  const roomW = ROOM_R - ROOM_L;
  const roomD = ROOM_FRONT - WALL_Z;
  // Lightmap texels go where the camera can see: indoor faces get full density, the rest a sliver.
  // Order is +x, -x, +y, -y, +z, -z.
  const floor = addBox(scene, [roomW, 0.08, roomD], [roomCx, -0.04, roomCz], floorMat);
  floor.userData.pick = { kind: "shot", shot: "rest" } satisfies StudyPick;
  floor.userData.lmFaces = [0.15, 0.15, 1, 0.15, 0.15, 0.15];
  const ceiling = addBox(scene, [roomW, 0.1, roomD], [roomCx, ROOM_H, roomCz], plaster);
  ceiling.userData.lmFaces = [0.15, 0.15, 0.15, 1, 0.15, 0.15];
  const leftWall = addBox(scene, [0.1, ROOM_H, roomD], [ROOM_L, ROOM_H / 2, roomCz], [wall, facade, wall, wall, wall, wall]);
  leftWall.userData.lmFaces = [1, 0.25, 0.15, 0.15, 0.15, 0.15];
  const rightWall = addBox(scene, [0.1, ROOM_H, roomD], [ROOM_R, ROOM_H / 2, roomCz], [facade, wall, wall, wall, wall, wall]);
  rightWall.userData.lmFaces = [0.25, 1, 0.15, 0.15, 0.15, 0.15];
  // The wall behind the camera. Nobody looks at it, but without it the room is open to the sky
  // and the light in here would be wrong.
  const backWall = addBox(scene, [roomW + 0.1, ROOM_H, 0.08], [roomCx, ROOM_H / 2, ROOM_FRONT], [wall, wall, wall, wall, facade, wall]);
  backWall.userData.lmFaces = [0.15, 0.15, 0.15, 0.15, 0.15, 0.5];
  backWall.raycast = () => {};
  const base = darkWood;
  addBox(scene, [roomW - 0.02, 0.07, 0.03], [roomCx, 0.035, WALL_Z + 0.055], base);
  addBox(scene, [0.03, 0.07, roomD - 0.08], [ROOM_L + 0.06, 0.035, roomCz], base);
  addBox(scene, [0.03, 0.07, roomD - 0.08], [ROOM_R - 0.06, 0.035, roomCz], base);

  const wallZ = WALL_Z;
  const winX0 = -1.0;
  const winX1 = 0.02;
  const winY0 = 0.7;
  const winY1 = 1.84;
  const leftPier = winX0 - ROOM_L;
  const rightPier = ROOM_R - winX1;
  for (const piece of [
    addBox(scene, [leftPier, ROOM_H, 0.08], [ROOM_L + leftPier / 2, ROOM_H / 2, wallZ], front),
    addBox(scene, [rightPier, ROOM_H, 0.08], [winX1 + rightPier / 2, ROOM_H / 2, wallZ], front),
    addBox(scene, [winX1 - winX0, winY0, 0.08], [(winX0 + winX1) / 2, winY0 / 2, wallZ], front),
    addBox(scene, [winX1 - winX0, ROOM_H - winY1, 0.08], [(winX0 + winX1) / 2, (winY1 + ROOM_H) / 2, wallZ], front),
  ]) {
    piece.userData.lmFaces = [1, 1, 1, 1, 1, 0.3];
  }
  // Outside. The arrival sees the house from the field, so it gets a whole roof,
  // weatherboards, a footing and a gravel yard, not the bare back of the room's walls.
  const roof = standard({ color: "#3a332e", roughness: 0.8, metalness: 0.05 });
  const eaveZ = wallZ - 0.59;
  const roofBackZ = ROOM_FRONT + 0.3;
  // Soffit under the eave (same reach and height as before, so the window takes the same sky).
  // It stops at the wall's outer face; it used to run 7 cm into the room and show as a dark lip under the ceiling.
  addBox(scene, [roomW + 0.6, 0.11, wallZ - 0.04 - eaveZ], [roomCx, ROOM_H - 0.005, (eaveZ + wallZ - 0.04) / 2], roof).userData.lmScale = 0.3;
  addBox(scene, [roomW + 0.6, 0.06, roofBackZ - eaveZ], [roomCx, ROOM_H + 0.08, (eaveZ + roofBackZ) / 2], roof).userData.lmScale = 0.25;
  const boardMap = canvasTexture(512, 512, (ctx) => {
    const tone = (i: number) => {
      const v = Math.sin(i * 53.3 + 7.7) * 43758.5453;
      return v - Math.floor(v);
    };
    // Four boards a tile. Each weathers a little differently and overlaps the one below.
    for (let board = 0; board < 4; board += 1) {
      const y = board * 128;
      const shade = 0.86 + tone(board) * 0.2;
      ctx.fillStyle = `rgb(${Math.floor(132 * shade)}, ${Math.floor(112 * shade)}, ${Math.floor(92 * shade)})`;
      ctx.fillRect(0, y, 512, 128);
      for (let line = 0; line < 70; line += 1) {
        ctx.fillStyle = `rgba(${tone(line + board * 100) > 0.5 ? "190, 172, 150" : "60, 46, 34"}, ${0.05 + tone(line * 3 + board) * 0.1})`;
        ctx.fillRect(tone(line * 7 + board) * 512 - 120, y + 6 + tone(line * 11 + board) * 118, 90 + tone(line * 13) * 260, 1 + tone(line * 17) * 1.5);
      }
      const lap = ctx.createLinearGradient(0, y, 0, y + 16);
      lap.addColorStop(0, "rgba(20, 14, 10, 0.75)");
      lap.addColorStop(1, "rgba(20, 14, 10, 0)");
      ctx.fillStyle = lap;
      ctx.fillRect(0, y, 512, 16);
      ctx.fillStyle = "rgba(214, 198, 176, 0.35)";
      ctx.fillRect(0, y + 125, 512, 3);
    }
  });
  boardMap.wrapS = THREE.RepeatWrapping;
  boardMap.wrapT = THREE.RepeatWrapping;
  const boards = standard({ map: boardMap, roughness: 0.86, metalness: 0 });
  const BOARD = 0.016;
  const outFront = wallZ - 0.04;
  const outLeft = ROOM_L - 0.05;
  const outRight = ROOM_R + 0.05;
  const outBack = ROOM_FRONT + 0.04;
  const cladTop = ROOM_H - 0.06;
  /** A weatherboard panel between two corners, with boards the same size whatever the panel's. */
  const clad = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    const geometry = trackGeometry(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0));
    const center = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const position = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    const along = x1 - x0 > z1 - z0 ? "x" : "z";
    for (let i = 0; i < uv.count; i += 1) {
      const run = along === "x" ? position.getX(i) + center.x : position.getZ(i) + center.z;
      uv.setXY(i, run / 1.1, (position.getY(i) + center.y) / 0.56);
    }
    const panel = new THREE.Mesh(geometry, boards);
    panel.position.copy(center);
    panel.castShadow = true;
    panel.receiveShadow = true;
    panel.raycast = () => {};
    panel.userData.lmScale = 0.3;
    scene.add(panel);
    return panel;
  };
  clad(outLeft - BOARD, winX0, 0, cladTop, outFront - BOARD, outFront);
  clad(winX1, outRight + BOARD, 0, cladTop, outFront - BOARD, outFront);
  clad(winX0, winX1, 0, winY0, outFront - BOARD, outFront);
  clad(winX0, winX1, winY1, cladTop, outFront - BOARD, outFront);
  clad(outLeft - BOARD, outLeft, 0, ROOM_H + 0.05, outFront, outBack);
  clad(outRight, outRight + BOARD, 0, ROOM_H + 0.05, outFront, outBack);
  for (const x of [outLeft - BOARD / 2, outRight + BOARD / 2]) {
    const corner = addBox(scene, [0.06, cladTop, 0.06], [x, cladTop / 2, outFront - BOARD / 2], darkWood);
    corner.userData.lmScale = 0.3;
    corner.raycast = () => {};
  }
  const concrete = trackMaterial(surfaces.plaster([150, 147, 140], [3, 3]));
  const footing = addBox(
    scene,
    [outRight - outLeft + 0.2, 0.24, outBack - outFront + 0.2],
    [roomCx, -0.125, (outFront + outBack) / 2],
    concrete,
  );
  footing.userData.lmScale = 0.25;
  footing.raycast = () => {};
  // A gravel apron round the footing, about a stride wide, then the field.
  const gravelMap = canvasTexture(512, 512, (ctx) => {
    const tone = (i: number) => {
      const v = Math.sin(i * 91.7 + 3.1) * 43758.5453;
      return v - Math.floor(v);
    };
    ctx.fillStyle = "rgb(92, 87, 79)";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i += 1) {
      const shade = 58 + tone(i) * 96;
      const size = 1.6 + tone(i * 3 + 1) * 3.4;
      const x = tone(i * 5 + 2) * 512;
      const y = tone(i * 7 + 3) * 512;
      ctx.fillStyle = `rgb(${Math.floor(shade * 1.03)}, ${Math.floor(shade)}, ${Math.floor(shade * 0.93)})`;
      // Drawn again across the tile edge so the pattern repeats without a seam.
      for (const dx of [0, x < 8 ? 512 : x > 504 ? -512 : 0]) {
        for (const dy of [0, y < 8 ? 512 : y > 504 ? -512 : 0]) {
          ctx.beginPath();
          ctx.ellipse(x + dx, y + dy, size, size * (0.6 + tone(i * 11) * 0.4), tone(i * 13) * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });
  gravelMap.wrapS = THREE.RepeatWrapping;
  gravelMap.wrapT = THREE.RepeatWrapping;
  const APRON = 0.65;
  const yardW = outRight - outLeft + APRON * 2;
  const yardD = outBack - outFront + APRON * 2;
  gravelMap.repeat.set(yardW / 0.7, yardD / 0.7);
  const gravel = standard({ map: gravelMap, roughness: 1, metalness: 0 });
  const yard = addBox(scene, [yardW, 0.03, yardD], [roomCx, -0.085, (outFront + outBack) / 2], gravel);
  yard.userData.lmFaces = [0.1, 0.1, 0.3, 0.05, 0.1, 0.1];
  yard.raycast = () => {};
  addBox(scene, [winX1 - winX0 + 0.12, 0.045, 0.18], [(winX0 + winX1) / 2, winY0 - 0.02, wallZ - 0.06], darkWood);

  const frameMat = darkWood;
  const frameT = 0.045;
  addBox(scene, [winX1 - winX0 + frameT * 2, frameT, 0.08], [(winX0 + winX1) / 2, winY1, wallZ + 0.02], frameMat);
  addBox(scene, [winX1 - winX0 + frameT * 2, frameT, 0.08], [(winX0 + winX1) / 2, winY0, wallZ + 0.02], frameMat);
  addBox(scene, [frameT, winY1 - winY0, 0.08], [winX0, (winY0 + winY1) / 2, wallZ + 0.02], frameMat);
  addBox(scene, [frameT, winY1 - winY0, 0.08], [winX1, (winY0 + winY1) / 2, wallZ + 0.02], frameMat);
  const mullionX = (winX0 + winX1) / 2;
  addBox(scene, [frameT, winY1 - winY0, 0.06], [mullionX, (winY0 + winY1) / 2, wallZ + 0.03], frameMat);

  const glassMat = trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: "#a8bcc8",
      transparent: true,
      opacity: 0.22,
      roughness: 0.12,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.9,
      depthWrite: false,
    }),
  );
  // Left casement: a glazed frame hinged on the jamb and swung outward, so the
  // opening is clear and nothing hangs over the desk.
  const sash = new THREE.Group();
  sash.position.set(winX0 + 0.03, (winY0 + winY1) / 2, wallZ - 0.045);
  const sashW = mullionX - winX0 - 0.05;
  const sashH = winY1 - winY0 - 0.06;
  const stile = 0.042;
  const windowPick = { kind: "shot", shot: "window" } as const;
  for (const [size, position] of [
    [[stile, sashH, 0.03], [stile / 2, 0, 0]],
    [[stile, sashH, 0.03], [sashW - stile / 2, 0, 0]],
    [[sashW - stile * 2, stile, 0.03], [sashW / 2, sashH / 2 - stile / 2, 0]],
    [[sashW - stile * 2, stile, 0.03], [sashW / 2, -sashH / 2 + stile / 2, 0]],
  ] as const) {
    const member = addBox(sash, [...size], [...position], frameMat);
    member.userData.pick = windowPick;
    member.userData.lmScale = 0.5;
  }
  const sashGlass = addBox(sash, [sashW - stile * 2, sashH - stile * 2, 0.006], [sashW / 2, 0, 0], glassMat);
  sashGlass.raycast = () => {};
  sashGlass.castShadow = false;
  sash.rotation.y = 1.42;
  scene.add(sash);
  // The whole opening answers a click, open half included.
  const windowHit = new THREE.Mesh(
    trackGeometry(new THREE.PlaneGeometry(winX1 - winX0, winY1 - winY0)),
    trackMaterial(new THREE.MeshBasicMaterial({ visible: false })),
  );
  windowHit.position.set((winX0 + winX1) / 2, (winY0 + winY1) / 2, wallZ + 0.03);
  windowHit.userData.pick = windowPick;
  windowHit.userData.bake = "skip";
  scene.add(windowHit);
  const glass = addBox(
    scene,
    [winX1 - mullionX - 0.06, sashH, 0.01],
    [(mullionX + winX1) / 2, (winY0 + winY1) / 2, wallZ + 0.05],
    glassMat,
  );
  glass.raycast = () => {};
  glass.castShadow = false;

  // Felix/Garcia craft: condensation beads + sparse rivulets (no white sticks).
  const rainGlass = canvasTexture(256, 512, (ctx) => {
    ctx.clearRect(0, 0, 256, 512);
    for (let i = 0; i < 160; i += 1) {
      const x = (i * 41 + 17) % 256;
      const y = (i * 67 + 31) % 480;
      const r = 0.9 + (i % 6) * 0.45;
      const drip = ctx.createRadialGradient(x, y - r * 0.2, 0, x, y, r * 2.6);
      drip.addColorStop(0, `rgba(255, 255, 255, ${0.55 + (i % 3) * 0.12})`);
      drip.addColorStop(0.35, `rgba(210, 228, 240, ${0.2})`);
      drip.addColorStop(1, "rgba(200, 220, 235, 0)");
      ctx.fillStyle = drip;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.75, r * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
      if (i % 5 === 0) {
        ctx.strokeStyle = `rgba(220, 235, 245, ${0.14 + (i % 4) * 0.04})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x, y + r);
        ctx.quadraticCurveTo(x + ((i % 2) * 2 - 1) * 1.8, y + 28, x + ((i % 2) * 2 - 1) * 0.6, y + 55 + (i % 4) * 10);
        ctx.stroke();
      }
    }
  });
  rainGlass.premultiplyAlpha = true;
  const streaks = new THREE.Mesh(
    trackGeometry(new THREE.PlaneGeometry(winX1 - mullionX - 0.08, sashH * 0.96)),
    trackMaterial(
      new THREE.MeshBasicMaterial({
        map: rainGlass,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  streaks.position.set((mullionX + winX1) / 2, (winY0 + winY1) / 2, wallZ + 0.082);
  streaks.raycast = () => {};
  // Rain on the closed pane fought the sun on the pasture.
  streaks.visible = false;
  scene.add(streaks);

  // Soft curtains — frames the glass the way Felix’s do, without clogging the view.
  const cloth = canvasTexture(256, 512, (ctx) => {
    for (let x = 0; x < 256; x += 1) {
      const fold = 0.72 + Math.sin(x * 0.09) * 0.14 + Math.sin(x * 0.31) * 0.06;
      ctx.fillStyle = `rgb(${Math.floor(168 * fold)}, ${Math.floor(132 * fold)}, ${Math.floor(98 * fold)})`;
      ctx.fillRect(x, 0, 1, 512);
    }
  });
  const curtainMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      map: cloth,
      roughness: 0.92,
      metalness: 0,
      side: THREE.DoubleSide,
    }),
  );
  const leftCurtain = new THREE.Mesh(trackGeometry(new THREE.PlaneGeometry(0.28, sashH + 0.12)), curtainMat);
  leftCurtain.position.set(winX0 - 0.02, (winY0 + winY1) / 2, wallZ + 0.1);
  leftCurtain.rotation.y = 0.22;
  leftCurtain.castShadow = true;
  leftCurtain.receiveShadow = true;
  scene.add(leftCurtain);
  const rightCurtain = new THREE.Mesh(trackGeometry(new THREE.PlaneGeometry(0.22, sashH + 0.12)), curtainMat);
  rightCurtain.position.set(winX1 + 0.08, (winY0 + winY1) / 2, wallZ + 0.1);
  rightCurtain.rotation.y = -0.18;
  rightCurtain.castShadow = true;
  rightCurtain.receiveShadow = true;
  scene.add(rightCurtain);

  // The ground runs on under the house and past it, so from outside the room
  // stands in the field instead of hanging beyond the last furrow.
  const terrainDepth = 64;
  const terrainWidth = 68;
  const terrainGeo = trackGeometry(new THREE.PlaneGeometry(terrainWidth, terrainDepth, 136, 128));
  terrainGeo.rotateX(-Math.PI / 2);
  const terrainPos = terrainGeo.attributes.position;
  const terrainZ = -8;
  const ROW_COS = Math.cos(0.24);
  const ROW_SIN = Math.sin(0.24);
  // One grass tile every 4 m, so flowers stay flower-sized instead of stretching into crop rows.
  const terrainUv = terrainGeo.attributes.uv;
  for (let i = 0; i < terrainUv.count; i += 1) {
    terrainUv.setXY(i, terrainPos.getX(i) / 4, terrainPos.getZ(i) / 4);
  }
  const groundY = (localX: number, localZ: number) => {
    const worldX = localX - 1.6;
    const worldZ = localZ + terrainZ;
    // Level under the house. The rolls start beyond the yard, out the window and to either side.
    const away = Math.hypot(worldX - (ROOM_L + ROOM_R) / 2, worldZ - (WALL_Z + ROOM_FRONT) / 2);
    const open = THREE.MathUtils.smoothstep(away, 4.5, 11);
    // The arrival flies this strip, a metre and a half up. A ridge here would put the lens in the grass.
    const onApproach =
      THREE.MathUtils.smoothstep(worldZ, -12, -3) *
      (1 - THREE.MathUtils.smoothstep(worldZ, -3, -1)) *
      (1 - THREE.MathUtils.smoothstep(Math.abs(worldX + 1.3), 1.2, 4));
    const clear = 1 - onApproach * 0.9;
    const roll =
      Math.sin(worldX * 0.09 + 0.4) * 0.28 +
      Math.sin(worldZ * 0.035 + worldX * 0.02) * 0.36 +
      (fbm(worldX * 0.05 + 2.2, worldZ * 0.05 + 1.4) - 0.48) * 0.4;
    // A low swell in the middle distance, then a ridge on the horizon. Near the house it stays a meadow.
    const midBand = (worldZ + 20) / 8;
    const mid = Math.exp(-midBand * midBand) * (1.15 + Math.sin(worldX * 0.11 + 0.4) * 0.35);
    const far = 1 - THREE.MathUtils.smoothstep(worldZ, -38, -20);
    const ridge = (0.75 + 0.25 * Math.sin(worldX * 0.05 + 0.6)) * 7 * far;
    return Math.max(0, (roll + mid + ridge) * open * clear);
  };
  for (let i = 0; i < terrainPos.count; i += 1) {
    terrainPos.setY(i, groundY(terrainPos.getX(i), terrainPos.getZ(i)));
  }
  terrainGeo.computeVertexNormals();
  // Sun from the right of the view out the window, low enough to lay soft bands across the slopes.
  const sunDir = new THREE.Vector3(0.42, 0.7, -0.58).normalize();
  const hillColor = new Float32Array(terrainPos.count * 3);
  const hillNormal = terrainGeo.attributes.normal;
  const lit = new THREE.Color();
  for (let i = 0; i < terrainPos.count; i += 1) {
    const sun = Math.max(0, hillNormal.getX(i) * sunDir.x + hillNormal.getY(i) * sunDir.y + hillNormal.getZ(i) * sunDir.z);
    const shade = Math.min(1, 0.7 + 0.3 * sun);
    lit.setRGB(shade, shade * 0.98, shade * 0.86);
    hillColor[i * 3] = lit.r;
    hillColor[i * 3 + 1] = lit.g;
    hillColor[i * 3 + 2] = lit.b;
  }
  terrainGeo.setAttribute("color", new THREE.BufferAttribute(hillColor, 3));
  // A meadow tile: yellow-green grass, soft patches, a few white flowers. No crop rows.
  const fieldMap = canvasTexture(1024, 1024, (ctx) => {
    const grain = (i: number) => {
      const v = Math.sin(i * 91.7 + 13.1) * 43758.5453;
      return v - Math.floor(v);
    };
    const meadow = ctx.createLinearGradient(0, 0, 1024, 1024);
    meadow.addColorStop(0, "#8ec85a");
    meadow.addColorStop(0.5, "#74b44a");
    meadow.addColorStop(1, "#98c85a");
    ctx.fillStyle = meadow;
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 28; i += 1) {
      const r = 40 + grain(i + 20) * 90;
      const x = r + grain(i + 40) * (1024 - r * 2);
      const y = r + grain(i + 60) * (1024 - r * 2);
      const patch = ctx.createRadialGradient(x, y, 0, x, y, r);
      patch.addColorStop(0, grain(i) > 0.5 ? "rgba(196, 214, 96, 0.45)" : "rgba(70, 130, 48, 0.35)");
      patch.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = patch;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 14000; i += 1) {
      const light = grain(i + 7);
      const g = light > 0.62 ? 168 + light * 50 : light > 0.3 ? 130 + light * 40 : 90 + light * 30;
      ctx.fillStyle = `rgba(${Math.floor(g * 0.85)}, ${Math.floor(g)}, ${Math.floor(40 + light * 20)}, ${0.18 + light * 0.35})`;
      ctx.fillRect(grain(i) * 1024, grain(i + 0.5) * 1024, 1 + grain(i + 9) * 2, 4 + grain(i + 11) * 9);
    }
    // Small white flowers, kept off the tile edge so a blossom is not cut where the texture repeats.
    for (let i = 0; i < 700; i += 1) {
      const x = 6 + grain(i + 800) * 1012;
      const y = 6 + grain(i + 900) * 1012;
      ctx.fillStyle = grain(i + 3) > 0.5 ? "rgba(255, 252, 236, 0.9)" : "rgba(255, 244, 190, 0.75)";
      ctx.beginPath();
      ctx.arc(x, y, 1.1 + grain(i + 5) * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  fieldMap.wrapS = THREE.RepeatWrapping;
  fieldMap.wrapT = THREE.RepeatWrapping;
  // The paint carries the daylight. A sky tint here pushed the grass back toward grey.
  const fieldMat = trackMaterial(new THREE.MeshBasicMaterial({ map: fieldMap, vertexColors: true }));
  fieldMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        float soilHash(vec2 p) {
          vec3 q = fract(vec3(p.xyx) * 0.1031);
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y) * q.z);
        }
        float soilNoise(vec2 x) {
          vec2 i = floor(x);
          vec2 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(soilHash(i), soilHash(i + vec2(1.0, 0.0)), f.x), mix(soilHash(i + vec2(0.0, 1.0)), soilHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec2 ground = vMapUv * 4.0; // one tile is 4 m
        float dist = 1.0 / max(gl_FragCoord.w, 1e-4);
        float close = 1.0 - smoothstep(5.0, 18.0, dist);
        float blade = soilNoise(ground * vec2(22.0, 48.0));
        float tuft = soilNoise(ground * vec2(3.2, 3.2));
        vec3 grass = diffuseColor.rgb * (0.86 + 0.28 * blade) * (0.9 + 0.16 * tuft);
        vec2 cell = floor(ground * 4.0);
        vec2 petal = fract(ground * 4.0) - 0.5;
        float flower = step(0.9, soilNoise(cell + 3.0)) * (1.0 - smoothstep(0.03, 0.07, length(petal)));
        grass = mix(grass, vec3(0.96, 0.95, 0.86), flower * close);
        diffuseColor.rgb = mix(diffuseColor.rgb, grass, close);
        // Far hills lose their yellow and go blue-green, the way the ridges do.
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.64, 0.60), smoothstep(12.0, 40.0, dist) * 0.55);`,
      );
  };
  const terrain = new THREE.Mesh(terrainGeo, fieldMat);
  terrain.position.set(-1.6, -0.08, terrainZ);
  terrain.userData.landscape = "flight";
  terrain.receiveShadow = true;
  terrain.castShadow = false;
  terrain.visible = false;
  scene.add(terrain);

  // Trees and hedges standing on the field. Like the ground, they are lit by the whole overcast
  // sky and nothing else, so their shading is worked out here once (bright on top, dark underneath
  // and in the hollows) and they take no lights.
  const sow = (i: number) => {
    const v = Math.sin(i * 127.1 + 11.3) * 43758.5453;
    return v - Math.floor(v);
  };
  const leafTone = new THREE.Color();
  const crownGeometry = (seed: number) => {
    const geometry = trackGeometry(new THREE.IcosahedronGeometry(1, 2));
    const position = geometry.attributes.position;
    const colors = new Float32Array(position.count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < position.count; i += 1) {
      v.fromBufferAttribute(position, i);
      const up = v.y;
      // Lumpy, not a ball: a few big lobes and many small ones.
      const lobe = fbm(v.x * 1.7 + seed, v.y * 1.7 + v.z * 1.3 + seed * 2);
      const leafy = fbm(v.x * 6 + seed * 3, v.z * 6 + v.y * 5);
      const reach = 0.62 + lobe * 0.6 + leafy * 0.3;
      position.setXYZ(i, v.x * reach, v.y * reach * 0.84, v.z * reach);
      const sky = 0.26 + 0.74 * Math.pow(up * 0.5 + 0.5, 1.5);
      const hollow = 0.7 + 0.3 * Math.min(1, lobe * 1.5);
      // Sunlit yellow-green on top, deeper green in the hollows. The crowns read as painted masses.
      leafTone
        .setRGB((118 + leafy * 80) / 255, (154 + leafy * 60) / 255, (52 + leafy * 16) / 255, THREE.SRGBColorSpace)
        .multiplyScalar(0.58 + 0.5 * sky * hollow);
      colors[i * 3] = leafTone.r;
      colors[i * 3 + 1] = leafTone.g;
      colors[i * 3 + 2] = leafTone.b;
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geometry;
  };
  const leafMat = trackMaterial(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  // Foliage is not a solid: cut leaf-sized gaps through every mass. A gap shows the shaded
  // far side of the mass; the sky only shows where both sides are open.
  leafMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLeafPos;\nvarying float vLeafRim;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vLeafPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        // How edge-on this part of the mass is to the eye: its rim is where leaves thin out.
        vec3 leafFacing = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal);
        vec4 leafSeen = modelViewMatrix * instanceMatrix * vec4(transformed, 1.0);
        vLeafRim = 1.0 - abs(dot(leafFacing, normalize(leafSeen.xyz)));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vLeafPos;
        varying float vLeafRim;
        float leafHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float leafNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(leafHash(i), leafHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(leafHash(i + vec3(0.0, 1.0, 0.0)), leafHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
            mix(mix(leafHash(i + vec3(0.0, 0.0, 1.0)), leafHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(leafHash(i + vec3(0.0, 1.0, 1.0)), leafHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
            f.z);
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float leaf = leafNoise(vLeafPos * 6.0) * 0.5 + leafNoise(vLeafPos * 15.0) * 0.5;
        if (leaf < 0.2 + 0.16 * smoothstep(0.55, 1.0, vLeafRim)) discard;
        diffuseColor.rgb *= (0.7 + 0.6 * leaf) * (gl_FrontFacing ? 1.0 : 0.55);`,
      );
  };
  const barkMat = trackMaterial(new THREE.MeshBasicMaterial());
  const BARK = new THREE.Color().setRGB(168 / 255, 124 / 255, 72 / 255, THREE.SRGBColorSpace);
  type Clump = { at: THREE.Vector3; size: THREE.Vector3; turn: number; tint: number; aim?: THREE.Vector3 };
  const clumps: Clump[][] = [[], [], []];
  const trunks: Clump[] = [];
  const UPRIGHT = new THREE.Vector3(0, 1, 0);
  const fieldY = (x: number, z: number) => groundY(x + 1.6, z - terrainZ) - 0.08;
  const limb = (from: THREE.Vector3, to: THREE.Vector3, thick: number) => {
    trunks.push({
      at: from.clone().lerp(to, 0.5),
      size: new THREE.Vector3(thick, from.distanceTo(to), thick),
      turn: 0,
      tint: 1,
      aim: to.clone().sub(from).normalize(),
    });
  };
  const plantTree = (x: number, z: number, height: number, id: number) => {
    let n = id * 97;
    const rnd = () => sow((n += 1));
    const base = fieldY(x, z);
    const foot = new THREE.Vector3(x, base - 0.15, z);
    const fork = new THREE.Vector3(x + (rnd() - 0.5) * 0.1 * height, base + height * (0.3 + rnd() * 0.14), z + (rnd() - 0.5) * 0.1 * height);
    const top = base + height;
    limb(foot, fork, height * 0.03);
    // The trunk forks into a few boughs; each carries its own cluster of leaf masses,
    // so the outline is several uneven lobes with gaps between, not one ball.
    const boughs = 3 + Math.floor(rnd() * 3);
    const spin = rnd() * Math.PI * 2;
    for (let j = 0; j < boughs; j += 1) {
      const around = spin + ((j + rnd() * 0.7) / boughs) * Math.PI * 2;
      const rise = j === 0 ? 1.25 + rnd() * 0.2 : 0.45 + rnd() * 0.65;
      const length = height * (0.3 + rnd() * 0.16);
      const tip = new THREE.Vector3(
        fork.x + Math.cos(around) * Math.cos(rise) * length,
        fork.y + Math.sin(rise) * length,
        fork.z + Math.sin(around) * Math.cos(rise) * length,
      );
      limb(fork, tip, height * 0.013);
      const wide = height * (0.15 + rnd() * 0.07);
      const deep = height * (0.08 + rnd() * 0.04);
      const masses = 9 + Math.floor(rnd() * 6);
      for (let k = 0; k < masses; k += 1) {
        const turn = rnd() * Math.PI * 2;
        const lift = rnd() * 2 - 1;
        const ring = Math.sqrt(1 - lift * lift);
        const out = Math.sqrt(rnd());
        const size = height * (0.045 + rnd() * 0.07);
        const at = new THREE.Vector3(
          tip.x + Math.cos(turn) * ring * out * wide,
          tip.y + lift * out * deep + deep * 0.35,
          tip.z + Math.sin(turn) * ring * out * wide,
        );
        // Masses low in the crown see less of the sky.
        const lit = THREE.MathUtils.clamp((at.y - fork.y) / (top - fork.y), 0, 1);
        clumps[(id + j + k) % 3].push({
          at,
          size: new THREE.Vector3(size, size * (0.6 + rnd() * 0.3), size),
          turn: rnd() * Math.PI * 2,
          tint: (0.45 + 0.55 * lit) * (0.85 + rnd() * 0.3),
        });
      }
    }
  };
  const plantHedge = (x0: number, z0: number, length: number, id: number) => {
    // Along the crop rows, which run at an angle to the house.
    let n = id * 211 + 5000;
    const rnd = () => sow((n += 1));
    for (let d = 0, k = 0; d < length; d += 0.16 + rnd() * 0.2, k += 1) {
      const x = x0 + ROW_COS * d + (rnd() - 0.5) * 0.6;
      const z = z0 - ROW_SIN * d + (rnd() - 0.5) * 0.6;
      const ground = fieldY(x, z);
      // An untrimmed hedge rises and falls slowly along its length.
      const tall = 0.3 + fbm(d * 0.22 + id * 9.1, id * 3.3) * 0.9 + rnd() * 0.2;
      const size = 0.2 + rnd() * 0.26;
      clumps[k % 3].push({
        at: new THREE.Vector3(x, ground + tall, z),
        size: new THREE.Vector3(size * 1.15, size * 0.8, size),
        turn: rnd() * Math.PI * 2,
        tint: (0.55 + 0.35 * Math.min(1, tall / 1.5)) * (0.86 + rnd() * 0.28),
      });
      // The body of the hedge under it, down to the ground, and a dark core so no sky shows through.
      clumps[(k + 1) % 3].push({
        at: new THREE.Vector3(x, ground + tall * 0.45, z),
        size: new THREE.Vector3(size * 1.2, tall * 0.5, size * 1.2),
        turn: rnd() * Math.PI * 2,
        tint: 0.5 + rnd() * 0.12,
      });
      clumps[(k + 2) % 3].push({
        at: new THREE.Vector3(x, ground + tall * 0.55, z),
        size: new THREE.Vector3(size * 0.8, tall * 0.5, size * 0.8),
        turn: rnd() * Math.PI * 2,
        tint: 0.36,
      });
    }
  };
  // A hedgerow with trees in it well behind the house, along the edge of the field (so parallel
  // to the crop rows), and stands far out on either side, where the rain haze carries them.
  // Nothing stands near the line the arrival flies in on (x about -1.5, from -z).
  const edgeZ = (x: number) => 21 - ((x + 27) * ROW_SIN) / ROW_COS;
  for (let i = 0; i < 15; i += 1) {
    const x = -24 + i * 3.3 + (sow(i * 3 + 2) - 0.5) * 2.2;
    plantTree(x, edgeZ(x) + 0.4 + (sow(i * 5 + 4) - 0.5) * 2.6, 4.2 + sow(i * 9 + 6) * 2.6, i);
  }
  const stands: [number, number, number][] = [
    [-17.5, -6, 5.4], [-19.4, -4.4, 4.4], [-16.2, -3.6, 3.8],
    [15.4, -9.6, 5.6], [17.2, -8.1, 4.4],
    [-21.5, -19, 6.0], [-23.6, -17.6, 4.8], [-19.8, -20.8, 4.4],
    [17.5, -23.5, 5.8], [19.4, -22, 4.6],
    [-28, 4, 6.0], [25, 1, 5.4], [-9.5, -34, 5.2], [8, -36, 5.8], [12.5, 9, 5.0], [-13, 10.5, 5.2],
    // On the ridges seen out the window, off the line the arrival flies (x about -1.3, z -6 to -3).
    [-10.5, -16, 5.8], [-13.5, -24, 6.6], [-7.2, -22, 5.2],
    [2.2, -20, 5.4], [5.5, -28, 6.4],
  ];
  stands.forEach(([x, z, height], i) => plantTree(x, z, height, 40 + i));
  plantHedge(-27, edgeZ(-27), 54, 1);
  const rooted = new THREE.Object3D();
  const shadeOf = new THREE.Color();
  const place = (mesh: THREE.InstancedMesh, list: Clump[]) => {
    list.forEach((clump, i) => {
      rooted.position.copy(clump.at);
      if (clump.aim) rooted.quaternion.setFromUnitVectors(UPRIGHT, clump.aim);
      else rooted.rotation.set(0, clump.turn, 0);
      rooted.scale.copy(clump.size);
      rooted.updateMatrix();
      mesh.setMatrixAt(i, rooted.matrix);
      mesh.setColorAt(i, shadeOf.setScalar(clump.tint));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.userData.landscape = "flight";
    mesh.userData.bake = "skip";
    mesh.raycast = () => {};
    mesh.visible = false;
    scene.add(mesh);
  };
  clumps.forEach((list, variant) => place(new THREE.InstancedMesh(crownGeometry(variant * 7.3 + 1.1), leafMat, list.length), list));
  place(new THREE.InstancedMesh(trackGeometry(new THREE.CylinderGeometry(0.55, 1, 1, 7)), barkMat, trunks.length), trunks);
  // Painted highland plate — photographic overcast Rift Valley mood, not toy trees.
  const vistaMap = canvasTexture(2048, 1024, (ctx) => {
    ctx.scale(2, 2);
    const sky = ctx.createLinearGradient(0, 0, 0, 220);
    sky.addColorStop(0, "#6a7888");
    sky.addColorStop(0.45, "#8a96a2");
    sky.addColorStop(1, "#b0b8bc");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 260);
    // Soft cloud deck
    for (let i = 0; i < 18; i += 1) {
      const x = (i * 73) % 1024;
      const y = 40 + (i % 5) * 18;
      const g = ctx.createRadialGradient(x, y, 4, x, y, 90 + (i % 4) * 20);
      g.addColorStop(0, "rgba(230, 235, 238, 0.55)");
      g.addColorStop(1, "rgba(180, 190, 198, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, 110, 28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Deterministic scatter, so the view is the same on every load.
    const scatter = (i: number) => {
      const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const farCrest = (x: number) => 250 + Math.sin(x * 0.01) * 18 + Math.sin(x * 0.03) * 8;
    const nearCrest = (x: number) => 300 + Math.sin(x * 0.018 + 1.2) * 14;
    // Each soft-edged group is painted sharp on a spare layer and softened once as a whole. A filter
    // left on the context blurs the full canvas again for every shape drawn: a few hundred of those
    // stall the page for seconds and take Chrome's GPU process down, blanking every painted texture.
    const layer = document.createElement("canvas");
    layer.width = ctx.canvas.width;
    layer.height = ctx.canvas.height;
    const sharp = layer.getContext("2d");
    if (!sharp) throw new Error("canvas");
    sharp.scale(2, 2);
    const soften = (radius: number) => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.filter = `blur(${radius}px)`;
      ctx.drawImage(layer, 0, 0);
      ctx.restore();
      sharp.clearRect(0, 0, 1024, 512);
    };
    // Far ridge: pale and blue with distance, its foot lost in mist.
    const far = sharp.createLinearGradient(0, 230, 0, 320);
    far.addColorStop(0, "#66725f");
    far.addColorStop(1, "#8f9a94");
    sharp.fillStyle = far;
    sharp.beginPath();
    sharp.moveTo(0, 512);
    for (let x = 0; x <= 1024; x += 16) sharp.lineTo(x, farCrest(x));
    sharp.lineTo(1024, 512);
    sharp.fill();
    soften(3);
    // Woodland patches on the far slope.
    for (let i = 0; i < 150; i += 1) {
      const x = scatter(i) * 1024;
      const depth = scatter(i + 400);
      const y = farCrest(x) + 4 + depth * 34;
      sharp.fillStyle = `rgba(70, 84, 68, ${0.2 + scatter(i + 800) * 0.25})`;
      sharp.beginPath();
      sharp.ellipse(x, y, 5 + scatter(i + 1200) * 14, 1.6 + depth * 2.4, 0, 0, Math.PI * 2);
      sharp.fill();
    }
    soften(2);
    // Near ridge, darker and greener.
    const near = sharp.createLinearGradient(0, 286, 0, 350);
    near.addColorStop(0, "#46533f");
    near.addColorStop(1, "#56643f");
    sharp.fillStyle = near;
    sharp.beginPath();
    sharp.moveTo(0, 512);
    for (let x = 0; x <= 1024; x += 12) sharp.lineTo(x, nearCrest(x));
    sharp.lineTo(1024, 512);
    sharp.fill();
    soften(1.5);
    // Tree line along its crest, with gaps.
    for (let i = 0; i < 330; i += 1) {
      // Stands of a few trees with clearings between them.
      if (Math.sin(i * 0.21) + Math.sin(i * 0.057 + 2) < -0.5 || scatter(i + 2000) < 0.15) continue;
      const x = i * 3.1 + scatter(i + 2400) * 3;
      const tall = 2.5 + scatter(i + 2800) * 4.5;
      const shade = 42 + Math.floor(scatter(i + 3200) * 14);
      sharp.fillStyle = `rgb(${shade}, ${shade + 13}, ${shade - 2})`;
      // A crown is a few overlapping lobes, not one egg.
      for (let lobe = 0; lobe < 3; lobe += 1) {
        const r = tall * (0.55 + scatter(i * 3 + lobe + 3600) * 0.35);
        sharp.beginPath();
        sharp.arc(
          x + (scatter(i * 3 + lobe + 4000) - 0.5) * tall * 1.1,
          nearCrest(x) - tall * (0.35 + lobe * 0.3),
          r,
          0,
          Math.PI * 2,
        );
        sharp.fill();
      }
    }
    soften(2);
    // Near fields — soft bands, not cartoon furrows
    const field = ctx.createLinearGradient(0, 340, 0, 512);
    field.addColorStop(0, "#56643f");
    field.addColorStop(0.4, "#6a5840");
    field.addColorStop(1, "#4a3a2a");
    ctx.fillStyle = field;
    ctx.fillRect(0, 340, 1024, 172);
    for (let band = 0; band < 8; band += 1) {
      ctx.fillStyle = `rgba(40, 48, 30, ${0.04 + (band % 3) * 0.02})`;
      ctx.fillRect(0, 350 + band * 18, 1024, 10);
    }
    // Hedges and single trees, growing as the ground comes closer.
    for (let i = 0; i < 70; i += 1) {
      const depth = scatter(i + 5000);
      const y = 320 + depth * depth * 150;
      const size = 1.6 + depth * 6;
      const x = scatter(i + 5400) * 1024;
      sharp.fillStyle = `rgba(${44 + Math.floor(depth * 8)}, ${58 + Math.floor(depth * 6)}, 40, ${0.55 + depth * 0.3})`;
      if (i % 2 === 0) {
        // Hedge: a low run of bushes along a field edge.
        const run = size * (2.2 + scatter(i + 5800) * 2.4);
        for (let bush = 0; bush < 9; bush += 1) {
          sharp.beginPath();
          sharp.arc(x + (bush / 8 - 0.5) * run * 2, y - scatter(i * 9 + bush + 6200) * size * 0.4, size * 0.6, 0, Math.PI * 2);
          sharp.fill();
        }
      } else {
        // Lone tree: broad crown over the shade it throws on the grass.
        sharp.beginPath();
        sharp.ellipse(x, y, size * 1.5, size * 0.3, 0, 0, Math.PI * 2);
        sharp.fill();
        for (let lobe = 0; lobe < 3; lobe += 1) {
          sharp.beginPath();
          sharp.arc(x + (lobe - 1) * size * 0.55, y - size * (0.9 + (lobe % 2) * 0.35), size * 0.8, 0, Math.PI * 2);
          sharp.fill();
        }
      }
    }
    soften(1.5);
    // Mist pooled in the valley between the two ridges.
    const valley = ctx.createLinearGradient(0, 262, 0, 306);
    valley.addColorStop(0, "rgba(176, 186, 190, 0)");
    valley.addColorStop(0.75, "rgba(176, 186, 190, 0.34)");
    valley.addColorStop(1, "rgba(176, 186, 190, 0)");
    ctx.fillStyle = valley;
    ctx.fillRect(0, 262, 1024, 44);
    // Rain haze sheet
    ctx.fillStyle = "rgba(180, 190, 200, 0.12)";
    ctx.fillRect(0, 0, 1024, 512);
  });
  // Close plate fills the sash — terrain stays for flight approach only (farther / dimmer).
  const vista = new THREE.Mesh(
    trackGeometry(new THREE.PlaneGeometry(6.5, 4.2)),
    trackMaterial(
      new THREE.MeshBasicMaterial({
        map: vistaMap,
        depthWrite: true,
        fog: false,
      }),
    ),
  );
  vista.position.set((winX0 + winX1) / 2 - 0.15, (winY0 + winY1) / 2 + 0.05, wallZ - 1.35);
  // The flight and the window share one landscape. This plate was a second, painted one, so it stays out.
  vista.userData.landscape = "plate";
  vista.visible = false;
  vista.raycast = () => {};
  scene.add(vista);
  const mist = new THREE.Mesh(
    trackGeometry(new THREE.PlaneGeometry(5.2, 3.4)),
    trackMaterial(
      new THREE.MeshBasicMaterial({
        color: "#9aa8b0",
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    ),
  );
  mist.position.set((winX0 + winX1) / 2 - 0.15, (winY0 + winY1) / 2, wallZ - 0.55);
  mist.userData.landscape = "plate";
  mist.visible = false;
  mist.raycast = () => {};
  scene.add(mist);
  const skyMurk = { value: 0 };
  const skyDome = new THREE.Mesh(
    trackGeometry(new THREE.SphereGeometry(34, 64, 32)),
    trackMaterial(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { murk: skyMurk },
        vertexShader: "varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `
          uniform float murk;
          varying vec3 vPos;
          void main(){
            vec3 d = normalize(vPos);
            float h = d.y;
            // Late day over the highlands: mint overhead, warm yellow on the horizon, the sun off to the right.
            vec3 zenith = vec3(0.62, 0.84, 0.78);
            vec3 high = vec3(0.78, 0.90, 0.72);
            vec3 horizon = vec3(1.0, 0.90, 0.62);
            vec3 ground = vec3(0.42, 0.58, 0.30);
            vec3 col = mix(ground, horizon, smoothstep(-0.18, 0.02, h));
            col = mix(col, high, smoothstep(0.02, 0.28, h));
            col = mix(col, zenith, smoothstep(0.28, 0.85, h));
            float sun = pow(max(dot(d, normalize(vec3(0.48, 0.22, -0.85))), 0.0), 6.0);
            col += vec3(1.0, 0.84, 0.48) * sun * 0.28;
            // Under the cloud the sky closes down to the colour of the mist, not a blue gap.
            col = mix(col, vec3(0.62, 0.66, 0.60), murk);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    ),
  );
  skyDome.position.set(-1.5, 1.2, -8);
  skyDome.raycast = () => {};
  skyDome.userData.landscape = true;
  scene.add(skyDome);

  // The pasture is in sun. These streaks used to cross that view; they stay in the scene, unshown.
  const rainPositions = new Float32Array(48 * 6);
  for (let i = 0; i < 48; i += 1) {
    const x = winX0 + Math.random() * (winX1 - winX0);
    const y = winY0 + Math.random() * (winY1 - winY0);
    const z = wallZ - 0.4 - Math.random() * 1.4;
    rainPositions[i * 6] = x;
    rainPositions[i * 6 + 1] = y;
    rainPositions[i * 6 + 2] = z;
    rainPositions[i * 6 + 3] = x + 0.008;
    rainPositions[i * 6 + 4] = y - 0.22;
    rainPositions[i * 6 + 5] = z;
  }
  const rainGeo = trackGeometry(new THREE.BufferGeometry());
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
  const rain = new THREE.LineSegments(
    rainGeo,
    trackMaterial(new THREE.LineBasicMaterial({ color: "#c5d6e0", transparent: true, opacity: 0.1 })),
  );
  rain.raycast = () => {};
  rain.visible = false;
  scene.add(rain);

  const deskTop = addRound(scene, [1.16, 0.042, 0.52], [DESK_X, DESK_TOP, DESK_Z], deskWood, 0.008, { kind: "shot", shot: "work" });
  deskTop.userData.lmFaces = [1, 1, 1.6, 0.5, 1, 1];
  // The carcass is the same timber as the top. In near-black wood its front, which fills the foot of
  // every desk view, reflected nothing and read as a black bar across the picture.
  addRound(scene, [1.08, 0.72, 0.46], [DESK_X, 0.36, DESK_Z], deskWood, 0.01);

  const computerPick = { kind: "shot", shot: "computer" } as const;
  // Late-80s beige CRT plastic — clearcoat + fine dirt map (worn ABS).
  const puttyMap = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#d6ccbc";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i += 1) {
      const x = (i * 47) % 256;
      const y = (i * 91) % 256;
      const a = 0.02 + (i % 5) * 0.008;
      ctx.fillStyle = `rgba(90, 70, 50, ${a})`;
      ctx.fillRect(x, y, 1 + (i % 2), 1);
    }
    const edge = ctx.createLinearGradient(0, 0, 0, 256);
    edge.addColorStop(0, "rgba(60, 48, 36, 0.12)");
    edge.addColorStop(0.15, "rgba(60, 48, 36, 0)");
    edge.addColorStop(0.85, "rgba(60, 48, 36, 0)");
    edge.addColorStop(1, "rgba(40, 30, 22, 0.18)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, 256, 256);
  });
  const putty = trackMaterial(
    new THREE.MeshPhysicalMaterial({
      map: puttyMap,
      color: "#e8e0d4",
      roughness: 0.46,
      metalness: 0.04,
      clearcoat: 0.32,
      clearcoatRoughness: 0.58,
      envMapIntensity: 0.5,
    }),
  );
  const bezelDark = standard({ color: "#1a1c18", roughness: 0.38, metalness: 0.1 });
  const monitor = new THREE.Group();
  monitor.position.copy(SCREEN);
  // The case stands on the desk: its underside is the desk surface (local y -0.13), a hair clear.
  const caseFloor = DESK_SURFACE - SCREEN.y + 0.001;
  const caseTop = 0.15;
  addRound(monitor, [0.4, caseTop - caseFloor, 0.38], [0, (caseTop + caseFloor) / 2, -0.2], putty, 0.016, computerPick);
  // Moulded front: a raised putty surround, with the dark bezel and the tube set back inside it.
  const chinTop = -0.094;
  const chinY = (chinTop + caseFloor) / 2;
  addBox(monitor, [0.4, 0.016, 0.022], [0, 0.142, -0.001], putty, computerPick);
  addBox(monitor, [0.4, chinTop - caseFloor, 0.022], [0, chinY, -0.001], putty, computerPick);
  addBox(monitor, [0.05, 0.228, 0.022], [-0.175, 0.02, -0.001], putty, computerPick);
  addBox(monitor, [0.05, 0.228, 0.022], [0.175, 0.02, -0.001], putty, computerPick);
  addBox(monitor, [0.3, 0.228, 0.004], [0, 0.02, -0.006], bezelDark);
  // Dark inner bezel stepping down to the glass, so the walls of the recess are bezel, not putty.
  addBox(monitor, [0.3, 0.015, 0.016], [0, 0.1265, 0], bezelDark);
  addBox(monitor, [0.3, 0.015, 0.016], [0, -0.0865, 0], bezelDark);
  addBox(monitor, [0.016, 0.198, 0.016], [-0.142, 0.02, 0], bezelDark);
  addBox(monitor, [0.016, 0.198, 0.016], [0.142, 0.02, 0], bezelDark);
  const crtScreen = new THREE.Mesh(trackGeometry(new THREE.PlaneGeometry(0.268, 0.198)), screenMat);
  crtScreen.position.set(0, 0.02, -0.0035);
  crtScreen.userData.pick = computerPick;
  monitor.add(crtScreen);
  addBox(monitor, [0.24, 0.016, 0.004], [0, chinY, 0.0115], bezelDark, computerPick);
  for (let button = 0; button < 4; button += 1) {
    const cap = new THREE.Mesh(
      trackGeometry(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 10)),
      standard({ color: button === 3 ? "#c4553a" : "#2a2c28", roughness: 0.45 }),
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.set(-0.07 + button * 0.028, chinY, 0.0145);
    cap.userData.pick = computerPick;
    monitor.add(cap);
  }
  const led = new THREE.Mesh(
    trackGeometry(new THREE.SphereGeometry(0.004, 8, 8)),
    standard({ color: "#9ee7a8", emissive: "#3dcc6a", emissiveIntensity: 1.4, roughness: 0.3 }),
  );
  led.position.set(0.1, chinY, 0.0145);
  monitor.add(led);
  for (let slot = 0; slot < 6; slot += 1) {
    addBox(monitor, [0.006, 0.012, 0.02], [-0.198, 0.04 - slot * 0.028, -0.2], bezelDark);
  }
  // The back, which the arrival flies past: the tube's housing, its vents, the sockets and a rating plate.
  const caseBack = -0.39;
  addRound(monitor, [0.27, 0.2, 0.05], [0, 0, caseBack - 0.02], putty, 0.012);
  const humpBack = caseBack - 0.045;
  for (let slot = 0; slot < 14; slot += 1) {
    addBox(monitor, [0.008, 0.024, 0.004], [-0.156 + slot * 0.024, 0.126, caseBack - 0.001], bezelDark).userData.lmScale = 0.5;
  }
  for (let slot = 0; slot < 6; slot += 1) {
    addBox(monitor, [0.2, 0.005, 0.004], [0, 0.074 - slot * 0.014, humpBack - 0.001], bezelDark).userData.lmScale = 0.5;
  }
  addBox(monitor, [0.12, 0.034, 0.004], [0.055, -0.066, humpBack - 0.001], bezelDark);
  addBox(monitor, [0.044, 0.016, 0.008], [0.082, -0.066, humpBack - 0.004], standard({ color: "#8d9096", roughness: 0.4, metalness: 0.7 }));
  addBox(monitor, [0.028, 0.022, 0.008], [0.024, -0.066, humpBack - 0.004], standard({ color: "#141414", roughness: 0.6 }));
  addBox(monitor, [0.07, 0.034, 0.0015], [-0.075, -0.066, humpBack - 0.0005], standard({ color: "#b9b6ae", roughness: 0.5, metalness: 0.3 }));
  scene.add(monitor);
  // Mains lead: out of the back, down behind the desk and up into a wall socket.
  const cableMat = standard({ color: "#1c1b19", roughness: 0.6, metalness: 0.02 });
  const socketAt = new THREE.Vector3(SCREEN.x + 0.12, 0.3, WALL_Z + 0.04);
  const leadFrom = new THREE.Vector3(SCREEN.x + 0.024, SCREEN.y - 0.066, SCREEN.z + humpBack - 0.008);
  const lead = new THREE.Mesh(
    trackGeometry(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          leadFrom,
          new THREE.Vector3(leadFrom.x, leadFrom.y - 0.012, leadFrom.z - 0.03),
          new THREE.Vector3(leadFrom.x + 0.012, 0.55, leadFrom.z - 0.045),
          new THREE.Vector3(socketAt.x - 0.05, 0.2, socketAt.z + 0.04),
          new THREE.Vector3(socketAt.x - 0.012, 0.19, socketAt.z + 0.035),
          new THREE.Vector3(socketAt.x, 0.245, socketAt.z + 0.03),
          new THREE.Vector3(socketAt.x, 0.288, socketAt.z + 0.028),
        ]),
        96,
        0.0035,
        8,
        false,
      ),
    ),
    cableMat,
  );
  lead.userData.bake = "occluder";
  lead.castShadow = true;
  lead.raycast = () => {};
  scene.add(lead);
  addBox(scene, [0.034, 0.034, 0.03], [socketAt.x, socketAt.y, socketAt.z + 0.021], cableMat).raycast = () => {};
  addRound(scene, [0.08, 0.08, 0.008], [socketAt.x, socketAt.y, socketAt.z + 0.004], standard({ color: "#e4ddd0", roughness: 0.5 }), 0.003).raycast =
    () => {};
  // The screen glass and the LED are lit live (they glow and reflect); they still block baked light.
  crtScreen.userData.bake = "occluder";
  crtScreen.userData.bakeDark = true;
  crtScreen.castShadow = false;
  led.userData.bake = "skip";
  const boardMat = standard({ color: "#7a7264", roughness: 0.68, metalness: 0.05 });
  const keyCap = standard({ color: "#e8e0d0", roughness: 0.44, metalness: 0.02 });
  const keyAlt = standard({ color: "#b3aa98", roughness: 0.5, metalness: 0.02 });
  const keyWell = standard({ color: "#1a1814", roughness: 0.85, metalness: 0 });
  const keyboard = new THREE.Group();
  // Tilted towards the typist: back edge raised, front edge resting on the desk.
  keyboard.position.set(SCREEN.x, DESK_SURFACE + 0.0098, SCREEN.z + 0.16);
  keyboard.rotation.x = 0.1;
  addRound(keyboard, [0.42, 0.022, 0.16], [0, 0.01, 0], boardMat, 0.006, computerPick);
  // Recessed well so keys read as sitting in the board, not floating white slabs.
  addBox(keyboard, [0.38, 0.006, 0.12], [0, 0.018, -0.01], keyWell, computerPick);
  // A terminal keyboard of the monitor's era: fifteen units across, each row offset from the one
  // above by its wide end keys, pale letter keys with darker keys around them.
  const UNIT = 0.0245;
  const ROW_PITCH = 0.0226;
  const KEY_GAP = 0.0026;
  const wellFloor = 0.021;
  const board: { rise: number; keys: [number, string, string?][] }[] = [
    { rise: 0.0112, keys: [...[..."`1234567890-="].map((c, i) => [1, c, "~!@#$%^&*()_+"[i]] as [number, string, string]), [2, "delete"]] },
    { rise: 0.0102, keys: [[1.5, "tab"], ...[..."QWERTYUIOP"].map((c) => [1, c] as [number, string]), [1, "[", "{"], [1, "]", "}"], [1.5, "\\", "|"]] },
    { rise: 0.0096, keys: [[1.75, "caps lock"], ...[..."ASDFGHJKL"].map((c) => [1, c] as [number, string]), [1, ";", ":"], [1, "'", '"'], [2.25, "return"]] },
    { rise: 0.01, keys: [[2.25, "shift"], ...[..."ZXCVBNM"].map((c) => [1, c] as [number, string]), [1, ",", "<"], [1, ".", ">"], [1, "/", "?"], [2.75, "shift"]] },
    { rise: 0.0108, keys: [[1.5, "ctrl"], [1.25, "alt"], [1.25, ""], [6.25, ""], [1.25, ""], [1.25, "alt"], [1.25, "ctrl"], [1, ""]] },
  ];
  const boardLeft = -(15 * UNIT) / 2;
  const boardBack = -0.01 - (5 * ROW_PITCH) / 2;
  const capShapes = new Map<string, THREE.BufferGeometry>();
  const legendQuads: { x0: number; x1: number; z0: number; z1: number; y: number }[] = [];
  board.forEach((row, rowIndex) => {
    let cursor = boardLeft;
    const z = boardBack + (rowIndex + 0.5) * ROW_PITCH;
    for (const [units, legend] of row.keys) {
      const width = units * UNIT - KEY_GAP;
      const depth = ROW_PITCH - KEY_GAP;
      const shapeKey = `${units}:${row.rise}`;
      if (!capShapes.has(shapeKey)) capShapes.set(shapeKey, keycapGeometry(width, depth, row.rise));
      // Letters, digits and the space bar are pale; everything a hand finds by position is darker.
      const letter = legend.length === 1 || units === 6.25;
      const key = new THREE.Mesh(trackGeometry(capShapes.get(shapeKey)!.clone()), letter ? keyCap : keyAlt);
      const x = cursor + (units * UNIT) / 2;
      key.position.set(x, wellFloor, z);
      key.receiveShadow = true;
      key.userData.pick = computerPick;
      keyboard.add(key);
      // The printed face: the flat top, a hair above it.
      legendQuads.push({ x0: x - width / 2 + 0.0024, x1: x + width / 2 - 0.0024, z0: z - depth / 2 + 0.0031, z1: z + depth / 2 - 0.0019, y: wellFloor + row.rise + 0.00012 });
      cursor += units * UNIT;
    }
  });
  // Every legend is printed on one sheet laid out like the board, and one mesh carries them all.
  const SHEET_W = 2048;
  const SHEET_H = 640;
  const legendSheet = canvasTexture(SHEET_W, SHEET_H, (ctx) => {
    ctx.clearRect(0, 0, SHEET_W, SHEET_H);
    const perUnit = SHEET_W / 15;
    const perRow = SHEET_H / 5;
    ctx.fillStyle = "#2b2823";
    ctx.textBaseline = "alphabetic";
    board.forEach((row, rowIndex) => {
      let cursor = 0;
      for (const [units, legend, shifted] of row.keys) {
        const left = cursor * perUnit + perUnit * 0.2;
        const top = rowIndex * perRow;
        if (legend.length === 1) {
          ctx.textAlign = "left";
          if (shifted) {
            ctx.font = `500 ${Math.round(perRow * 0.27)}px Helvetica, Arial, sans-serif`;
            ctx.fillText(shifted, left, top + perRow * 0.42);
            ctx.fillText(legend, left, top + perRow * 0.76);
          } else {
            ctx.font = `500 ${Math.round(perRow * 0.36)}px Helvetica, Arial, sans-serif`;
            ctx.fillText(legend, left, top + perRow * 0.56);
          }
        } else if (legend) {
          ctx.textAlign = "left";
          ctx.font = `500 ${Math.round(perRow * 0.2)}px Helvetica, Arial, sans-serif`;
          ctx.fillText(legend, left, top + perRow * 0.74);
        }
        cursor += units;
      }
    });
  });
  const legendPoints: number[] = [];
  const legendUv: number[] = [];
  const sheetLeft = boardLeft;
  const sheetBack = boardBack;
  for (const q of legendQuads) {
    const corners: [number, number][] = [
      [q.x0, q.z1],
      [q.x1, q.z1],
      [q.x1, q.z0],
      [q.x0, q.z1],
      [q.x1, q.z0],
      [q.x0, q.z0],
    ];
    for (const [x, z] of corners) {
      legendPoints.push(x, q.y, z);
      legendUv.push((x - sheetLeft) / (15 * UNIT), 1 - (z - sheetBack) / (5 * ROW_PITCH));
    }
  }
  const legendGeometry = trackGeometry(new THREE.BufferGeometry());
  legendGeometry.setAttribute("position", new THREE.Float32BufferAttribute(legendPoints, 3));
  legendGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(legendUv, 2));
  // Ink takes no light worth modelling: a dark, unlit print that never fights the cap beneath it.
  const legends = new THREE.Mesh(
    legendGeometry,
    trackMaterial(new THREE.MeshBasicMaterial({ map: legendSheet, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
  );
  legends.userData.bake = "skip";
  legends.raycast = () => {};
  keyboard.add(legends);
  scene.add(keyboard);

  // Lived-in desk cluster (proximity): mug, pen, loose sheets near the journals.
  const ceramic = standard({ color: "#f2ebe0", roughness: 0.42, metalness: 0.04 });
  const mug = new THREE.Group();
  mug.position.set(DESK_X + 0.02, DESK_SURFACE + 0.035, DESK_Z + 0.18);
  // A real hollow mug: outer wall, rim, inner wall, and coffee a little below the lip.
  const mugPart = (geometry: THREE.BufferGeometry, material: THREE.Material, y = 0) => {
    const mesh = new THREE.Mesh(trackGeometry(geometry), material);
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.userData.lmScale = 2;
    mug.add(mesh);
    return mesh;
  };
  mugPart(new THREE.CylinderGeometry(0.029, 0.027, 0.07, 40, 1, true), ceramic);
  mugPart(new THREE.CircleGeometry(0.027, 40).rotateX(Math.PI / 2), ceramic, -0.035);
  mugPart(new THREE.RingGeometry(0.0262, 0.029, 40).rotateX(-Math.PI / 2), ceramic, 0.035);
  mugPart(inward(new THREE.CylinderGeometry(0.0262, 0.0245, 0.062, 40, 1, true)), ceramic, 0.004);
  mugPart(new THREE.CircleGeometry(0.0258, 40).rotateX(-Math.PI / 2), standard({ color: "#2a1a10", roughness: 0.3 }), 0.02);
  const handle = new THREE.Mesh(trackGeometry(new THREE.TorusGeometry(0.019, 0.0045, 12, 28, Math.PI)), ceramic);
  handle.rotation.z = -Math.PI / 2; // a D standing out from the side of the mug
  handle.position.set(0.027, 0, 0);
  handle.castShadow = true;
  // A ring folds back on itself, which the box-projected lightmap charts cannot unwrap: light it live.
  handle.userData.bake = "occluder";
  mug.add(handle);
  scene.add(mug);
  const paperMap = canvasTexture(256, 320, (ctx) => {
    ctx.fillStyle = "#f4efe6";
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = "rgba(120, 140, 170, 0.28)";
    ctx.lineWidth = 1;
    for (let y = 28; y < 300; y += 14) {
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(236, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(200, 90, 90, 0.35)";
    ctx.beginPath();
    ctx.moveTo(40, 18);
    ctx.lineTo(40, 308);
    ctx.stroke();
  });
  const paperSheet = standard({ map: paperMap, roughness: 0.92 });
  paperSheet.polygonOffset = true;
  paperSheet.polygonOffsetFactor = -1;
  paperSheet.polygonOffsetUnits = -1;
  const loose = addBox(scene, [0.12, 0.002, 0.16], [DESK_X - 0.02, DESK_SURFACE + 0.002, DESK_Z + 0.2], paperSheet);
  loose.rotation.y = 0.18;
  const loose2 = addBox(scene, [0.11, 0.002, 0.14], [DESK_X + 0.01, DESK_SURFACE + 0.0035, DESK_Z + 0.22], paperSheet);
  loose2.rotation.y = -0.28;
  const pen = addRound(scene, [0.008, 0.008, 0.12], [DESK_X + 0.08, DESK_SURFACE + 0.004, DESK_Z + 0.16], brass, 0.003);
  pen.rotation.y = 0.55;

  const shadeCloth = canvasTexture(512, 64, (ctx) => {
    // Fine pleats all the way round (a whole number of them, so the seam is invisible).
    for (let x = 0; x < 512; x += 1) {
      const fold = 0.86 + Math.sin((x / 512) * Math.PI * 2 * 44) * 0.1;
      ctx.fillStyle = `rgb(${Math.floor(226 * fold)}, ${Math.floor(196 * fold)}, ${Math.floor(150 * fold)})`;
      ctx.fillRect(x, 0, 1, 64);
    }
  });
  // Glow of the lamp's parts for a one-candela bulb; scaled with the lamp at runtime.
  const SHADE_GLOW = 5;
  const LINING_GLOW = 36;
  const BULB_GLOW = 90;
  // Table lamp: weighted brass foot, slim stem, card shade open at the top and bottom so it
  // throws a pool on the desk and a softer one on the ceiling.
  const lamp = new THREE.Group();
  lamp.position.set(lampX, DESK_SURFACE, lampZ);
  const turned = (top: number, bottom: number, height: number, y: number, material: THREE.Material, sides = 40) => {
    const mesh = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(top, bottom, height, sides)), material);
    mesh.position.y = y;
    mesh.castShadow = true;
    lamp.add(mesh);
    return mesh;
  };
  turned(0.058, 0.064, 0.012, 0.006, brass);
  turned(0.026, 0.05, 0.016, 0.02, brass);
  turned(0.0065, 0.0065, 0.3, 0.178, brass, 20);
  turned(0.012, 0.012, 0.034, 0.336, brass, 20);
  const shadeY = bulbY - DESK_SURFACE + 0.004;
  const shadeOuter = trackMaterial(
    new THREE.MeshStandardMaterial({
      map: shadeCloth,
      roughness: 0.86,
      metalness: 0,
      emissive: "#ffa860",
      emissiveMap: shadeCloth,
      emissiveIntensity: SHADE_GLOW,
    }),
  );
  const shade = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(0.052, 0.105, 0.115, 56, 1, true)), shadeOuter);
  shade.position.y = shadeY;
  shade.userData.lmScale = 2;
  lamp.add(shade);
  // The lining is a hand's width from the bulb, far brighter than a lightmap can hold: it glows live.
  const shadeInner = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#f3e3c6",
      roughness: 0.9,
      emissive: "#ffc88a",
      emissiveIntensity: LINING_GLOW,
      side: THREE.BackSide,
    }),
  );
  // In the bake the lining is near-black and the bulb is drawn larger instead: a tiny, very bright
  // reflector next to the bulb is exactly what makes a path tracer speckle.
  shadeInner.userData.bakeAlbedo = 0.03;
  const lining = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(0.0495, 0.1025, 0.115, 56, 1, true)), shadeInner);
  lining.position.y = shadeY;
  lining.userData.bake = "occluder";
  lining.userData.bakeDark = true;
  lamp.add(lining);
  const bulbMat = standard({ color: "#fff4dc", emissive: "#ffd9a0", emissiveIntensity: BULB_GLOW, roughness: 0.5 });
  const bulb = new THREE.Mesh(trackGeometry(new THREE.SphereGeometry(0.021, 20, 14)), bulbMat);
  bulb.position.y = bulbY - DESK_SURFACE;
  bulb.userData.bake = "skip";
  lamp.add(bulb);
  scene.add(lamp);

  const journalItems: VolumeMesh[] = [];
  const journalThickness = journals.map(() => 0.036);
  let journalStack: JournalStackState = createJournalStack(journalThickness, DESK_SURFACE + 0.002, 0.004);
  const journalColors = ["#6a3a28", "#1d2c44", "#6e2430", "#24324a", "#5c3a22"];
  const page = pageEdge();
  const pageTop = pageEdge(true);
  journals.forEach((journal, index) => {
    const leather = trackMaterial(surfaces.leather(journalColors[index] ?? "#4a3024"));
    const spine = standard({ map: spineTexture(journal.title, journalColors[index] ?? "#4a3024", false), roughness: 0.55 });
    // A bound book, not a block: two boards and a spine, with the pages set back inside them so the
    // ends and the fore-edge show paper under a shadow line. The outside measures what the block did.
    const thick = journalThickness[index];
    const board = 0.003;
    const square = 0.004;
    const journalPick = { kind: "journal", index } satisfies StudyPick;
    const mesh = new THREE.Mesh(trackGeometry(new THREE.BoxGeometry(0.2 - square * 2, thick - board * 2, 0.15 - square * 2)), page);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.pick = journalPick;
    for (const y of [thick / 2 - board / 2, -thick / 2 + board / 2]) addBox(mesh, [0.2, board, 0.15], [0, y, 0], leather, journalPick);
    addBox(mesh, [0.2, thick - board * 2, square], [0, 0, 0.075 - square / 2], [leather, leather, leather, leather, spine, leather], journalPick);
    // Journals get pulled and restacked, so they are lit live; the stack still shades the desk in the bake.
    mesh.userData.bake = "occluder";
    const homeY = journalStack.records[index]?.homeY ?? DESK_SURFACE + 0.002;
    const home = new THREE.Vector3(DESK_X - 0.22, homeY, DESK_Z + 0.01);
    const spread = makeOpenBook(leather, (thick - 0.01) / 2);
    scene.add(spread);
    mesh.position.copy(home);
    scene.add(mesh);
    // Set down shut with its spine to the left, where the open book's right half will lie.
    const turn = SPREAD_TURN;
    spread.position.copy(SPREAD_AT);
    spread.rotation.set(0, turn, 0);
    const lying = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn - Math.PI / 2, 0));
    journalItems.push({
      mesh,
      home,
      homeQuat: new THREE.Quaternion(),
      read: new THREE.Vector3(0.077, thick / 2 + 0.001, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).add(SPREAD_AT),
      readQuat: lying,
      // Straight out from under whatever lies on it, until it is clear of the stack.
      pullOffset: new THREE.Vector3(0, 0.0015, 0.158),
      thickness: journalThickness[index],
      index,
      phase: "home",
      slide: 0,
      rest: home.clone(),
      restQuat: new THREE.Quaternion(),
      trip: 0,
      opened: 0,
      spread,
    });
  });

  const globeX = DESK_X - 0.42;
  const globeZ = DESK_Z - 0.12;
  const globeY = DESK_SURFACE + 0.21;
  // Pedestal only — no brass meridian / cradle ring (reads as a toy hoop).
  const stand = new THREE.Group();
  // Turned wooden foot and brass post with a cup under the sphere.
  for (const [top, bottom, height, y, material] of [
    [0.058, 0.064, 0.014, 0.007, darkWood],
    [0.03, 0.052, 0.012, 0.02, darkWood],
    [0.008, 0.008, 0.07, 0.061, brass],
    [0.034, 0.012, 0.014, 0.098, brass],
  ] as const) {
    const part = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(top, bottom, height, 36)), material);
    part.position.set(globeX, DESK_SURFACE + y, globeZ);
    part.castShadow = true;
    stand.add(part);
  }
  scene.add(stand);
  const globePivot = new THREE.Group();
  globePivot.position.set(globeX, globeY, globeZ);
  const globeCanvas = document.createElement("canvas");
  globeCanvas.width = 1024;
  globeCanvas.height = 512;
  paintEarth(globeCanvas);
  const earth = trackTexture(new THREE.CanvasTexture(globeCanvas));
  earth.anisotropy = 8;
  earth.colorSpace = THREE.SRGBColorSpace;
  const globeMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      map: earth,
      roughness: 0.48,
      metalness: 0.04,
    }),
  );
  const globe = new THREE.Mesh(trackGeometry(new THREE.SphereGeometry(0.112, 96, 64)), globeMat);
  globe.castShadow = true;
  globe.userData.pick = { kind: "shot", shot: "globe" } satisfies StudyPick;
  globe.userData.bake = "occluder"; // it spins
  const homeDir = latLon(0.6, 35.03, 1).normalize();
  const baseQuat = new THREE.Quaternion().setFromUnitVectors(homeDir, new THREE.Vector3(0, 0, 1));
  globe.quaternion.copy(baseQuat);
  const pinMat = standard({ color: "#e8c878", emissive: "#c48828", emissiveIntensity: 0.35, roughness: 0.55, metalness: 0.35 });
  places.forEach((place) => {
    const pin = new THREE.Group();
    pin.userData.bake = "skip";
    const tip = new THREE.Mesh(trackGeometry(new THREE.SphereGeometry(0.0042, 16, 12)), pinMat);
    tip.userData.pick = { kind: "place", id: place.id } satisfies StudyPick;
    pin.add(tip);
    const stem = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(0.0012, 0.0012, 0.01, 8)), brass);
    stem.position.y = 0.006;
    stem.userData.pick = { kind: "place", id: place.id } satisfies StudyPick;
    pin.add(stem);
    const outward = latLon(place.lat, place.lon, 1).normalize();
    pin.position.copy(outward.clone().multiplyScalar(0.114));
    pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), outward);
    globe.add(pin);
  });
  globePivot.add(globe);
  scene.add(globePivot);
  let globeSpin = 0;

  // ---- The bookcase ----------------------------------------------------------------------------
  // A floor-standing case in the corner of the back wall, between the end of the desk and the side
  // wall, and nearly to the ceiling. It stands wholly clear of the desk and of the monitor's back
  // and leads (`caseClearance` measures that). Below desk height it is a cupboard; above are three
  // open shelves, all of them higher than the monitor so nothing on the desk stands in front of a
  // book. Each shelf's name is on a plate on the rail the books stand on.
  const shelf = new THREE.Group();
  const CASE = { x0: 0.29, x1: 0.84, back: WALL_Z + 0.012, front: -0.84, stile: 0.04, top: 1.84 };
  const caseX = (CASE.x0 + CASE.x1) / 2;
  const caseW = CASE.x1 - CASE.x0;
  const caseD = CASE.front - CASE.back;
  const caseZ = (CASE.front + CASE.back) / 2;
  const innerW = caseW - CASE.stile * 2;
  const WAIST = 1.0;
  const RAIL = 0.04;
  const shelfPick = { kind: "shot", shot: "shelf" } as const;
  const groove = standard({ color: "#2a170d", roughness: 0.9 });
  // Plinth and cupboard.
  addBox(shelf, [caseW + 0.016, 0.07, caseD + 0.012], [caseX, 0.035, caseZ + 0.006], shelfWood, shelfPick);
  addBox(shelf, [caseW, WAIST - 0.07, caseD], [caseX, (WAIST + 0.07) / 2, caseZ], shelfWood, shelfPick);
  for (const side of [-1, 1]) {
    // A framed door on each side: a recessed field with a raised panel in it, and a brass knob.
    const doorX = caseX + side * (caseW / 4 - 0.004);
    addBox(shelf, [caseW / 2 - 0.05, WAIST - 0.2, 0.004], [doorX, (WAIST + 0.07) / 2, CASE.front + 0.001], groove, shelfPick);
    addBox(shelf, [caseW / 2 - 0.09, WAIST - 0.28, 0.008], [doorX, (WAIST + 0.07) / 2, CASE.front + 0.004], shelfWood, shelfPick);
    const knob = new THREE.Mesh(trackGeometry(new THREE.SphereGeometry(0.009, 14, 10)), brass);
    knob.position.set(caseX + side * 0.022, 0.62, CASE.front + 0.012);
    knob.userData.pick = shelfPick;
    shelf.add(knob);
  }
  // Back and sides of the open part, the top, and a stepped cornice under the ceiling.
  addBox(shelf, [caseW, CASE.top - WAIST, 0.014], [caseX, (CASE.top + WAIST) / 2, CASE.back + 0.007], shelfWood, shelfPick);
  for (const side of [-1, 1]) {
    const x = caseX + side * (caseW / 2 - CASE.stile / 2);
    addBox(shelf, [CASE.stile, CASE.top - WAIST, caseD], [x, (CASE.top + WAIST) / 2, caseZ], shelfWood, shelfPick);
    // Pilaster: a foot, a head, and three flutes cut down the face between them.
    addBox(shelf, [CASE.stile + 0.008, 0.05, 0.012], [x, WAIST + RAIL + 0.07, CASE.front + 0.006], shelfWood, shelfPick);
    addBox(shelf, [CASE.stile + 0.008, 0.04, 0.012], [x, CASE.top - 0.02, CASE.front + 0.006], shelfWood, shelfPick);
    for (const flute of [-0.011, 0, 0.011]) {
      addBox(shelf, [0.005, CASE.top - WAIST - RAIL - 0.2, 0.002], [x + flute, (CASE.top + WAIST + RAIL) / 2 + 0.03, CASE.front + 0.0006], groove, shelfPick);
    }
  }
  addBox(shelf, [caseW, 0.024, caseD], [caseX, CASE.top + 0.012, caseZ], shelfWood, shelfPick);
  addBox(shelf, [caseW + 0.016, 0.022, caseD + 0.016], [caseX, CASE.top + 0.035, caseZ + 0.008], shelfWood, shelfPick);
  addBox(shelf, [caseW + 0.03, 0.016, caseD + 0.03], [caseX, CASE.top + 0.054, caseZ + 0.015], shelfWood, shelfPick);
  // A brass rail along the foot of the cornice.
  addBox(shelf, [innerW, 0.004, 0.004], [caseX, CASE.top - 0.004, CASE.front + 0.002], brass, shelfPick);

  const bookHeights: Record<ShelfId, number[]> = {
    projects: [0.19, 0.184, 0.194, 0.188, 0.18],
    research: [0.205, 0.198],
    reading: [0.168, 0.158, 0.174],
  };
  const rows: { id: ShelfId; floor: number; thick: number; titles: string[]; colors: string[] }[] = [
    { id: "projects", floor: 1.355, thick: 0.05, titles: shelves.projects.map((item) => item.title), colors: ["#1e3a32", "#1c2740", "#6a3a28", "#6e2430", "#4a2a24"] },
    { id: "research", floor: 1.62, thick: 0.074, titles: shelves.research.map((item) => item.title), colors: ["#1c2740", "#6e2430"] },
    { id: "reading", floor: 1.09, thick: 0.05, titles: shelves.reading.map((item) => item.title), colors: ["#5c4030", "#3e3428", "#6a4a30"] },
  ];
  const ROW_CLEAR = 0.225;
  const BOOK_DEPTH = 0.15;
  const bookend = standard({ color: "#2a1c12", roughness: 0.5, metalness: 0.35 });
  const shelfBooks: VolumeMesh[] = [];
  const rowSubjects = {} as Record<ShelfId, Subject>;
  rows.forEach((row) => {
    const rowPick = { kind: "row", shelf: row.id } satisfies StudyPick;
    // The board the books stand on, with a deeper rail along its front edge that carries the name.
    addBox(shelf, [innerW, 0.02, caseD - 0.02], [caseX, row.floor - 0.01, caseZ + 0.003], deskWood, shelfPick);
    // The lowest rail is the top of the cupboard: deeper, and as wide as the whole case.
    const waist = row.id === "reading";
    const railH = waist ? row.floor - WAIST : RAIL;
    addBox(shelf, [waist ? caseW + 0.01 : innerW, railH, 0.02], [caseX, row.floor - railH / 2, CASE.front + (waist ? 0.006 : 0)], shelfWood, rowPick);
    const label = row.id === "projects" ? "Projects" : row.id === "research" ? "Research" : "Reading";
    const plaque = canvasTexture(640, 128, (ctx) => {
      ctx.fillStyle = "#f3e9d2";
      ctx.fillRect(0, 0, 640, 128);
      ctx.strokeStyle = "#9a7038";
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 624, 112);
      ctx.fillStyle = "#33200f";
      ctx.font = "600 70px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label.toUpperCase().split("").join("\u200a"), 320, 68);
      // Two brass pins hold it to the rail.
      ctx.fillStyle = "#b08a44";
      for (const x of [30, 610]) {
        ctx.beginPath();
        ctx.arc(x, 64, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const sign = new THREE.Mesh(trackGeometry(new THREE.PlaneGeometry(0.15, 0.03)), standard({ map: plaque, roughness: 0.78 }));
    const railFront = CASE.front + (waist ? 0.016 : 0.01);
    sign.position.set(caseX, row.floor - RAIL / 2, railFront + 0.0008);
    sign.userData.pick = rowPick;
    shelf.add(sign);
    rowSubjects[row.id] = {
      center: new THREE.Vector3(caseX, row.floor + ROW_CLEAR / 2 - 0.02, CASE.front),
      normal: new THREE.Vector3(0, 0, 1),
      up: new THREE.Vector3(0, 1, 0),
      width: caseW,
      height: ROW_CLEAR + RAIL,
    };

    const gap = 0.005;
    const span = row.titles.length * row.thick + (row.titles.length - 1) * gap;
    // Black pressed-steel bookends keep a short row upright in a wide shelf.
    for (const side of [-1, 1]) {
      const x = caseX + side * (span / 2 + 0.01);
      // Low, and set back from the front of the shelf: a tab the books lean on, not a thing to look at.
      addBox(shelf, [0.0025, 0.05, 0.045], [x, row.floor + 0.025, CASE.front - 0.095], bookend, shelfPick);
      // Its foot runs in under the books, as a pressed-steel bookend's does.
      addBox(shelf, [0.04, 0.0016, 0.045], [x - side * 0.019, row.floor + 0.0008, CASE.front - 0.095], bookend, shelfPick);
    }
    let cursor = caseX - span / 2 + row.thick / 2;
    row.titles.forEach((title, index) => {
      const color = row.colors[index] ?? "#4a3028";
      const height = bookHeights[row.id][index] ?? 0.18;
      const leather = trackMaterial(surfaces.leather(color));
      const spine = standard({ map: spineTexture(title, color, true), roughness: 0.5 });
      const mesh = new THREE.Mesh(trackGeometry(new THREE.BoxGeometry(row.thick - 0.002, height, BOOK_DEPTH)), [
        leather,
        leather,
        pageTop,
        pageTop,
        spine,
        page,
      ]);
      mesh.castShadow = true;
      mesh.userData.pick = { kind: "book", shelf: row.id, index } satisfies StudyPick;
      // Books are taken down and carried about, so they are lit live; they still shade the case in the bake.
      mesh.userData.bake = "occluder";
      const home = new THREE.Vector3(cursor, row.floor + height / 2, CASE.front - 0.012 - BOOK_DEPTH / 2);
      const spread = makeOpenBook(leather, (row.thick - 0.01) / 2);
      scene.add(spread);
      const turn = SPREAD_TURN;
      spread.position.copy(SPREAD_AT);
      spread.rotation.set(0, turn, 0);
      mesh.position.copy(home);
      shelf.add(mesh);
      // Laid on the desk shut: front board up, spine to the left, head away from the reader.
      const lying = new THREE.Quaternion()
        .setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn)
        .multiply(
          new THREE.Quaternion().setFromRotationMatrix(
            new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)),
          ),
        );
      // Tipped into the gap a missing left-hand neighbour leaves: turned about its lower left edge.
      const tip = 0.075;
      const foot = new THREE.Vector3(home.x - row.thick / 2, row.floor, home.z);
      shelfBooks.push({
        mesh,
        home,
        homeQuat: new THREE.Quaternion(),
        read: new THREE.Vector3(0.077, row.thick / 2 + 0.001, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).add(SPREAD_AT),
        readQuat: lying,
        pullOffset: new THREE.Vector3(0, 0.012, BOOK_DEPTH + 0.05),
        thickness: row.thick,
        index,
        shelf: row.id,
        phase: "home",
        slide: 0,
        rest: home.clone(),
        restQuat: new THREE.Quaternion(),
        trip: 0,
        opened: 0,
        spread,
        lean: {
          position: foot.clone().add(new THREE.Vector3(row.thick / 2, height / 2, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), tip)),
          quat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tip),
        },
      });
      cursor += row.thick + gap;
    });
  });
  scene.add(shelf);

  // The bookcase's views. The whole case: all three shelves, from as far back as the room allows.
  // One shelf: close enough that a spine is a finger wide, the camera raised or lowered to it, with
  // the shelves above and below still in the picture.
  const caseSubject: Subject = {
    center: new THREE.Vector3(caseX, (WAIST + CASE.top + 0.06) / 2, CASE.front),
    normal: new THREE.Vector3(0, 0, 1),
    up: new THREE.Vector3(0, 1, 0),
    width: caseW + 0.06,
    height: CASE.top + 0.06 - WAIST + 0.04,
  };
  framed.shelf = () => framePose("shelf", caseSubject, { fov: 44, fillX: 0.94, fillY: 0.84, yaw: -0.07, pitch: -0.1, maxDistance: ROOM_FRONT - 0.13 - CASE.front });
  for (const row of rows) {
    const tilt = row.id === "research" ? -0.2 : row.id === "projects" ? -0.04 : 0.1;
    framed[`shelf:${row.id}`] = () =>
      framePose(`shelf:${row.id}`, rowSubjects[row.id], { fov: 36, fillX: 0.9, fillY: 0.5, yaw: -0.05, pitch: tilt, maxDistance: 1.05 });
  }

  // 90s beige desk/wall phone — putty ABS, rubber keypad, coiled cord (not a flat panel slab).
  const phonePick = { kind: "shot", shot: "phone" } as const;
  const phone = new THREE.Group();
  phone.position.set(ROOM_L + 0.07, 1.22, -0.52);
  phone.rotation.y = Math.PI / 2;
  const phoneBody = standard({ color: "#d8d0c0", roughness: 0.52, metalness: 0.04 });
  phoneBody.envMapIntensity = 0.35;
  const phoneHand = standard({ color: "#e8e2d4", roughness: 0.46, metalness: 0.04 });
  const rubber = standard({ color: "#3a3834", roughness: 0.72, metalness: 0.04 });
  const cordMat = standard({ color: "#4a4640", roughness: 0.65, metalness: 0.06 });
  // Wall plate + thick body wedge
  addRound(phone, [0.16, 0.3, 0.018], [0, 0, -0.004], phoneBody, 0.004, phonePick);
  addRound(phone, [0.148, 0.22, 0.055], [0, -0.02, 0.03], phoneBody, 0.012, phonePick);
  // Handset cradle recess
  addRound(phone, [0.12, 0.042, 0.028], [0, 0.1, 0.04], phoneHand, 0.006, phonePick);
  addBox(phone, [0.012, 0.034, 0.034], [-0.052, 0.108, 0.052], rubber, phonePick);
  addBox(phone, [0.012, 0.034, 0.034], [0.052, 0.108, 0.052], rubber, phonePick);
  // Handset resting in cradle
  addRound(phone, [0.118, 0.02, 0.028], [0, 0.12, 0.058], phoneHand, 0.01, phonePick);
  for (const [endX, endY] of [
    [-0.062, 0.122],
    [0.062, 0.114],
  ] as const) {
    const cap = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(0.018, 0.017, 0.022, 20)), phoneHand);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(endX, endY, 0.064);
    cap.userData.pick = phonePick;
    phone.add(cap);
    const grill = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 16)), rubber);
    grill.rotation.x = Math.PI / 2;
    grill.position.set(endX, endY, 0.076);
    phone.add(grill);
  }
  // Soft keypad (4×3) with slight dish
  const keyFace = standard({ color: "#2e2c28", roughness: 0.55, metalness: 0.05 });
  const keyLegend = standard({
    roughness: 0.55,
    map: canvasTexture(192, 256, (ctx) => {
      ctx.fillStyle = "#2e2c28";
      ctx.fillRect(0, 0, 192, 256);
      ctx.fillStyle = "#e9e3d4";
      ctx.font = "600 40px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].forEach((digit, i) => {
        ctx.fillText(digit, (i % 3) * 64 + 32, Math.floor(i / 3) * 64 + 34);
      });
    }),
  });
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const button = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(0.009, 0.0095, 0.007, 16)), keyFace);
      button.rotation.x = Math.PI / 2;
      button.position.set(-0.028 + col * 0.028, 0.028 - row * 0.034, 0.058);
      button.userData.pick = phonePick;
      phone.add(button);
      const label = new THREE.Mesh(trackGeometry(new THREE.PlaneGeometry(0.0118, 0.0118)), keyLegend);
      const uv = label.geometry.getAttribute("uv");
      for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (col + uv.getX(i)) / 3, 1 - (row + 1 - uv.getY(i)) / 4);
      label.position.set(button.position.x, button.position.y, 0.0618);
      label.userData.pick = phonePick;
      phone.add(label);
    }
  }
  // Speaker grille dots
  for (let i = 0; i < 5; i += 1) {
    const hole = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(0.0022, 0.0022, 0.003, 8)), rubber);
    hole.rotation.x = Math.PI / 2;
    hole.position.set(-0.04 + i * 0.02, -0.1, 0.058);
    phone.add(hole);
  }
  const coil: THREE.Vector3[] = [];
  for (let step = 0; step <= 108; step += 1) {
    const t = step / 108;
    const angle = t * Math.PI * 9;
    // Hangs clear of the body's side, not half inside it.
    coil.push(new THREE.Vector3(-0.086 + Math.cos(angle) * 0.007, 0.1 - t * 0.14, 0.04 + Math.sin(angle) * 0.007));
  }
  // The last turn straightens and runs into the side of the body, where a cord is plugged in.
  coil.push(new THREE.Vector3(-0.087, -0.05, 0.038), new THREE.Vector3(-0.081, -0.058, 0.034), new THREE.Vector3(-0.07, -0.06, 0.03));
  const cord = new THREE.Mesh(trackGeometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 320, 0.002, 8, false)), cordMat);
  cord.userData.bake = "occluder";
  phone.add(cord);
  scene.add(phone);

  const tableTop = 0.58;
  const tableX = 0.62;
  const tableZ = -0.16;
  const tvPick = { kind: "shot", shot: "tv" } as const;
  addRound(scene, [0.38, 0.026, 0.5], [tableX, tableTop, tableZ], deskWood, 0.006, tvPick);
  for (const [lx, lz] of [
    [-0.14, -0.18],
    [0.14, -0.18],
    [-0.14, 0.18],
    [0.14, 0.18],
  ] as const) {
    addBox(scene, [0.028, tableTop, 0.028], [tableX + lx, tableTop / 2, tableZ + lz], darkWood);
  }
  // Flat-panel living-room set (PS4/PS5-era proportions): thin bezel, pedestal stand, near edge-to-edge glass.
  const set = new THREE.Group();
  set.position.set(0.74, 0.82, tableZ);
  set.rotation.y = -Math.PI / 2;
  const tvBezel = standard({ color: "#0a0b0e", roughness: 0.28, metalness: 0.55 });
  tvBezel.envMapIntensity = 0.9;
  const standMat = standard({ color: "#1a1c22", roughness: 0.4, metalness: 0.45 });
  const footMat = standard({ color: "#c8cdd4", roughness: 0.32, metalness: 0.7 });
  addRound(set, [0.64, 0.36, 0.018], [0, 0.04, 0], tvBezel, 0.002, tvPick);
  addBox(set, [0.62, 0.008, 0.014], [0, -0.145, 0.002], tvBezel, tvPick);
  const tvScreen = new THREE.Mesh(trackGeometry(new THREE.PlaneGeometry(0.6, 0.338)), tvMat);
  tvScreen.position.set(0, 0.04, 0.0105);
  tvScreen.userData.pick = tvPick;
  tvScreen.userData.bake = "occluder";
  tvScreen.userData.bakeDark = true;
  set.add(tvScreen);
  // The view of the set is the view of its glass: four fifths of a wide picture, or the whole width
  // of an upright one. The camera stands a little to the right of the glass's axis and above it:
  // far enough round that the corner of the desk keyboard is clear of the glass, near enough to
  // square that the picture's lines stay level. An upright window has to stand further back, where
  // the keyboard reaches further across, so it stands further round still.
  const tvGlass: Subject = {
    center: new THREE.Vector3(0.74 - 0.0105, 0.86, tableZ),
    normal: new THREE.Vector3(-1, 0, 0),
    up: new THREE.Vector3(0, 1, 0),
    width: 0.6,
    height: 0.338,
  };
  const tvFill = () => ({ fillX: viewAspect >= 1.2 ? 0.88 : 0.96, fillY: 0.8 });
  framed.tv = () =>
    framePose("tv", tvGlass, {
      fov: 32,
      ...tvFill(),
      yaw: viewAspect >= 1.2 ? 0.2 : 0.3,
      pitch: viewAspect >= 1.2 ? 0.09 : 0.17,
      shiftY: 0.035,
      maxDistance: 1.45,
    });
  // Pedestal neck + wide foot (modern TV stand, not a CRT chassis).
  addBox(set, [0.036, 0.08, 0.028], [0, -0.19, -0.01], standMat, tvPick);
  addRound(set, [0.22, 0.01, 0.08], [0, -0.235, -0.01], footMat, 0.004, tvPick);
  const power = new THREE.Mesh(
    trackGeometry(new THREE.SphereGeometry(0.0035, 10, 10)),
    standard({ color: "#9ec8ff", emissive: "#6aa0ff", emissiveIntensity: 0.9, roughness: 0.35 }),
  );
  power.position.set(0.28, -0.145, 0.01);
  power.userData.bake = "skip";
  set.add(power);
  // The power button: a slim horizontal rocker centred under the glass, on the chin's front edge.
  const rocker = new THREE.Mesh(
    trackGeometry(new THREE.CapsuleGeometry(0.0032, 0.05, 4, 12).rotateZ(Math.PI / 2)),
    standard({ color: "#2a2d35", roughness: 0.35, metalness: 0.6 }),
  );
  rocker.position.set(0, -0.146, 0.01);
  rocker.userData.bake = "skip";
  rocker.userData.pick = { kind: "power" } satisfies StudyPick;
  set.add(rocker);
  scene.add(set);

  // DualSense-inspired pad: Cosmic White shell, black sticks/triggers, asymmetric stick layout (~160×106×66 mm scaled).
  const shell = standard({ color: "#f2f4f7", roughness: 0.42, metalness: 0.08 });
  shell.envMapIntensity = 0.4;
  const shellDark = standard({ color: "#1c1e24", roughness: 0.48, metalness: 0.12 });
  const midGrey = standard({ color: "#8a909a", roughness: 0.5, metalness: 0.1 });
  const pad = new THREE.Group();
  pad.position.set(0.48, tableTop + 0.018, tableZ + 0.06);
  pad.rotation.y = -Math.PI / 2;
  pad.rotation.x = -0.18;
  // Face plate + body depth
  addRound(pad, [0.128, 0.018, 0.055], [0, 0.012, -0.004], shell, 0.012, tvPick);
  addRound(pad, [0.118, 0.022, 0.05], [0, 0.002, 0.002], shellDark, 0.01, tvPick);
  // Sweeping grips (DualSense silhouette)
  const leftGrip = addRound(pad, [0.042, 0.028, 0.082], [-0.058, 0.0, 0.04], shell, 0.016, tvPick);
  leftGrip.rotation.set(0.38, 0.18, 0.32);
  const rightGrip = addRound(pad, [0.042, 0.028, 0.082], [0.058, 0.0, 0.04], shell, 0.016, tvPick);
  rightGrip.rotation.set(0.38, -0.18, -0.32);
  // Adaptive trigger lips
  addRound(pad, [0.03, 0.012, 0.02], [-0.042, 0.02, -0.032], shellDark, 0.004, tvPick);
  addRound(pad, [0.03, 0.012, 0.02], [0.042, 0.02, -0.032], shellDark, 0.004, tvPick);
  // Touch pad
  addRound(pad, [0.042, 0.004, 0.028], [0, 0.022, -0.012], midGrey, 0.003, tvPick);
  // Create / Options pills
  addRound(pad, [0.012, 0.003, 0.006], [-0.018, 0.022, 0.008], midGrey, 0.002, tvPick);
  addRound(pad, [0.012, 0.003, 0.006], [0.018, 0.022, 0.008], midGrey, 0.002, tvPick);
  const stickMat = standard({ color: "#12141a", roughness: 0.5, metalness: 0.1 });
  for (const [sx, sz] of [
    [-0.032, 0.014],
    [0.032, -0.004],
  ] as const) {
    const well = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 20)), stickMat);
    well.position.set(sx, 0.02, sz);
    well.userData.pick = tvPick;
    pad.add(well);
    const stick = new THREE.Mesh(trackGeometry(new THREE.CylinderGeometry(0.006, 0.007, 0.01, 14)), stickMat);
    stick.position.set(sx, 0.026, sz);
    stick.userData.pick = tvPick;
    pad.add(stick);
    const cap = new THREE.Mesh(trackGeometry(new THREE.SphereGeometry(0.01, 16, 12)), stickMat);
    cap.scale.y = 0.4;
    cap.position.set(sx, 0.032, sz);
    cap.userData.pick = tvPick;
    pad.add(cap);
  }
  const dpad = standard({ color: "#2a2e36", roughness: 0.45, metalness: 0.08 });
  addBox(pad, [0.03, 0.005, 0.01], [-0.032, 0.022, -0.012], dpad, tvPick);
  addBox(pad, [0.01, 0.005, 0.03], [-0.032, 0.022, -0.012], dpad, tvPick);
  // Face buttons — muted DualSense-style (not rainbow toys)
  const face = ["#5a8f72", "#b86a6a", "#6a7eb0", "#c4b06a"];
  [
    [0.032, 0.01],
    [0.044, -0.002],
    [0.02, -0.002],
    [0.032, -0.014],
  ].forEach(([bx, bz], index) => {
    const button = new THREE.Mesh(
      trackGeometry(new THREE.CylinderGeometry(0.007, 0.007, 0.005, 16)),
      standard({ color: face[index], roughness: 0.4, metalness: 0.08 }),
    );
    button.position.set(bx, 0.024, bz);
    button.userData.pick = tvPick;
    pad.add(button);
  });
  scene.add(pad);
  // The pad is cut from the picture: never drawn, cast no shadow, cannot be clicked. Its meshes stay
  // in the graph only because the lightmap atlas is packed from this list and was baked with them.
  pad.traverse((node) => {
    node.layers.set(1);
    delete node.userData.pick;
  });

  // Felt pennant cut as a real triangle (an alpha-cut rectangle sorts badly and cannot be lightmapped).
  const pennant = canvasTexture(256, 128, (ctx) => {
    ctx.fillStyle = "#9e2a2b";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#f4efe6";
    ctx.font = "700 28px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("CORNELL", 24, 72);
  });
  const flagGeo = trackGeometry(new THREE.BufferGeometry());
  flagGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.21, 0.105, 0, -0.21, -0.105, 0, 0.21, 0, 0]), 3));
  flagGeo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0.5]), 2));
  flagGeo.computeVertexNormals();
  const flag = new THREE.Mesh(flagGeo, standard({ map: pennant, roughness: 0.95 }));
  flag.position.set(0.806, 1.52, -0.55);
  flag.rotation.y = -Math.PI / 2;
  scene.add(flag);

  const rug = canvasTexture(256, 128, (ctx) => {
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = x % 32 === 0 ? "#5a2824" : x % 32 === 16 ? "#1a302c" : "#8a6a32";
      ctx.fillRect(x, 0, 16, 128);
    }
  });
  addBox(scene, [0.9, 0.012, 0.38], [DESK_X + 0.08, 0.01, DESK_Z + 0.42], standard({ map: rug, roughness: 0.92, color: "#8a5a38" }));

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let openJournal: number | null = null;
  let openBook: { shelf: ShelfId; index: number } | null = null;
  const pullPoint = new THREE.Vector3();
  const spinAxis = new THREE.Quaternion();
  const pitchAxis = new THREE.Quaternion();
  let globeYaw = 0;
  let globePitch = 0;
  let globeHeld = false;

  /** Turn the view by this much, now. Stops at the limits of the view the camera is in. */
  function turnView(yaw: number, pitch = 0) {
    const [right, left, down, up] = lookLimits(focusKey);
    turn.yaw = Math.max(right, Math.min(left, folded.yaw + turn.yaw + yaw)) - folded.yaw;
    turn.pitch = Math.max(down, Math.min(up, folded.pitch + turn.pitch + pitch)) - folded.pitch;
    if (focusKey === "rest") {
      overview.yaw = folded.yaw + turn.yaw;
      overview.pitch = folded.pitch + turn.pitch;
    }
  }
  /** Turn the view by this much over the next quarter second (a key press). */
  function nudgeView(yaw: number, pitch = 0) {
    pending.yaw += yaw;
    pending.pitch += pitch;
  }
  /** Turn the head back to where the view it is in looks by itself. */
  function lookAhead() {
    pending.yaw = -(folded.yaw + turn.yaw);
    pending.pitch = -(folded.pitch + turn.pitch);
    return Boolean(pending.yaw || pending.pitch);
  }
  const orbitRoom = (delta: number) => turnView(delta, 0);

  function nudgeGlobe(dx: number, dy: number) {
    globeHeld = true;
    globeYaw += dx;
    globePitch = Math.max(-0.65, Math.min(0.65, globePitch + dy));
  }

  // ---- The reading surface ----------------------------------------------------------------------
  // One book at a time lies open on the desk, and what is written in it is laid onto its own two
  // pages: `pageCorners` says where the camera sees each page, and the study carries a page of HTML
  // onto each with the same projective transform the television uses.
  const everyVolume = () => [...journalItems, ...shelfBooks];
  /** The volume the visitor has asked for, once it lies open and flat. */
  function openVolume() {
    const wanted = openJournal !== null ? journalItems[openJournal] : openBook ? shelfBooks.find((item) => item.shelf === openBook!.shelf && item.index === openBook!.index) : undefined;
    return wanted && wanted.phase === "read" && wanted.opened >= 1 ? wanted : null;
  }
  const pagePoint = new THREE.Vector3();
  /**
   * The open book's two pages in the picture: for each, its corners clockwise from the top left as
   * the reader sees them, as fractions of the view. Null until the book that was asked for lies open.
   */
  function pageCorners(): { verso: [number, number][]; recto: [number, number][] } | null {
    const item = openVolume();
    if (!item) return null;
    const spread = item.spread;
    spread.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    const y = spread.userData.pageTop as number;
    const page = (x0: number, x1: number) => {
      const corners: [number, number][] = [];
      for (const [x, z] of [
        [x0, -PAGE.depth / 2],
        [x1, -PAGE.depth / 2],
        [x1, PAGE.depth / 2],
        [x0, PAGE.depth / 2],
      ]) {
        pagePoint.set(x, y, z).applyMatrix4(spread.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        if (pagePoint.z > -camera.near) return null;
        pagePoint.applyMatrix4(camera.projectionMatrix);
        corners.push([(pagePoint.x + 1) / 2, (1 - pagePoint.y) / 2]);
      }
      return corners;
    };
    const verso = page(-PAGE.width, 0);
    const recto = page(0, PAGE.width);
    return verso && recto ? { verso, recto } : null;
  }

  // Reading is a view of the open book and nothing else: both pages on a wide window; on an upright
  // one, where two pages side by side would be too small to read, one page at a time.
  let readSide: "verso" | "recto" = "recto";
  const spreadWide = () => viewAspect >= 1.05;
  function pageSubject(side: "both" | "verso" | "recto"): Subject {
    const turn = SPREAD_TURN;
    const across = side === "both" ? 0 : side === "verso" ? -PAGE.width / 2 : PAGE.width / 2;
    return {
      center: new THREE.Vector3(across, 0.02, 0).applyAxisAngle(yawAxis, turn).add(SPREAD_AT),
      normal: new THREE.Vector3(0, 1, 0),
      up: new THREE.Vector3(0, 0, -1).applyAxisAngle(yawAxis, turn),
      width: side === "both" ? PAGE.width * 2 + 0.02 : PAGE.width + 0.012,
      height: PAGE.depth + 0.016,
    };
  }
  framed.read = () =>
    spreadWide()
      ? framePose("read", pageSubject("both"), { fov: 36, fillX: 0.9, fillY: 0.8, pitch: -0.36, shiftY: 0.03, corners: true })
      : framePose("read", pageSubject(readSide), { fov: 40, fillX: 0.97, fillY: 0.8, pitch: -0.3, shiftY: 0.02, corners: true });
  function setReadSide(side: "verso" | "recto") {
    readSide = side;
  }

  function releaseGlobe() {
    globeHeld = false;
  }

  const carryMid = new THREE.Vector3();
  const carryA = new THREE.Vector3();
  const carryB = new THREE.Vector3();
  const smooth = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
  /**
   * Move one volume a frame along its way. Every leg is a fixed length of time with an eased start
   * and stop, so a book is always exactly somewhere and comes to rest exactly; nothing drifts.
   * `open` is whether the visitor wants this one; `deskFree` is whether the desk is clear of every
   * other volume, which it must be before this one is carried to it; `mayLeave` is whether it may
   * start out of its place yet; `settle` is whether it may move to a changed resting place yet.
   */
  function advance(item: VolumeMesh, open: boolean, dt: number, deskFree: boolean, opts: { leaning?: boolean; mayLeave?: boolean; settle?: boolean } = {}) {
    const quick = reducedMotion;
    // Its resting place can change under it: the stack closes up, or a shelf book leans into a gap.
    const tipped = Boolean(opts.leaning && item.lean);
    const restAt = tipped ? item.lean!.position : item.home;
    const restTurn = tipped ? item.lean!.quat : item.homeQuat;
    if (opts.settle !== false) {
      const gap = item.rest.distanceTo(restAt);
      const stride = quick ? gap : 0.22 * dt;
      if (gap <= stride) item.rest.copy(restAt);
      else item.rest.addScaledVector(carryA.subVectors(restAt, item.rest), stride / gap);
      if (quick) item.restQuat.copy(restTurn);
      else item.restQuat.rotateTowards(restTurn, 0.5 * dt);
    }
    pullPoint.copy(item.home).add(item.pullOffset);

    if (item.phase === "home" && open && opts.mayLeave !== false) item.phase = "out";
    if (item.phase === "out") {
      item.slide = Math.max(0, Math.min(1, item.slide + (open ? dt : -dt) / (quick ? 0.001 : 0.3)));
      if (open && item.slide >= 1 && deskFree) item.phase = "carry";
      else if (!open && item.slide <= 0) item.phase = "home";
    } else if (item.phase === "carry") {
      // Through the air on a low arc, turning as it goes, in a time set by how far it has to go.
      const span = pullPoint.distanceTo(item.read);
      const seconds = quick ? 0.001 : 0.42 + 0.5 * span;
      item.trip = Math.max(0, Math.min(1, item.trip + (open ? dt : -dt) / seconds));
      if (open && item.trip >= 1) item.phase = "read";
      else if (!open && item.trip <= 0) item.phase = "out";
    } else if (item.phase === "read") {
      const next = item.opened + (open ? dt / 0.62 : -dt / 0.4);
      item.opened = quick ? (open ? 1 : 0) : Math.max(0, Math.min(1, next));
      // It is shut where it lies before it is carried back.
      if (!open && item.opened <= 0) item.phase = "carry";
    }

    if (item.phase === "carry") {
      const span = pullPoint.distanceTo(item.read);
      const e = smooth(item.trip);
      carryMid.lerpVectors(pullPoint, item.read, 0.5);
      carryMid.y = Math.max(pullPoint.y, item.read.y) + 0.05 + 0.06 * span;
      carryA.lerpVectors(pullPoint, carryMid, e);
      carryB.lerpVectors(carryMid, item.read, e);
      item.mesh.position.lerpVectors(carryA, carryB, e);
      item.mesh.quaternion.slerpQuaternions(item.homeQuat, item.readQuat, e);
    } else if (item.phase === "read") {
      item.mesh.position.copy(item.read);
      item.mesh.quaternion.copy(item.readQuat);
      (item.spread.userData.swing as (amount: number) => void)(smooth(item.opened));
    } else {
      const e = smooth(item.slide);
      item.mesh.position.lerpVectors(item.rest, pullPoint, e);
      item.mesh.quaternion.slerpQuaternions(item.restQuat, item.homeQuat, e);
      item.trip = 0;
    }
    if (item.phase === "home") item.slide = 0;
    // The shut volume and the open one are the same book: exactly one of them is ever drawn.
    const onDesk = item.phase === "read";
    item.mesh.visible = !onDesk;
    item.spread.visible = onDesk;
    if (!onDesk) item.opened = 0;
  }
  let poseStamp = "";
  function update(
    dt: number,
    shot: Shot,
    journalIndex: number | null,
    bookShelf: ShelfId | null,
    bookIndex: number | null,
    row: ShelfId | null = null,
  ) {
    const targetPose = poseFromShot(shot, journalIndex, bookShelf, bookIndex, row);
    const nextKey = targetPose.name;
    // The same view on a window of another shape is a different place to stand.
    const stamp = `${nextKey}|${targetPose.position.map((v) => v.toFixed(3)).join(",")}|${targetPose.fov.toFixed(1)}`;
    if (nextKey !== focusKey) {
      // Set off from wherever the camera is looking now, head turned or mid-move.
      focusDirector.syncFrom(liveCameraPose(focusKey));
      focusKey = nextKey;
      turn.yaw = 0;
      turn.pitch = 0;
      pending.yaw = 0;
      pending.pitch = 0;
      folded.yaw = nextKey === "rest" ? overview.yaw : 0;
      folded.pitch = nextKey === "rest" ? overview.pitch : 0;
      if (folded.yaw || folded.pitch) {
        // Back to the chair, facing the way the visitor had left it.
        const at = new THREE.Vector3().fromArray(targetPose.position);
        const to = new THREE.Vector3().fromArray(targetPose.look).sub(at);
        const reach = to.length();
        turnDir(to.normalize(), folded.yaw, folded.pitch);
        targetPose.look = at.addScaledVector(to, reach).toArray() as Vec3;
      }
      poseStamp = stamp;
      focusDirector.go(targetPose, { via: routeAround(camera.position.toArray() as Vec3, targetPose.position).via });
    } else if (!poseStamp) {
      poseStamp = stamp;
    } else if (stamp !== poseStamp) {
      // Same view, but the window changed shape: walk to where that view now stands.
      poseStamp = stamp;
      focusDirector.syncFrom(liveCameraPose(focusKey));
      turn.yaw = 0;
      turn.pitch = 0;
      focusDirector.go(targetPose, { via: routeAround(camera.position.toArray() as Vec3, targetPose.position).via });
    }

    if (pending.yaw || pending.pitch) {
      const share = reducedMotion ? 1 : 1 - Math.exp(-dt * 16);
      const small = Math.abs(pending.yaw) < 4e-4 && Math.abs(pending.pitch) < 4e-4;
      const yaw = small ? pending.yaw : pending.yaw * share;
      const pitch = small ? pending.pitch : pending.pitch * share;
      pending.yaw -= yaw;
      pending.pitch -= pitch;
      turnView(yaw, pitch);
    }

    const sample = focusDirector.tick(dt);
    goal.fromArray(sample.position);
    goalLook.fromArray(sample.look);
    goalFov = sample.fov;
    if (turn.yaw || turn.pitch) {
      yawOffset.subVectors(goalLook, goal);
      const reach = yawOffset.length();
      turnDir(yawOffset.normalize(), turn.yaw, turn.pitch);
      goalLook.copy(goal).addScaledVector(yawOffset, reach);
    }

    // Director owns the path; hard-copy each frame (no competing exp lerps).
    camera.position.copy(goal);
    look.copy(goalLook);
    camera.fov = goalFov;
    frameReady = focusDirector.contentVisible;
    camera.up.set(0, 1, 0);
    camera.lookAt(look);
    camera.updateProjectionMatrix();

    if (!globeHeld) globeSpin += dt * 0.28;
    spinAxis.setFromAxisAngle(new THREE.Vector3(0, 1, 0), globeSpin + globeYaw);
    pitchAxis.setFromAxisAngle(new THREE.Vector3(1, 0, 0), globePitch);
    globe.quaternion.copy(spinAxis).multiply(pitchAxis).multiply(baseQuat);

    // Authoritative stack: React index is intent; inventory owns homeY / open slot.
    if (journalIndex === null && journalStack.openIndex !== null) {
      journalStack = returnToStack(journalStack);
    } else if (journalIndex !== null && journalStack.openIndex !== journalIndex) {
      if (journalStack.openIndex !== null) journalStack = returnToStack(journalStack);
      journalStack = removeFromStack(journalStack, journalIndex);
    }
    openJournal = journalStack.openIndex;
    openBook = bookShelf !== null && bookIndex !== null ? { shelf: bookShelf, index: bookIndex } : null;
    // One volume on the desk at a time: the next one waits until the last has been shut and carried off.
    const busy = (item: VolumeMesh) => item.phase === "read" || item.phase === "carry";
    const volumes = everyVolume();
    const deskFreeFor = (item: VolumeMesh) => !volumes.some((other) => other !== item && busy(other));
    // A journal comes straight out from under the ones lying on it; they stay up until it is clear,
    // and only then does the stack close.
    const sliding = journalItems.some((item) => item.phase === "out" && item.slide < 1);
    journalItems.forEach((item, index) => {
      const record = journalStack.records[index];
      if (record?.homeY !== null && record?.homeY !== undefined) {
        item.home.y = record.homeY;
      }
      // A journal's way out ends where the open book lies, so it waits in the stack until that is clear.
      const free = deskFreeFor(item);
      advance(item, index === openJournal, dt, free, { mayLeave: free, settle: !sliding || item.phase !== "home" });
      if (item.phase === "home" && record) record.phase = "home";
      else if (item.phase === "read" && record) record.phase = "read";
      else if (record) record.phase = index === openJournal ? "out" : "returning";
    });
    shelfBooks.forEach((item) => {
      const reading = openBook !== null && openBook.shelf === item.shelf && openBook.index === item.index;
      // The gap a book leaves stays a gap; the book to its right tips into it.
      const left = shelfBooks.find((other) => other.shelf === item.shelf && other.index === item.index - 1);
      advance(item, reading, dt, deskFreeFor(item), { leaning: Boolean(left && left.phase !== "home" && item.phase === "home") });
    });

    const positions = rainGeo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < 48; i += 1) {
      let y = positions.getY(i * 2) - dt * 1.15;
      if (y < winY0) y = winY1;
      positions.setY(i * 2, y);
      positions.setY(i * 2 + 1, y - 0.22);
    }
    positions.needsUpdate = true;
  }

  // Only what can be picked is tested: anything else in front was passed over anyway, and the
  // grass, trees and walls are most of the triangles in the scene.
  let pickables: THREE.Object3D[] = [];
  let pickablesAt = -Infinity;
  function pickTargets() {
    const now = performance.now();
    if (now - pickablesAt > 2000) {
      pickables = [];
      scene.traverse((object) => {
        if (object.userData.pick) pickables.push(object);
      });
      pickablesAt = now;
    }
    return pickables;
  }

  function pick(ndcX: number, ndcY: number): StudyPick | null {
    pointer.set(ndcX, ndcY);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickTargets(), false);
    for (const hit of hits) {
      const pick = hit.object.userData.pick as StudyPick | undefined;
      if (pick) return pick;
    }
    return null;
  }

  // ---- The way between views --------------------------------------------------------------------
  // The camera goes from one view to the next along one smooth path. A straight line is that path
  // unless it would take the lens through, or within its near plane's reach of, something in the
  // room; then the path bends over or round it. Solids are their bounding boxes, grown by that reach.
  const ROUTE_MARGIN = 0.095;
  let routeBoxes: { label: string; box: THREE.Box3 }[] | null = null;
  function routeSolids() {
    if (routeBoxes) return routeBoxes;
    routeBoxes = [];
    const moving = new Set<THREE.Object3D>(everyVolume().map((item) => item.mesh));
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    const round = (v: THREE.Vector3) => v.toArray().map((n) => Math.round(n * 100) / 100).join(",");
    scene.updateMatrixWorld(true);
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || mesh.userData.landscape || mesh === skyDome || moving.has(mesh)) return;
      for (let node: THREE.Object3D | null = mesh; node; node = node.parent) if (node.userData.spread) return;
      const material = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
      if (!material.visible) return;
      const box = new THREE.Box3().setFromObject(mesh);
      box.getSize(size);
      // The shell of the room, its walls, floor and ceiling, and the land and sky outside: the views
      // themselves keep clear of those.
      if (Math.max(size.x, size.z) > 1.4 || size.y > 1.6 || box.min.z > ROOM_FRONT || box.max.z < WALL_Z - 0.05) return;
      box.getCenter(center);
      routeBoxes!.push({
        label: `${mesh.userData.pick ? JSON.stringify(mesh.userData.pick) + " " : ""}#${material.color?.getHexString?.() ?? "?"} at ${round(center)} size ${round(size)}`,
        box: box.expandByScalar(ROUTE_MARGIN),
      });
    });
    return routeBoxes;
  }
  const routePoint = new THREE.Vector3();
  /** Which solids a path passes through. A solid that either end already stands inside is that view's own business. */
  function routeHits(from: Vec3, to: Vec3, via: Vec3 | null, limit = 1) {
    const solids = routeSolids();
    const a = new THREE.Vector3().fromArray(from);
    const b = new THREE.Vector3().fromArray(to);
    const open = solids.filter((solid) => !solid.box.containsPoint(a) && !solid.box.containsPoint(b));
    const hits: string[] = [];
    for (let i = 1; i < 28 && hits.length < limit; i += 1) {
      const t = i / 28;
      if (via) routePoint.fromArray(curve3(from, via, to, t));
      else routePoint.lerpVectors(a, b, t);
      for (const solid of open) {
        if (solid.box.containsPoint(routePoint) && !hits.includes(solid.label)) {
          hits.push(solid.label);
          if (hits.length >= limit) break;
        }
      }
    }
    return hits;
  }
  /** The path from one place to another: straight if that is clear, otherwise the gentlest bend that is. */
  function routeAround(from: Vec3, to: Vec3): { via: Vec3 | null; clear: boolean } {
    if (!routeHits(from, to, null).length) return { via: null, clear: true };
    const mid = new THREE.Vector3().fromArray(from).add(new THREE.Vector3().fromArray(to)).multiplyScalar(0.5);
    // Towards the open middle of the room, in front of the desk.
    const inward = new THREE.Vector3(-0.1 - mid.x, 0, 0.12 - mid.z);
    if (inward.lengthSq() > 1e-6) inward.normalize();
    const tries: [number, number][] = [];
    for (const reach of [0.1, 0.18, 0.28, 0.4]) {
      tries.push([reach, 0], [reach * 0.7, reach * 0.7], [0, reach]);
    }
    for (const [up, into] of tries) {
      // The curve's highest point is half way to its control point.
      const apex = mid.clone().addScaledVector(inward, into);
      apex.y += up;
      apex.x = Math.max(ROOM_L + 0.14, Math.min(ROOM_R - 0.14, apex.x));
      apex.y = Math.min(ROOM_H - 0.2, apex.y);
      apex.z = Math.max(WALL_Z + 0.2, Math.min(ROOM_FRONT - 0.1, apex.z));
      const via = apex.multiplyScalar(2).sub(mid).toArray() as Vec3;
      if (!routeHits(from, to, via).length) return { via, clear: true };
    }
    return { via: null, clear: false };
  }

  /**
   * Audit: every view the room has, and the path the camera takes between each pair of them. Reports
   * which pairs need a bend, and any pair for which no clear path was found (with what is in the way).
   */
  function sweepFocus() {
    const names = [...(Object.keys(POSES) as Shot[]), "shelf:projects", "shelf:research", "shelf:reading", "read"];
    const stops = names.map((name) => {
      const [shot, row] = name.split(":") as [Shot | "read", ShelfId | undefined];
      const pose = shot === "read" ? poseFromShot("rest", 0, null, null) : poseFromShot(shot, null, null, null, row ?? null);
      return { name, at: pose.position };
    });
    const solids = routeSolids();
    const inside = stops
      .map((stop) => ({ view: stop.name, within: solids.filter((solid) => solid.box.containsPoint(new THREE.Vector3().fromArray(stop.at))).map((solid) => solid.label) }))
      .filter((entry) => entry.within.length);
    const bent: string[] = [];
    const blocked: { from: string; to: string; through: string[] }[] = [];
    let pairs = 0;
    for (const a of stops) {
      for (const b of stops) {
        if (a === b) continue;
        pairs += 1;
        const route = routeAround(a.at, b.at);
        if (route.via) bent.push(`${a.name} → ${b.name}`);
        if (!route.clear) blocked.push({ from: a.name, to: b.name, through: routeHits(a.at, b.at, null, 6) });
      }
    }
    // The check checking itself: a line from the chair to the wall behind the monitor must be reported
    // as blocked by the monitor, and must be given a way round.
    const behind: Vec3 = [SCREEN.x, SCREEN.y, WALL_Z + 0.25];
    const control = { through: routeHits(stops[0].at, behind, null, 3), rerouted: routeAround(stops[0].at, behind) };
    return { margin: ROUTE_MARGIN, solids: solids.length, views: stops.length, pairs, bent, blocked, inside, control };
  }

  /**
   * Audit: the bookcase against everything else in the room, by real bounds. Lists every solid that
   * is not part of the case and whose box overlaps the case's box by more than a couple of
   * millimetres on all three axes, and how near the nearest of the rest stands.
   */
  function caseClearance() {
    scene.updateMatrixWorld(true);
    const own = new Set<THREE.Object3D>();
    shelf.traverse((object) => own.add(object));
    for (const item of shelfBooks) own.add(item.mesh);
    const caseBox = new THREE.Box3().setFromObject(shelf);
    const round = (v: THREE.Vector3) => v.toArray().map((n) => +n.toFixed(3));
    const overlaps: { what: string; min: number[]; max: number[]; depth: number[] }[] = [];
    const near: { what: string; gap: number; min: number[]; max: number[] }[] = [];
    const box = new THREE.Box3();
    const size = new THREE.Vector3();
    scene.traverseVisible((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || own.has(mesh) || mesh.userData.landscape || mesh.userData.spread) return;
      for (let node: THREE.Object3D | null = mesh; node; node = node.parent) if (node.userData.spread) return;
      box.setFromObject(mesh).getSize(size);
      // The floor, the walls and the ceiling are what the case stands on and against.
      if (Math.max(size.x, size.z) > 1.4 || size.y > 1.6) return;
      const material = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
      const what = `${mesh.userData.pick ? JSON.stringify(mesh.userData.pick) + " " : ""}${mesh.name || ""}#${material.color?.getHexString?.() ?? "?"} size ${round(size).join("×")}`;
      const depth = [
        Math.min(box.max.x, caseBox.max.x) - Math.max(box.min.x, caseBox.min.x),
        Math.min(box.max.y, caseBox.max.y) - Math.max(box.min.y, caseBox.min.y),
        Math.min(box.max.z, caseBox.max.z) - Math.max(box.min.z, caseBox.min.z),
      ];
      if (depth.every((d) => d > 0.002)) overlaps.push({ what, min: round(box.min), max: round(box.max), depth: depth.map((d) => +d.toFixed(3)) });
      else {
        const gap = Math.hypot(...depth.map((d) => Math.max(0, -d)));
        if (gap < 0.12) near.push({ what, gap: +gap.toFixed(3), min: round(box.min), max: round(box.max) });
      }
    });
    near.sort((a, b) => a.gap - b.gap);
    return { case: { min: round(caseBox.min), max: round(caseBox.max) }, overlaps, near: near.slice(0, 14) };
  }

  const cornerPoint = new THREE.Vector3();
  /**
   * A flat panel as the camera sees it: its top-left, top-right, bottom-right and bottom-left corners
   * as fractions of the view (x right, y down). Null if any corner is behind the lens.
   */
  function planeCorners(mesh: THREE.Mesh): [number, number][] | null {
    const parameters = (mesh.geometry as THREE.PlaneGeometry).parameters;
    const halfW = (parameters.width ?? 1) / 2;
    const halfH = (parameters.height ?? 1) / 2;
    mesh.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    const corners: [number, number][] = [];
    for (const [x, y] of [
      [-halfW, halfH],
      [halfW, halfH],
      [halfW, -halfH],
      [-halfW, -halfH],
    ]) {
      cornerPoint.set(x, y, 0).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      if (cornerPoint.z > -camera.near) return null;
      cornerPoint.applyMatrix4(camera.projectionMatrix);
      corners.push([(cornerPoint.x + 1) / 2, (1 - cornerPoint.y) / 2]);
    }
    return corners;
  }

  // What a screen's own picture needs before it may be drawn on the glass: the glass facing the
  // camera, big enough to matter, and nothing in the room standing between the two.
  let sightSolids: THREE.Mesh[] | null = null;
  const sightRay = new THREE.Raycaster();
  const sightAt = new THREE.Vector3();
  const sightDir = new THREE.Vector3();
  const sightMemo = { stamp: "", clear: false, blockedBy: "" };
  function shown(object: THREE.Object3D | null) {
    for (let node = object; node; node = node.parent) if (!node.visible) return false;
    return true;
  }
  function clearSight(mesh: THREE.Mesh) {
    const stamp = `${mesh.id}|${camera.position.toArray().map((v) => v.toFixed(4))}|${camera.quaternion.toArray().map((v) => v.toFixed(4))}`;
    if (stamp === sightMemo.stamp) return sightMemo.clear;
    if (!sightSolids) {
      sightSolids = [];
      const room = new THREE.Box3(new THREE.Vector3(ROOM_L, 0, WALL_Z), new THREE.Vector3(ROOM_R, ROOM_H, ROOM_FRONT));
      const box = new THREE.Box3();
      const size = new THREE.Vector3();
      scene.updateMatrixWorld(true);
      scene.traverse((object) => {
        const solid = object as THREE.Mesh;
        if (!solid.isMesh || solid.userData.landscape) return;
        box.setFromObject(solid).getSize(size);
        // The shell of the room is behind every screen; the land outside is not in the room.
        if (!box.intersectsBox(room) || Math.max(size.x, size.z) > 1.4) return;
        sightSolids!.push(solid);
      });
    }
    const parameters = (mesh.geometry as THREE.PlaneGeometry).parameters;
    let clear = true;
    for (const [fx, fy] of [
      [0, 0],
      [-0.46, 0.46],
      [0.46, 0.46],
      [0.46, -0.46],
      [-0.46, -0.46],
    ]) {
      sightAt.set(fx * parameters.width, fy * parameters.height, 0).applyMatrix4(mesh.matrixWorld);
      const reach = sightAt.distanceTo(camera.position);
      sightDir.subVectors(sightAt, camera.position).divideScalar(reach);
      sightRay.set(camera.position, sightDir);
      sightRay.near = camera.near;
      sightRay.far = reach - 0.004;
      const blocker = sightRay.intersectObjects(sightSolids, false).find((hit) => hit.object !== mesh && shown(hit.object));
      if (blocker) {
        clear = false;
        const at = blocker.point.toArray().map((v) => +v.toFixed(3));
        sightMemo.blockedBy = `${JSON.stringify(blocker.object.userData.pick ?? blocker.object.userData.bake ?? "")} at ${at} (${fx},${fy})`;
        break;
      }
    }
    sightMemo.stamp = stamp;
    sightMemo.clear = clear;
    return clear;
  }

  /**
   * Where a screen's glass is in the picture, if its own picture may be drawn there: four corners,
   * clockwise from the top left, as fractions of the view. Null when the glass is turned away,
   * too small to read or has something in front of it.
   */
  function screenQuad(which: "tv" | "crt") {
    const mesh = which === "tv" ? tvScreen : crtScreen;
    const corners = planeCorners(mesh);
    if (!corners) return null;
    let area = 0;
    for (let i = 0; i < 4; i += 1) {
      const [ax, ay] = corners[i];
      const [bx, by] = corners[(i + 1) % 4];
      area += ax * by - bx * ay;
    }
    if (area / 2 < 0.02) return null;
    return clearSight(mesh) ? corners : null;
  }

  /**
   * Audit: every thing in the room that answers a click, with the box it fills in the picture
   * (fractions of the view; null when it is behind the lens). Says nothing about what stands in front of it.
   */
  function pickBounds() {
    const found = new Map<string, { pick: StudyPick; box: THREE.Box3 }>();
    scene.updateMatrixWorld(true);
    scene.traverseVisible((object) => {
      const mesh = object as THREE.Mesh;
      const pick = mesh.userData.pick as StudyPick | undefined;
      if (!mesh.isMesh || !pick) return;
      const key = JSON.stringify(pick);
      const box = new THREE.Box3().setFromObject(mesh);
      const entry = found.get(key);
      if (entry) entry.box.union(box);
      else found.set(key, { pick, box });
    });
    return [...found.values()].map(({ pick, box }) => {
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      let behind = false;
      for (let i = 0; i < 8; i += 1) {
        cornerPoint.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse);
        if (cornerPoint.z > -camera.near) {
          behind = true;
          break;
        }
        cornerPoint.applyMatrix4(camera.projectionMatrix);
        x0 = Math.min(x0, (cornerPoint.x + 1) / 2);
        x1 = Math.max(x1, (cornerPoint.x + 1) / 2);
        y0 = Math.min(y0, (1 - cornerPoint.y) / 2);
        y1 = Math.max(y1, (1 - cornerPoint.y) / 2);
      }
      return {
        pick,
        world: [...box.min.toArray(), ...box.max.toArray()].map((v) => +v.toFixed(3)),
        box: behind ? null : [x0, y0, x1, y1].map((v) => +v.toFixed(4)),
      };
    });
  }

  type FitBox = { left: number; top: number; width: number; height: number; primed: boolean };
  const crtFit: FitBox = { left: 0, top: 0, width: 0, height: 0, primed: false };

  function fit(element: HTMLElement, mesh: THREE.Mesh, canvas: HTMLCanvasElement, box: FitBox) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width < 2 || height < 2) return;
    const geometry = mesh.geometry as THREE.PlaneGeometry;
    const halfW = (geometry.parameters.width ?? 1) / 2;
    const halfH = (geometry.parameters.height ?? 1) / 2;
    const corners = [
      new THREE.Vector3(-halfW, -halfH, 0),
      new THREE.Vector3(halfW, -halfH, 0),
      new THREE.Vector3(halfW, halfH, 0),
      new THREE.Vector3(-halfW, halfH, 0),
    ];
    mesh.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    const canvasBox = canvas.getBoundingClientRect();
    const host = element.offsetParent instanceof HTMLElement ? element.offsetParent.getBoundingClientRect() : canvasBox;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const corner of corners) {
      const projected = corner.applyMatrix4(mesh.matrixWorld).project(camera);
      if (projected.z < -1 || projected.z > 1) {
        element.style.visibility = "hidden";
        box.primed = false;
        return;
      }
      const x = (projected.x * 0.5 + 0.5) * width + canvasBox.left - host.left;
      const y = (-projected.y * 0.5 + 0.5) * height + canvasBox.top - host.top;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    const nextLeft = minX;
    const nextTop = minY;
    const nextWidth = Math.max(8, maxX - minX);
    const nextHeight = Math.max(8, maxY - minY);
    const blend = box.primed && !frameReady ? 0.35 : 1;
    box.left += (nextLeft - box.left) * blend;
    box.top += (nextTop - box.top) * blend;
    box.width += (nextWidth - box.width) * blend;
    box.height += (nextHeight - box.height) * blend;
    box.primed = true;
    // Skip DOM writes under ~1px — constant style thrash looked like the room “itching”.
    const left = Number(box.left.toFixed(1));
    const top = Number(box.top.toFixed(1));
    const w = Number(box.width.toFixed(1));
    const h = Number(box.height.toFixed(1));
    if (
      element.style.visibility === "hidden" ||
      Math.abs(Number.parseFloat(element.style.left || "0") - left) >= 0.6 ||
      Math.abs(Number.parseFloat(element.style.top || "0") - top) >= 0.6 ||
      Math.abs(Number.parseFloat(element.style.width || "0") - w) >= 0.6 ||
      Math.abs(Number.parseFloat(element.style.height || "0") - h) >= 0.6
    ) {
      element.style.visibility = "";
      element.style.left = `${left}px`;
      element.style.top = `${top}px`;
      element.style.width = `${w}px`;
      element.style.height = `${h}px`;
      element.style.transform = "none";
    }
  }

  function resize(aspect: number) {
    viewAspect = aspect;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }

  /** Snap to resting desk pose — used by showRoom / flight end (audit C3). */
  /** The idle tube's glow: 0 is switched off, 1 is the room's resting screen. The arrival wakes it. */
  function setScreenWake(amount: number) {
    screenMat.emissiveIntensity = 0.16 * amount;
  }

  function snapRest() {
    turn.yaw = turn.pitch = folded.yaw = folded.pitch = overview.yaw = overview.pitch = pending.yaw = pending.pitch = 0;
    poseStamp = "";
    focusKey = "rest";
    const restPose = poseFromShot("rest", null, null, null);
    focusDirector.snap(restPose);
    camera.position.copy(POSES.rest.position);
    look.copy(POSES.rest.look);
    goal.copy(POSES.rest.position);
    goalLook.copy(POSES.rest.look);
    goalFov = POSES.rest.fov;
    camera.fov = POSES.rest.fov;
    camera.near = 0.08;
    camera.far = 500;
    camera.up.set(0, 1, 0);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    frameReady = true;
  }

  function focusStatus() {
    return {
      ...focusDirector.status(),
      focusKey,
      roomYaw: folded.yaw + turn.yaw,
      roomPitch: folded.pitch + turn.pitch,
      looking: pending.yaw !== 0 || pending.pitch !== 0,
      frameReady,
    };
  }

  // ---- Lightmaps -------------------------------------------------------------------------------
  const lmMeshes: THREE.Mesh[] = [];
  const occluders: THREE.Mesh[] = [];
  scene.updateMatrixWorld(true);
  scene.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    const role = bakeRole(mesh);
    if (role === "lm") lmMeshes.push(mesh);
    else if (role === "occluder") occluders.push(mesh);
  });
  const layout = prepareCharts(lmMeshes, trackGeometry);
  const texelsPerMeter = packCharts(layout);
  assignLightmapUVs(layout);
  const liveMaterials = lmMeshes.map((mesh) => mesh.material);
  const houseParts = new Set(scene.children);

  /** What the bake is lit with. Unit strengths: the look below scales each layer at runtime. */
  const bakeLights: BakeLight[] = [
    { kind: "point", layer: "lamp", position: [lampX, bulbY, lampZ], color: LAMP_COLOR.toArray(), intensity: 1, radius: 0.045 },
    { kind: "point", layer: "lamp", position: ceilingLight.position.toArray(), color: LAMP_COLOR.toArray(), intensity: CEILING_RATIO, radius: 0.07 },
    {
      kind: "area",
      layer: "sky",
      portal: true,
      position: [(winX0 + winX1) / 2, (winY0 + winY1) / 2, wallZ - 0.05],
      normal: [0, 0, 1],
      width: winX1 - winX0,
      height: winY1 - winY0,
      color: [1, 1, 1],
      radiance: 0,
    },
  ];

  // The grade: how strongly each baked layer plays, and how bright the view outside is drawn.
  // Indoors the sky layer is pushed hard, the way a camera opens up for a room and lets the window
  // run bright; the view itself is drawn dimmer than that so the highlands stay readable.
  const mix = { sky: 5, lamp: 1.4, vista: 1.5 };
  const OUTDOOR_SKY = 1.5;
  let lightmaps: LightmapSet | null = null;
  let bakedOn = false;
  let bakedMaterials: (THREE.Material | THREE.Material[])[] = [];
  const vistaMat = vista.material as THREE.MeshBasicMaterial;
  const terrainMat = terrain.material as THREE.MeshBasicMaterial;

  /** 0 indoors, 1 outdoors: the arrival film stops the exposure down while it is outside the house. */
  let outdoors = 0;
  /** Only below the clouds: in space and in the cloud deck there is nothing for rain haze to sit on. */
  let hazy = false;
  /** 1 just under the cloud base, where the haze is thick enough to hide the land; 0 once clear of it. */
  let murk = 0;

  function applyLook() {
    const lit = bakedOn && lightmaps;
    if (lit && lightmaps) {
      const sky = THREE.MathUtils.lerp(mix.sky, OUTDOOR_SKY, outdoors);
      lightmaps.gain.value.set(Math.PI * lightmaps.ranges.sky * sky, Math.PI * lightmaps.ranges.lamp * mix.lamp);
    }
    lampLight.intensity = lit ? mix.lamp : 0.9;
    ceilingLight.intensity = CEILING_RATIO * (lit ? mix.lamp : 0.4);
    domeMat.emissiveIntensity = DOME_GLOW * (lit ? mix.lamp : 0.5);
    fallbackSky.intensity = lit ? 0 : 1.1;
    fallbackWindow.intensity = lit ? 0 : 1.4;
    const lampScale = lit ? mix.lamp : 0.5;
    shadeOuter.emissiveIntensity = SHADE_GLOW * lampScale;
    shadeInner.emissiveIntensity = LINING_GLOW * lampScale;
    bulbMat.emissiveIntensity = BULB_GLOW * lampScale;
    vistaMat.color.setScalar(mix.vista);
    // The meadow and the crowns are painted in their own daylight. The old sky multiply turned them grey-blue.
    terrainMat.color.setRGB(1.02, 1.0, 0.9);
    leafMat.color.setRGB(1.04, 1.02, 0.9);
    barkMat.color.copy(BARK);
    haze.density = hazy ? HAZE_DENSITY * outdoors * (1 + murk * 11) : 0;
    skyMurk.value = hazy ? murk : 0;
  }

  function setBakeEnabled(on: boolean) {
    if (!lightmaps) return false;
    bakedOn = on;
    lmMeshes.forEach((mesh, index) => {
      mesh.material = on ? bakedMaterials[index] : liveMaterials[index];
    });
    applyLook();
    return true;
  }

  async function loadLightmap() {
    if (lightmaps) return true;
    const set = await loadLightmaps(layout);
    if (!set) return false;
    lightmaps = set;
    const twin = createBakedMaterials(set, trackMaterial);
    bakedMaterials = liveMaterials.map((material) => (Array.isArray(material) ? material.map(twin) : twin(material)));
    setBakeEnabled(true);
    return true;
  }

  function setOutdoors(amount: number, belowClouds = false, cloudBase = 0) {
    const next = Math.max(0, Math.min(1, amount));
    const moved = next !== outdoors && (Math.abs(next - outdoors) >= 0.004 || next === 0 || next === 1);
    if (!moved && belowClouds === hazy && cloudBase === murk) return;
    if (moved) outdoors = next;
    hazy = belowClouds;
    murk = cloudBase;
    applyLook();
  }

  /** Audit / tuning: the haze colour, in linear light. */
  function setHazeColor(r: number, g: number, b: number) {
    haze.color.setRGB(r, g, b);
    return haze.color.toArray();
  }

  /** Audit / tuning: change the grade without a rebake. */
  function setLook(next: Partial<typeof mix>) {
    if (next.sky !== undefined) mix.sky = next.sky;
    if (next.lamp !== undefined) mix.lamp = next.lamp;
    if (next.vista !== undefined) mix.vista = next.vista;
    applyLook();
    return { ...mix };
  }

  /**
   * Photograph the room from the desk into a reflection map, so everything that moves or shines
   * picks up the same light the lightmaps hold. The lamp's own glow is left out because the live
   * spot already supplies it; the window is drawn as bright as the sky that lit the bake.
   */
  function captureEnvironment(renderer: THREE.WebGLRenderer) {
    const hidden: [THREE.Object3D, boolean][] = [];
    const show = (object: THREE.Object3D, on: boolean) => {
      hidden.push([object, object.visible]);
      object.visible = on;
    };
    for (const child of scene.children) {
      if (!houseParts.has(child)) show(child, false);
      else if (child.userData.landscape !== "flight" && !child.userData.spread) show(child, true);
    }
    show(bulb, false);
    show(lining, false);
    show(dome, false);
    show(skyDome, false);
    const background = scene.background;
    const previous = scene.environment;
    const shadeGlow = shadeOuter.emissiveIntensity;
    shadeOuter.emissiveIntensity = 0;
    scene.environment = null;
    const mist = haze.density;
    haze.density = 0;
    scene.background = SKY_COLOR.clone().multiplyScalar(mix.sky);
    vistaMat.color.setScalar(mix.sky * 2.2);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(scene, 0.01, 0.03, 60, {
      position: new THREE.Vector3(DESK_X - 0.12, DESK_SURFACE + 0.2, DESK_Z + 0.14),
    });
    pmrem.dispose();
    scene.background = background;
    haze.density = mist;
    shadeOuter.emissiveIntensity = shadeGlow;
    vistaMat.color.setScalar(mix.vista);
    hidden.reverse().forEach(([object, visible]) => {
      object.visible = visible;
    });
    scene.environment = target.texture;
    return { target, previous };
  }

  function exportBakeScene() {
    return buildBakeScene(layout, occluders, {
      lights: bakeLights,
      world: { color: SKY_COLOR.toArray(), strength: 1 },
      ground: { y: -0.08, color: [0.17, 0.17, 0.13] },
      texelsPerMeter,
    });
  }

  function bakeStatus() {
    return {
      loaded: Boolean(lightmaps),
      photosReady: photosPending === 0,
      enabled: bakedOn,
      meshes: lmMeshes.length,
      occluders: occluders.length,
      charts: layout.charts.length,
      texelsPerMeter,
      ranges: lightmaps?.ranges ?? null,
      look: { ...mix },
      lamp: lampLight.intensity,
    };
  }

  function journalStackStatus() {
    return {
      openIndex: journalStack.openIndex,
      records: journalStack.records.map((r) => ({ ...r })),
      assert: assertStackGaps(journalStack),
    };
  }

  function interruptJournals() {
    journalStack = interruptStack(journalStack);
    return journalStackStatus();
  }

  applyLook();

  function dispose() {
    lightmaps?.dispose();
    lightmaps = null;
    localBin.geometries.forEach((geometry) => geometry.dispose());
    localBin.materials.forEach((material) => material.dispose());
    localBin.textures.forEach((texture) => texture.dispose());
  }

  return {
    scene,
    camera,
    update,
    pick,
    nudgeGlobe,
    releaseGlobe,
    orbitRoom,
    turnView,
    nudgeView,
    loadLightmap,
    captureEnvironment,
    exportBakeScene,
    setLook,
    setOutdoors,
    setHazeColor,
    sweepFocus,
    caseClearance,
    setBakeEnabled,
    bakeStatus,
    journalStackStatus,
    interruptJournals,
    snapRest,
    setScreenWake,
    focusStatus,
    pageCorners,
    setReadSide,
    lookAhead,
    /** Audit: where every volume is. */
    readingStatus: () => ({
      open: (() => {
        const item = openVolume();
        return item ? (item.shelf ? `${item.shelf}:${item.index}` : `journal:${item.index}`) : null;
      })(),
      wide: spreadWide(),
      volumes: everyVolume().map((item) => ({
        id: item.shelf ? `${item.shelf}:${item.index}` : `journal:${item.index}`,
        phase: item.phase,
        slide: +item.slide.toFixed(3),
        trip: +item.trip.toFixed(3),
        opened: +item.opened.toFixed(3),
        closedShown: item.mesh.visible,
        openShown: item.spread.visible,
        at: item.mesh.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(4)),
        home: item.home.toArray().map((v) => +v.toFixed(4)),
        /** How far it is tipped from upright in its place (radians): a shelf book leaning into a gap. */
        tipped: +(2 * Math.acos(Math.min(1, Math.abs(item.mesh.quaternion.dot(item.homeQuat))))).toFixed(3),
      })),
    }),
    /** Audit: every solid in the room whose bounds the open book's bounds run into (there should be none). */
    spreadTouching: () => {
      const item = openVolume();
      if (!item) return null;
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3();
      const part = new THREE.Box3();
      item.spread.traverse((object) => {
        const mesh = object as THREE.Mesh;
        // The contact shadow is a picture of a shadow, not a thing.
        if (mesh.isMesh && (mesh.material as THREE.Material).type !== "MeshBasicMaterial") box.union(part.setFromObject(mesh));
      });
      const hits: string[] = [];
      for (const solid of routeSolids()) {
        const other = solid.box.clone().expandByScalar(-ROUTE_MARGIN);
        if (other.intersectsBox(box)) hits.push(solid.label);
      }
      for (const other of everyVolume()) {
        if (other !== item && other.mesh.visible && part.setFromObject(other.mesh).intersectsBox(box)) hits.push(other.shelf ? `${other.shelf}:${other.index}` : `journal:${other.index}`);
      }
      return { min: box.min.toArray().map((v) => +v.toFixed(4)), max: box.max.toArray().map((v) => +v.toFixed(4)), deskFront: DESK_Z + 0.26, hits };
    },
    pickBounds,
    screenCorners: (which: "tv" | "crt") => planeCorners(which === "tv" ? tvScreen : crtScreen),
    screenQuad,
    /** Audit: what last stood between the camera and a screen. */
    sightBlocker: () => (sightMemo.clear ? null : sightMemo.blockedBy),
    /** How wide the television's glass is drawn once the camera has settled on it, as a share of the view's width. */
    tvShare: () => {
      const { fillX, fillY } = tvFill();
      return Math.min(fillX, (fillY * (tvGlass.width / tvGlass.height)) / viewAspect);
    },
    contentVisible: () => focusDirector.contentVisible,
    fitCrt: (el: HTMLElement, canvas: HTMLCanvasElement) => fit(el, crtScreen, canvas, crtFit),
    resize,
    dispose,
  };
}

function latLon(lat: number, lon: number, radius: number) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  const sinPhi = Math.sin(phi);
  return new THREE.Vector3(-radius * Math.cos(theta) * sinPhi, radius * Math.cos(phi), radius * Math.sin(theta) * sinPhi);
}
