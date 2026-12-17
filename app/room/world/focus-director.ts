/**
 * Production FocusDirector — single interruptible timeline for in-room camera.
 * Position, view direction and FOV share one eased t; settle snaps hard (no subpixel drift).
 *
 * Measured rules (tools/verify/focus-motion.mjs):
 * - The ease starts and ends with no acceleration, and its peak speed is 1.9 times the mean (the
 *   cubic it replaced peaked at 3 times).
 * - A move takes as long as its distance and its turn need to stay under a speed a seated person's
 *   head would move at; short hops stay quick.
 * - The view turns at a steady eased rate. Sliding the look-at point in a straight line swung the
 *   view past 400 degrees a second when the two targets lay on opposite sides of the camera.
 * - Interrupting a move carries its velocity into the next one instead of stopping dead for a frame.
 * - A move may be given a point to bend round (`via`): the camera then follows one smooth curve
 *   from where it is to where it is going, instead of a straight line through whatever is between.
 */

export type Vec3 = [number, number, number];

export type FocusPose = {
  name: string;
  position: Vec3;
  look: Vec3;
  fov: number;
};

export type FocusDirectorOptions = {
  duration?: number;
  reducedMotion?: boolean;
  ease?: (t: number) => number;
  /** Fraction of the timeline after which overlays may appear (default 0.92). */
  contentAt?: number;
};

const defaultEase = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
/** Peak slope of the ease above: peak speed = this x distance / duration. */
const EASE_PEAK = 1.875;
/** Metres a second and degrees a second the camera may reach at the middle of a move. */
const MAX_SPEED = 1.25;
const MAX_TURN = 135;
const MIN_SECONDS = 0.6;
const MAX_SECONDS = 1.7;
/** How long an interrupted move's momentum takes to die away. */
const CARRY_SECONDS = 0.5;

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function length3(a: Vec3) {
  return Math.hypot(a[0], a[1], a[2]);
}

function direction(p: FocusPose): { dir: Vec3; reach: number } {
  const d = sub3(p.look, p.position);
  const reach = length3(d) || 1;
  return { dir: [d[0] / reach, d[1] / reach, d[2] / reach], reach };
}

function angleBetween(a: Vec3, b: Vec3) {
  return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
}

/** Turn from one unit direction to another along the shortest arc. */
function slerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  const angle = angleBetween(a, b);
  if (angle < 1e-5) return lerp3(a, b, t);
  const sin = Math.sin(angle);
  if (sin < 1e-5) return lerp3(a, b, t);
  const wa = Math.sin((1 - t) * angle) / sin;
  const wb = Math.sin(t * angle) / sin;
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/** A point on the quadratic curve from a to b whose control point is c. */
export function curve3(a: Vec3, c: Vec3, b: Vec3, t: number): Vec3 {
  const u = 1 - t;
  return [
    u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
    u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
    u * u * a[2] + 2 * u * t * c[2] + t * t * b[2],
  ];
}

function clonePose(p: FocusPose): FocusPose {
  return {
    name: p.name,
    position: [p.position[0], p.position[1], p.position[2]],
    look: [p.look[0], p.look[1], p.look[2]],
    fov: p.fov,
  };
}

export function poseDistance(a: FocusPose, b: FocusPose) {
  const dx = a.position[0] - b.position[0];
  const dy = a.position[1] - b.position[1];
  const dz = a.position[2] - b.position[2];
  const lx = a.look[0] - b.look[0];
  const ly = a.look[1] - b.look[1];
  const lz = a.look[2] - b.look[2];
  return Math.hypot(dx, dy, dz) + Math.hypot(lx, ly, lz) * 0.35 + Math.abs(a.fov - b.fov) * 0.02;
}

export class FocusDirector {
  pose: FocusPose;
  settled = true;
  contentVisible = true;
  private from: FocusPose;
  private to: FocusPose;
  private t = 1;
  private duration: number;
  private tripDuration: number;
  private reducedMotion: boolean;
  private ease: (t: number) => number;
  private contentAt: number;
  private generation = 0;
  /** The control point of the curve the current move follows; null for a straight line. */
  private via: Vec3 | null = null;
  /** Velocity of the pose on the last tick (per second), and what was carried into the current move. */
  private velocity = { position: [0, 0, 0] as Vec3, look: [0, 0, 0] as Vec3, fov: 0 };
  private carry = { position: [0, 0, 0] as Vec3, look: [0, 0, 0] as Vec3, fov: 0 };

  constructor(start: FocusPose, opts: FocusDirectorOptions = {}) {
    this.pose = clonePose(start);
    this.from = clonePose(start);
    this.to = clonePose(start);
    this.duration = opts.duration ?? 0.85;
    this.tripDuration = this.duration;
    this.reducedMotion = Boolean(opts.reducedMotion);
    this.ease = opts.ease ?? defaultEase;
    this.contentAt = opts.contentAt ?? 0.92;
  }

  setReducedMotion(on: boolean) {
    this.reducedMotion = on;
  }

  /** Replace the sampled “from” with the live camera (orbit / mid-flight interrupt). */
  syncFrom(live: FocusPose) {
    this.pose = clonePose(live);
  }

  /**
   * Interruptible go — cancels any in-flight ease from the current sample.
   * `via` bends the path: it is the control point of a quadratic curve from here to the target.
   */
  go(target: FocusPose, opts: { duration?: number; via?: Vec3 | null } = {}) {
    const durationOverride = opts.duration;
    this.generation += 1;
    this.from = clonePose(this.pose);
    this.to = clonePose(target);
    this.via = opts.via ? [...opts.via] : null;
    if (this.reducedMotion) {
      this.snap(this.to);
      return this.generation;
    }
    const straight = length3(sub3(this.to.position, this.from.position));
    // A curve is longer than its chord and shorter than its two legs: their mean is close enough to set a pace by.
    const metres = this.via ? (straight + length3(sub3(this.via, this.from.position)) + length3(sub3(this.to.position, this.via))) / 2 : straight;
    const degrees = (angleBetween(direction(this.from).dir, direction(this.to).dir) * 180) / Math.PI;
    this.tripDuration =
      durationOverride ??
      Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, (EASE_PEAK * metres) / MAX_SPEED, (EASE_PEAK * degrees) / MAX_TURN));
    // Whatever the camera was doing when it was redirected, it keeps doing for a moment.
    this.carry = this.settled
      ? { position: [0, 0, 0], look: [0, 0, 0], fov: 0 }
      : { position: [...this.velocity.position] as Vec3, look: [...this.velocity.look] as Vec3, fov: this.velocity.fov };
    this.t = 0;
    this.settled = false;
    this.contentVisible = false;
    return this.generation;
  }

  cancel() {
    this.generation += 1;
    this.snap(this.pose);
  }

  snap(p: FocusPose) {
    this.pose = clonePose(p);
    this.from = clonePose(p);
    this.to = clonePose(p);
    this.via = null;
    this.t = 1;
    this.settled = true;
    this.contentVisible = true;
    this.velocity = { position: [0, 0, 0], look: [0, 0, 0], fov: 0 };
  }

  tick(dt: number) {
    if (this.settled) return this.pose;
    const before = this.pose;
    this.t = Math.min(1, this.t + dt / Math.max(1e-4, this.tripDuration));
    const e = this.ease(this.t);
    const position = this.via ? curve3(this.from.position, this.via, this.to.position, e) : lerp3(this.from.position, this.to.position, e);
    const a = direction(this.from);
    const b = direction(this.to);
    const dir = slerp3(a.dir, b.dir, e);
    const reach = lerp(a.reach, b.reach, e);
    const look: Vec3 = [position[0] + dir[0] * reach, position[1] + dir[1] * reach, position[2] + dir[2] * reach];
    let fov = lerp(this.from.fov, this.to.fov, e);
    // Momentum from an interrupted move: starts at the old velocity and has gone, with no slope, by
    // the end of its window. s(1 - s)^2 has slope 1 at 0 and value and slope 0 at 1.
    const window = Math.min(CARRY_SECONDS, this.tripDuration);
    const s = (this.t * this.tripDuration) / window;
    if (s < 1) {
      const k = s * (1 - s) * (1 - s) * window;
      for (let i = 0; i < 3; i += 1) {
        position[i] += this.carry.position[i] * k;
        look[i] += this.carry.look[i] * k;
      }
      fov += this.carry.fov * k;
    }
    this.pose = { name: this.to.name, position, look, fov };
    if (dt > 0) {
      this.velocity = {
        position: [(position[0] - before.position[0]) / dt, (position[1] - before.position[1]) / dt, (position[2] - before.position[2]) / dt],
        look: [(look[0] - before.look[0]) / dt, (look[1] - before.look[1]) / dt, (look[2] - before.look[2]) / dt],
        fov: (fov - before.fov) / dt,
      };
    }
    if (this.t >= 1) {
      this.snap(this.to);
    } else if (this.t >= this.contentAt) {
      this.contentVisible = true;
    }
    return this.pose;
  }

  status() {
    return {
      name: this.pose.name,
      settled: this.settled,
      contentVisible: this.contentVisible,
      t: this.t,
      generation: this.generation,
    };
  }
}
