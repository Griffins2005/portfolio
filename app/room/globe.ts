export type Ring = number[][];
export type LatLon = { lat: number; lon: number };
export type Projected = { x: number; y: number; depth: number };

export function ease(amount: number) {
  const x = Math.max(0, Math.min(1, amount));
  return x * x * (3 - 2 * x);
}

export function project(
  lat: number,
  lon: number,
  azimuth: number,
  tilt: number,
  cx: number,
  cy: number,
  radius: number,
): Projected {
  const a = ((lon - azimuth) * Math.PI) / 180;
  const b = (lat * Math.PI) / 180;
  const c = (tilt * Math.PI) / 180;
  const depth = Math.sin(c) * Math.sin(b) + Math.cos(c) * Math.cos(b) * Math.cos(a);
  return {
    x: cx + radius * Math.cos(b) * Math.sin(a),
    y: cy - radius * (Math.cos(c) * Math.sin(b) - Math.sin(c) * Math.cos(b) * Math.cos(a)),
    depth,
  };
}

export function strokeRing(
  ctx: CanvasRenderingContext2D,
  ring: Ring,
  azimuth: number,
  tilt: number,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  width: number,
) {
  ctx.beginPath();
  let drawing = false;
  let visible = 0;
  for (const [lon, lat] of ring) {
    const point = project(lat, lon, azimuth, tilt, cx, cy, radius);
    if (point.depth > 0) {
      if (drawing) ctx.lineTo(point.x, point.y);
      else ctx.moveTo(point.x, point.y);
      drawing = true;
      visible += 1;
    } else {
      drawing = false;
    }
  }
  if (visible > 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

export function fillRing(
  ctx: CanvasRenderingContext2D,
  ring: Ring,
  azimuth: number,
  tilt: number,
  cx: number,
  cy: number,
  radius: number,
  fill: string,
  stroke: string,
  width: number,
) {
  ctx.beginPath();
  let drawing = false;
  let visible = 0;
  for (const [lon, lat] of ring) {
    const point = project(lat, lon, azimuth, tilt, cx, cy, radius);
    if (point.depth > 0) {
      if (drawing) ctx.lineTo(point.x, point.y);
      else ctx.moveTo(point.x, point.y);
      drawing = true;
      visible += 1;
    } else {
      drawing = false;
    }
  }
  if (visible > 2) {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

/** Coarse continents for the desk globe. Africa is drawn from real outlines instead. */
export const OTHER_LAND: Ring[] = [
  [
    [-168, 71],
    [-140, 70],
    [-125, 50],
    [-124, 40],
    [-118, 33],
    [-110, 24],
    [-97, 26],
    [-90, 29],
    [-81, 25],
    [-80, 31],
    [-76, 35],
    [-74, 40],
    [-70, 42],
    [-67, 45],
    [-70, 47],
    [-80, 47],
    [-90, 48],
    [-100, 50],
    [-115, 60],
    [-132, 72],
    [-156, 71],
    [-168, 71],
  ],
  [
    [-81, 12],
    [-68, 11],
    [-50, 0],
    [-39, -13],
    [-53, -34],
    [-73, -56],
    [-78, -20],
    [-81, 12],
  ],
  [
    [-11, 36],
    [-8, 52],
    [12, 58],
    [31, 71],
    [65, 71],
    [90, 59],
    [116, 52],
    [140, 54],
    [152, 33],
    [132, 10],
    [104, -5],
    [84, 10],
    [60, 26],
    [42, 42],
    [19, 35],
    [-11, 36],
  ],
  [
    [112, -10],
    [146, -10],
    [154, -25],
    [137, -40],
    [115, -33],
    [112, -10],
  ],
];

export type GlobeHit = { id: string; x: number; y: number };

export function drawDeskGlobe(
  ctx: CanvasRenderingContext2D,
  size: number,
  yaw: number,
  tilt: number,
  africa: Record<string, Ring[]>,
  pins: { id: string; lat: number; lon: number; lit: boolean }[],
): GlobeHit[] {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.4;
  ctx.clearRect(0, 0, size, size);

  const ocean = ctx.createRadialGradient(cx - radius * 0.34, cy - radius * 0.38, radius * 0.08, cx, cy, radius);
  ocean.addColorStop(0, "#b7d4d4");
  ocean.addColorStop(0.45, "#3d7382");
  ocean.addColorStop(1, "#102833");
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = ocean;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  ctx.strokeStyle = "rgba(183, 212, 202, 0.28)";
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    let drawing = false;
    for (let lon = -180; lon <= 180; lon += 4) {
      const point = project(lat, lon, yaw, tilt, cx, cy, radius);
      if (point.depth > 0) {
        if (drawing) ctx.lineTo(point.x, point.y);
        else ctx.moveTo(point.x, point.y);
        drawing = true;
      } else drawing = false;
    }
    ctx.stroke();
  }

  for (const ring of OTHER_LAND) {
    fillRing(ctx, ring, yaw, tilt, cx, cy, radius, "#6d8a62", "rgba(228, 220, 170, 0.35)", 1.2);
  }
  for (const rings of Object.values(africa)) {
    for (const ring of rings) {
      fillRing(ctx, ring, yaw, tilt, cx, cy, radius, "#5f7d52", "rgba(232, 224, 190, 0.28)", 0.8);
    }
  }

  const shade = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.35, radius * 0.1, cx, cy, radius);
  shade.addColorStop(0, "rgba(255,255,255,0.16)");
  shade.addColorStop(0.55, "rgba(255,255,255,0)");
  shade.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = shade;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();

  ctx.strokeStyle = "rgba(212, 184, 130, 0.85)";
  ctx.lineWidth = Math.max(3, size * 0.012);
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
  ctx.stroke();

  const hits: GlobeHit[] = [];
  for (const pin of pins) {
    const point = project(pin.lat, pin.lon, yaw, tilt, cx, cy, radius);
    if (point.depth <= 0.05) continue;
    hits.push({ id: pin.id, x: point.x, y: point.y });
    if (!pin.lit) continue;
    ctx.shadowColor = "#ffe0a0";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#fff1c9";
    ctx.beginPath();
    ctx.arc(point.x, point.y, Math.max(4, size * 0.014), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  return hits;
}
