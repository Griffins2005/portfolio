import * as THREE from "three";

type Track = (texture: THREE.Texture, colorSpace?: THREE.ColorSpace) => THREE.Texture;

function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  const ctx = element.getContext("2d");
  if (!ctx) throw new Error("canvas");
  return { element, ctx };
}

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function noise(x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0);
  const b = hash(x0 + 1, y0);
  const c = hash(x0, y0 + 1);
  const d = hash(x0 + 1, y0 + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm(x: number, y: number) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let i = 0; i < 5; i += 1) {
    value += amplitude * noise(x * frequency, y * frequency);
    frequency *= 2.02;
    amplitude *= 0.5;
  }
  return value;
}

function heightToNormal(source: Uint8ClampedArray, width: number, height: number, strength: number) {
  const { element, ctx } = canvas(width, height);
  const image = ctx.createImageData(width, height);
  const sample = (x: number, y: number) => source[((y * width + x) * 4)] / 255;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const left = sample((x + width - 1) % width, y);
      const right = sample((x + 1) % width, y);
      const up = sample(x, (y + height - 1) % height);
      const down = sample(x, (y + 1) % height);
      const dx = (left - right) * strength;
      const dy = (up - down) * strength;
      const length = Math.hypot(dx, dy, 1);
      const index = (y * width + x) * 4;
      image.data[index] = (dx / length * 0.5 + 0.5) * 255;
      image.data[index + 1] = (dy / length * 0.5 + 0.5) * 255;
      image.data[index + 2] = (1 / length * 0.5 + 0.5) * 255;
      image.data[index + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return element;
}

function textured(track: Track, colorCanvas: HTMLCanvasElement, height: Uint8ClampedArray, strength: number, repeat: [number, number]) {
  const width = colorCanvas.width;
  const map = track(new THREE.CanvasTexture(colorCanvas));
  const normal = track(new THREE.CanvasTexture(heightToNormal(height, width, colorCanvas.height, strength)), THREE.NoColorSpace);
  const roughCanvas = canvas(width, colorCanvas.height);
  const roughImage = roughCanvas.ctx.createImageData(width, colorCanvas.height);
  for (let i = 0; i < height.length; i += 4) {
    const shade = 210 - height[i] * 0.35;
    roughImage.data[i] = shade;
    roughImage.data[i + 1] = shade;
    roughImage.data[i + 2] = shade;
    roughImage.data[i + 3] = 255;
  }
  roughCanvas.ctx.putImageData(roughImage, 0, 0);
  const roughness = track(new THREE.CanvasTexture(roughCanvas.element), THREE.NoColorSpace);
  for (const texture of [map, normal, roughness]) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  return { map, normalMap: normal, roughnessMap: roughness };
}

export function createSurfaces(track: Track) {
  function finish(maps: { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture }, params: THREE.MeshStandardMaterialParameters) {
    const material = new THREE.MeshStandardMaterial({
      ...maps,
      roughness: 0.8,
      metalness: 0,
      ...params,
    });
    material.normalScale.set(params.metalness && Number(params.metalness) > 0.2 ? 0.35 : 0.7, 0.7);
    return material;
  }

  function timber(base: [number, number, number], grain: [number, number, number], repeat: [number, number]) {
    const size = 512;
    const { element, ctx } = canvas(size, size);
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const ring = fbm(x * 0.01, y * 0.045);
        const streak = noise(x * 0.004, y * 0.2);
        const pore = noise(x * 0.35, y * 0.35);
        const seam = Math.abs((x % 128) - 2) < 2 ? 0.52 : 1;
        const mix = Math.min(1, Math.max(0, ring * 0.62 + streak * 0.28 + pore * 0.1));
        // Soft baked-AO feel: darken plank edges and seams (Felix-style irradiance proxy).
        const edge = Math.min(x % 128, 128 - (x % 128)) / 64;
        const ao = 0.78 + 0.22 * Math.min(1, edge);
        const index = (y * size + x) * 4;
        image.data[index] = (base[0] + (grain[0] - base[0]) * mix) * seam * ao;
        image.data[index + 1] = (base[1] + (grain[1] - base[1]) * mix) * seam * ao;
        image.data[index + 2] = (base[2] + (grain[2] - base[2]) * mix) * seam * ao;
        image.data[index + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return finish(textured(track, element, image.data, 4.1, repeat), { roughness: 0.58, metalness: 0.05 });
  }

  function plaster(color: [number, number, number], repeat: [number, number], size = 512) {
    const { element, ctx } = canvas(size, size);
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const blot = fbm(x * 0.012, y * 0.012);
        const grit = noise(x * 0.15, y * 0.15);
        const shade = 0.82 + blot * 0.22 + (grit - 0.5) * 0.06;
        const index = (y * size + x) * 4;
        image.data[index] = color[0] * shade;
        image.data[index + 1] = color[1] * shade;
        image.data[index + 2] = color[2] * shade;
        image.data[index + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return finish(textured(track, element, image.data, 2.4, repeat), { roughness: 0.9, metalness: 0 });
  }

  function leather(hex: string) {
    const value = Number.parseInt(hex.slice(1), 16);
    const color: [number, number, number] = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
    return plaster(color, [1, 1], 128);
  }

  return { timber, plaster, leather };
}
