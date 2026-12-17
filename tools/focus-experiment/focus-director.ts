/**
 * Isolated FocusDirector — NOT wired into production study-room.
 * Single timeline drives position, look-at, and FOV.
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
  /** Cubic smoothstep ease (Felix-like). */
  ease?: (t: number) => number;
};

const defaultEase = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export const DEMO_POSES: Record<string, FocusPose> = {
  overview: { name: "overview", position: [0.04, 1.02, 0.28], look: [0.08, 0.92, -0.7], fov: 40 },
  crt: { name: "crt", position: [0.22, 0.87, 0.14], look: [0.22, 0.87, -0.54], fov: 30 },
  library: { name: "library", position: [0.68, 1.04, -0.2], look: [0.7, 1.02, -0.98], fov: 31 },
  reading: { name: "reading", position: [-0.16, 0.98, 0.06], look: [-0.2, 0.76, -0.44], fov: 28 },
  globe: { name: "globe", position: [-0.08, 1.02, 0.32], look: [-0.46, 0.94, -0.72], fov: 24 },
  tv: { name: "tv", position: [-0.2, 0.88, -0.06], look: [0.68, 0.72, -0.12], fov: 32 },
  desk: { name: "desk", position: [-0.12, 0.98, 0.1], look: [-0.16, 0.76, -0.5], fov: 32 },
};

export class FocusDirector {
  pose: FocusPose;
  settled = true;
  contentVisible = true;
  private from: FocusPose;
  private to: FocusPose;
  private t = 1;
  private duration: number;
  private reducedMotion: boolean;
  private ease: (t: number) => number;
  private generation = 0;

  constructor(start: FocusPose = DEMO_POSES.overview, opts: FocusDirectorOptions = {}) {
    this.pose = { ...start, position: [...start.position], look: [...start.look] };
    this.from = { ...this.pose, position: [...this.pose.position], look: [...this.pose.look] };
    this.to = { ...this.pose, position: [...this.pose.position], look: [...this.pose.look] };
    this.duration = opts.duration ?? 0.85;
    this.reducedMotion = Boolean(opts.reducedMotion);
    this.ease = opts.ease ?? defaultEase;
  }

  /** Interruptible go — cancels in-flight transition from the current sample. */
  go(target: FocusPose) {
    this.generation += 1;
    this.from = {
      name: this.pose.name,
      position: [...this.pose.position],
      look: [...this.pose.look],
      fov: this.pose.fov,
    };
    this.to = {
      name: target.name,
      position: [...target.position],
      look: [...target.look],
      fov: target.fov,
    };
    if (this.reducedMotion) {
      this.snap(this.to);
      return this.generation;
    }
    this.t = 0;
    this.settled = false;
    this.contentVisible = false;
    return this.generation;
  }

  cancel() {
    this.generation += 1;
    this.snap(this.pose);
  }

  /** Esc → stable overview. */
  escapeToOverview() {
    return this.go(DEMO_POSES.overview);
  }

  private snap(p: FocusPose) {
    this.pose = {
      name: p.name,
      position: [...p.position],
      look: [...p.look],
      fov: p.fov,
    };
    this.from = { ...this.pose, position: [...this.pose.position], look: [...this.pose.look] };
    this.to = { ...this.pose, position: [...this.pose.position], look: [...this.pose.look] };
    this.t = 1;
    this.settled = true;
    this.contentVisible = true;
  }

  tick(dt: number) {
    if (this.settled) return this.pose;
    this.t = Math.min(1, this.t + dt / this.duration);
    const e = this.ease(this.t);
    this.pose = {
      name: this.to.name,
      position: lerp3(this.from.position, this.to.position, e),
      look: lerp3(this.from.look, this.to.look, e),
      fov: lerp(this.from.fov, this.to.fov, e),
    };
    if (this.t >= 1) {
      this.snap(this.to); // hard snap — no residual subpixel drift
    } else if (this.t > 0.92) {
      this.contentVisible = true; // readable framing threshold
    }
    return this.pose;
  }
}
