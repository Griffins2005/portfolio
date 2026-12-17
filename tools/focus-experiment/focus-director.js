/** ESM build of focus-director.ts for the static experiment page. */

const defaultEase = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const DEMO_POSES = {
  overview: { name: "overview", position: [0.04, 1.02, 0.28], look: [0.08, 0.92, -0.7], fov: 40 },
  crt: { name: "crt", position: [0.22, 0.87, 0.14], look: [0.22, 0.87, -0.54], fov: 30 },
  library: { name: "library", position: [0.68, 1.04, -0.2], look: [0.7, 1.02, -0.98], fov: 31 },
  reading: { name: "reading", position: [-0.16, 0.98, 0.06], look: [-0.2, 0.76, -0.44], fov: 28 },
  globe: { name: "globe", position: [-0.08, 1.02, 0.32], look: [-0.46, 0.94, -0.72], fov: 24 },
  tv: { name: "tv", position: [-0.2, 0.88, -0.06], look: [0.68, 0.72, -0.12], fov: 32 },
  desk: { name: "desk", position: [-0.12, 0.98, 0.1], look: [-0.16, 0.76, -0.5], fov: 32 },
};

export class FocusDirector {
  constructor(start = DEMO_POSES.overview, opts = {}) {
    this.pose = structuredClone(start);
    this.from = structuredClone(this.pose);
    this.to = structuredClone(this.pose);
    this.t = 1;
    this.settled = true;
    this.contentVisible = true;
    this.duration = opts.duration ?? 0.85;
    this.reducedMotion = Boolean(opts.reducedMotion);
    this.ease = opts.ease ?? defaultEase;
    this.generation = 0;
  }

  go(target) {
    this.generation += 1;
    this.from = structuredClone(this.pose);
    this.to = structuredClone(target);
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

  escapeToOverview() {
    return this.go(DEMO_POSES.overview);
  }

  snap(p) {
    this.pose = structuredClone(p);
    this.from = structuredClone(p);
    this.to = structuredClone(p);
    this.t = 1;
    this.settled = true;
    this.contentVisible = true;
  }

  tick(dt) {
    if (this.settled) return this.pose;
    this.t = Math.min(1, this.t + dt / this.duration);
    const e = this.ease(this.t);
    this.pose = {
      name: this.to.name,
      position: lerp3(this.from.position, this.to.position, e),
      look: lerp3(this.from.look, this.to.look, e),
      fov: lerp(this.from.fov, this.to.fov, e),
    };
    if (this.t >= 1) this.snap(this.to);
    else if (this.t > 0.92) this.contentVisible = true;
    return this.pose;
  }
}
