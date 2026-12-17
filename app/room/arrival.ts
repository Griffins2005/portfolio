import africaJson from "@/lib/geo-africa.json";
import kenyaJson from "@/lib/geo-kenya.json";
import { ease, fillRing, project, strokeRing, type Ring } from "./globe";

const africa = africaJson as unknown as Record<string, Ring[]>;
const kenyaGeo = kenyaJson as unknown as {
  kenya: Ring;
  arcs: Ring[];
  uasin: Ring;
};

const DURATION = 9600;

export type ArrivalNodes = {
  viewport: HTMLElement;
  canvas: HTMLCanvasElement;
  fx: HTMLCanvasElement;
  clouds: HTMLElement;
  plate: HTMLElement;
  progress: HTMLElement;
};

type Star = { x: number; y: number; r: number };

function resize(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, viewport: HTMLElement) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const nextW = Math.max(1, Math.round(width * ratio));
  const nextH = Math.max(1, Math.round(height * ratio));
  if (canvas.width !== nextW || canvas.height !== nextH) {
    canvas.width = nextW;
    canvas.height = nextH;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  return { width, height };
}

function camera(plate: HTMLElement, viewport: HTMLElement, x: number, y: number, scale: number) {
  const w = plate.clientWidth;
  const h = plate.clientHeight;
  const vw = viewport.clientWidth;
  const vh = viewport.clientHeight;
  const dx = vw / 2 - vw / 2 - (x - 0.5) * w * scale;
  const dy = vh / 2 - vh / 2 - (y - 0.5) * h * scale;
  plate.style.transform = `translate(-50%, -50%) translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale})`;
}

function drawSolar(ctx: CanvasRenderingContext2D, w: number, h: number, seconds: number) {
  const progress = ease(seconds / 2.45);
  const fade = 1 - ease((seconds - 1.95) / 0.55);
  ctx.save();
  ctx.globalAlpha = Math.max(0, fade);
  const sunX = w * 0.18;
  const sunY = h * 0.56;
  const min = Math.min(w, h);
  const orbits = [0.12, 0.19, 0.28, 0.4, 0.54].map((unit) => ({
    rx: min * unit,
    ry: min * unit * 0.42,
  }));
  ctx.strokeStyle = "rgba(186, 205, 229, 0.22)";
  ctx.lineWidth = 1.3;
  for (const orbit of orbits) {
    ctx.beginPath();
    ctx.ellipse(sunX, sunY, orbit.rx, orbit.ry, -0.18, 0, Math.PI * 2);
    ctx.stroke();
  }
  const planets = [
    { orbit: 0, ang: -0.55, size: 5.5, color: "#c3b5a6" },
    { orbit: 1, ang: -0.44, size: 7.6, color: "#d8ba83" },
    { orbit: 2, ang: -0.36, size: 10.2, color: "#6ba9d0", earth: true },
    { orbit: 3, ang: -0.27, size: 8.3, color: "#b86e58" },
    { orbit: 4, ang: -0.18, size: 16, color: "#d4b493" },
  ];
  const at = (index: number) => {
    const orbit = orbits[planets[index].orbit];
    const ang = planets[index].ang;
    return {
      x: sunX + orbit.rx * Math.cos(ang),
      y: sunY + orbit.ry * Math.sin(ang),
    };
  };
  for (const planet of planets) {
    const orbit = orbits[planet.orbit];
    const x = sunX + orbit.rx * Math.cos(planet.ang);
    const y = sunY + orbit.ry * Math.sin(planet.ang);
    const body = ctx.createRadialGradient(x - planet.size * 0.3, y - planet.size * 0.3, 1, x, y, planet.size * 1.2);
    body.addColorStop(0, "rgba(255,255,255,0.9)");
    body.addColorStop(0.42, planet.color);
    body.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, planet.size, 0, Math.PI * 2);
    ctx.fill();
    if (planet.earth) {
      ctx.strokeStyle = "rgba(190, 235, 255, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, planet.size + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const sunR = min * 0.11;
  const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.08, sunX, sunY, sunR * 2.8);
  glow.addColorStop(0, "#fff7ce");
  glow.addColorStop(0.22, "#ffd26a");
  glow.addColorStop(0.5, "rgba(243, 138, 29, 0.55)");
  glow.addColorStop(1, "rgba(239, 107, 11, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.8, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(sunX - sunR * 0.25, sunY - sunR * 0.25, 1, sunX, sunY, sunR);
  core.addColorStop(0, "#fffce8");
  core.addColorStop(0.45, "#ffdb8b");
  core.addColorStop(1, "#eb7a18");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  const earth = at(2);
  const p0 = { x: sunX + sunR * 0.72, y: sunY - sunR * 0.08 };
  const p1 = { x: w * 0.34, y: h * 0.42 };
  const p2 = { x: w * 0.52, y: h * 0.4 };
  const samples: { x: number; y: number }[] = [];
  for (let i = 0; i <= 80; i += 1) {
    const t = i / 80;
    const u = 1 - t;
    samples.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * earth.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * earth.y,
    });
  }
  const count = Math.max(2, Math.floor(samples.length * progress));
  ctx.strokeStyle = "rgba(255, 226, 162, 0.18)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  samples.forEach((point, index) => (index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 243, 196, 0.9)";
  ctx.lineWidth = 3.4;
  ctx.shadowColor = "rgba(255, 220, 137, 0.85)";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  samples.slice(0, count).forEach((point, index) => (index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
  ctx.stroke();
  const head = samples[Math.min(samples.length - 1, count - 1)];
  const headGlow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 18);
  headGlow.addColorStop(0, "#fffde8");
  headGlow.addColorStop(0.3, "#ffeab5");
  headGlow.addColorStop(1, "rgba(255,214,120,0)");
  ctx.fillStyle = headGlow;
  ctx.beginPath();
  ctx.arc(head.x, head.y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return head;
}

function drawEarth(ctx: CanvasRenderingContext2D, w: number, h: number, seconds: number) {
  const min = Math.min(w, h);
  const cx = w * 0.5;
  const cy = h * 0.51;
  const kenya = ease((seconds - 4.16) / 1.3);
  const county = ease((seconds - 5.65) / 0.98);
  const approach = ease((seconds - 2.0) / 2.6);
  const radius = min * (0.1 + 0.28 * approach + 2.6 * kenya * kenya + 7.2 * county * county);
  const yaw = 18 + 17.3 * ease((seconds - 2.1) / 2.35);
  const tilt = 11 - 10.4 * ease((seconds - 2.4) / 2.4);
  const opacity = ease((seconds - 1.92) / 0.56) * (1 - ease((seconds - 7.05) / 0.48));
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  const sea = ctx.createRadialGradient(cx - radius * 0.25, cy - radius * 0.28, 0, cx, cy, radius * 1.05);
  sea.addColorStop(0, "#8ec6da");
  sea.addColorStop(0.4, "#3a7c9c");
  sea.addColorStop(0.78, "#143854");
  sea.addColorStop(1, "#071627");
  ctx.fillStyle = sea;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  for (const rings of Object.values(africa)) {
    for (const ring of rings) {
      fillRing(ctx, ring, yaw, tilt, cx, cy, radius, "#678663", "rgba(214,231,209,0.35)", Math.max(0.6, Math.min(2.4, radius * 0.0014)));
    }
  }

  if (kenya > 0.08) {
    ctx.save();
    ctx.globalAlpha = ease((kenya - 0.08) / 0.7);
    for (const arc of kenyaGeo.arcs) {
      strokeRing(ctx, arc, yaw, tilt, cx, cy, radius, "rgba(255,249,224,0.88)", Math.max(0.8, Math.min(2.6, radius * 0.0018)));
    }
    ctx.restore();
  }

  strokeRing(ctx, kenyaGeo.kenya, yaw, tilt, cx, cy, radius, `rgba(255,231,145,${0.35 + 0.55 * kenya})`, Math.max(1.2, Math.min(5, radius * 0.004)));

  if (county > 0.02) {
    fillRing(
      ctx,
      kenyaGeo.uasin,
      yaw,
      tilt,
      cx,
      cy,
      radius,
      `rgba(243, 191, 79, ${0.28 + 0.4 * county})`,
      "#ffda88",
      Math.max(1.5, Math.min(5, radius * 0.0035)),
    );
  }

  const target = project(0.6, 35.03, yaw, tilt, cx, cy, radius);
  if (target.depth > 0 && county > 0.08) {
    const mark = Math.max(3.5, Math.min(8, 3.5 + radius * 0.001));
    ctx.shadowColor = "#ffe4a5";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#fff8d6";
    ctx.beginPath();
    ctx.arc(target.x, target.y, mark, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  const veil = ctx.createRadialGradient(cx - radius * 0.28, cy - radius * 0.34, radius * 0.05, cx, cy, radius * 1.05);
  veil.addColorStop(0, "rgba(255,255,255,0.14)");
  veil.addColorStop(0.5, "rgba(255,255,255,0)");
  veil.addColorStop(1, "rgba(0, 10, 28, 0.72)");
  ctx.fillStyle = veil;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();

  ctx.strokeStyle = `rgba(139, 210, 238, ${0.2 * (1 - kenya)})`;
  ctx.lineWidth = Math.max(1, Math.min(3, radius * 0.006));
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  if (kenya > 0.2 && opacity > 0.4) {
    ctx.fillStyle = "rgba(236,243,235,0.9)";
    ctx.font = `600 ${Math.max(13, Math.min(20, w * 0.014))}px ui-sans-serif, system-ui`;
    ctx.fillText(county > 0.25 ? "Uasin Gishu · western highland" : "Kenya · 47 counties", w * 0.05, h * 0.1);
  }
  if (target.depth > 0 && county > 0.2) return { x: target.x, y: target.y };
  return { x: cx, y: cy };
}

function paintRay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  trail: { x: number; y: number }[],
  seconds: number,
) {
  ctx.clearRect(0, 0, w, h);
  const head = trail[trail.length - 1];
  if (!head || seconds < 0.25 || seconds > 9.45) return;
  const alpha = ease((seconds - 0.2) / 0.35) * (1 - ease((seconds - 9.05) / 0.35));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  for (let i = 1; i < trail.length; i += 1) {
    const a = trail[i - 1];
    const b = trail[i];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineWidth = 1.5 + (i / trail.length) * 5;
    ctx.strokeStyle = `rgba(255, 220, 150, ${0.08 + (i / trail.length) * 0.75})`;
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 26);
  glow.addColorStop(0, "rgba(255,252,240,0.95)");
  glow.addColorStop(0.2, "rgba(255,236,190,0.8)");
  glow.addColorStop(1, "rgba(255,200,120,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(head.x, head.y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function playArrival(nodes: ArrivalNodes, onDone: () => void) {
  const scene = nodes.canvas.getContext("2d");
  const fx = nodes.fx.getContext("2d");
  if (!scene || !fx) {
    onDone();
    return () => {};
  }
  const stars: Star[] = Array.from({ length: 90 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.4 + 0.3,
  }));
  let frame = 0;
  let stopped = false;
  const started = performance.now();
  const trail: { x: number; y: number }[] = [];

  const finish = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    onDone();
  };

  const tick = (now: number) => {
    if (stopped) return;
    const seconds = Math.min(1, (now - started) / DURATION) * 9.6;
    const { width, height } = resize(nodes.canvas, scene, nodes.viewport);
    resize(nodes.fx, fx, nodes.viewport);
    scene.clearRect(0, 0, width, height);
    const space = scene.createRadialGradient(width * 0.5, height * 0.45, 0, width * 0.5, height * 0.5, Math.max(width, height));
    space.addColorStop(0, "#172335");
    space.addColorStop(0.45, "#080e1b");
    space.addColorStop(1, "#020306");
    scene.fillStyle = space;
    scene.fillRect(0, 0, width, height);
    const starAlpha = 1 - ease((seconds - 6.5) / 1.2);
    for (const star of stars) {
      scene.fillStyle = `rgba(255,255,255,${(0.25 + star.r * 0.2) * starAlpha})`;
      scene.beginPath();
      scene.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
      scene.fill();
    }

    let head: { x: number; y: number } | null = null;
    if (seconds < 2.6) head = drawSolar(scene, width, height, seconds);
    if (seconds >= 1.9 && seconds < 7.7) head = drawEarth(scene, width, height, seconds);

    const cloudIn = ease((seconds - 6.85) / 0.55);
    const cloudOut = 1 - ease((seconds - 8.05) / 0.7);
    nodes.clouds.style.opacity = String(Math.max(0, cloudIn * cloudOut));
    nodes.clouds.style.transform = `scale(${(1.08 + 0.45 * ease((seconds - 6.9) / 1.3)).toFixed(3)})`;

    const enter = ease((seconds - 7.55) / 1.9);
    nodes.plate.style.opacity = String(ease((seconds - 7.45) / 0.45));
    const focusX = 0.17 + (0.5 - 0.17) * enter;
    const focusY = 0.29 + (0.5 - 0.29) * enter;
    const scale = 4.4 - 3.4 * enter;
    camera(nodes.plate, nodes.viewport, focusX, focusY, scale);

    let crt: { x: number; y: number } | null = null;
    if (seconds > 7.5) {
      const rect = nodes.plate.getBoundingClientRect();
      const origin = nodes.viewport.getBoundingClientRect();
      const along = ease((seconds - 7.7) / 1.4);
      const ix = 0.17 + (0.15 - 0.17) * along;
      const iy = 0.32 + (0.64 - 0.32) * along;
      head = { x: rect.left - origin.left + rect.width * ix, y: rect.top - origin.top + rect.height * iy };
      crt = {
        x: rect.left - origin.left + rect.width * 0.15,
        y: rect.top - origin.top + rect.height * 0.64,
      };
    }
    if (head) {
      const last = trail[trail.length - 1];
      if (!last || Math.hypot(last.x - head.x, last.y - head.y) > 1) trail.push(head);
      if (trail.length > 36) trail.shift();
    }
    paintRay(fx, width, height, trail, seconds);
    if (crt && seconds > 8.9) {
      const pulse = ease((seconds - 8.9) / 0.25) * (1 - ease((seconds - 9.25) / 0.3));
      const lamp = fx.createRadialGradient(crt.x, crt.y, 0, crt.x, crt.y, 90);
      lamp.addColorStop(0, `rgba(255, 214, 140, ${0.4 * pulse})`);
      lamp.addColorStop(1, "rgba(255, 214, 140, 0)");
      fx.fillStyle = lamp;
      fx.beginPath();
      fx.arc(crt.x, crt.y, 90, 0, Math.PI * 2);
      fx.fill();
    }
    nodes.progress.style.width = `${((seconds / 9.6) * 100).toFixed(2)}%`;
    if (seconds >= 9.6) {
      finish();
      return;
    }
    frame = requestAnimationFrame(tick);
  };

  frame = requestAnimationFrame(tick);
  return finish;
}
