export type Quality = "auto" | "hifi" | "lite";

export type ViewDecision = {
  view: "room" | "static";
  /** Why the static study was chosen, in words a visitor can read. Null when they asked for it. */
  reason: string | null;
  /** False only when the browser has no WebGL 2 at all: the room cannot be drawn. */
  canTry: boolean;
};

const VIEW_KEY = "room.view";
const QUALITY_KEY = "room.quality";
const SOFTWARE = /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render/i;

function read(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {}
}

function release(gl: WebGL2RenderingContext | null) {
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
}

/** One look at the graphics before the room is built: no WebGL 2, a software renderer, or a browser that says 3D will be slow. */
export function probeGpu() {
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return { webgl2: false, software: false, caveat: false, renderer: "" };
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  release(gl);
  const strict = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  const caveat = !strict;
  release(strict);
  return { webgl2: true, software: SOFTWARE.test(renderer), caveat, renderer };
}

export function decideView(): ViewDecision {
  const params = new URLSearchParams(window.location.search);
  const room: ViewDecision = { view: "room", reason: null, canTry: true };
  if (params.has("room")) {
    write(VIEW_KEY, "room");
    return room;
  }
  if (params.has("plain") || params.get("view") === "static") return { view: "static", reason: null, canTry: true };
  const gpu = probeGpu();
  if (!gpu.webgl2) return { view: "static", reason: "This browser cannot draw WebGL 2, which the room needs.", canTry: false };
  if (read(VIEW_KEY) === "room" || navigator.webdriver) return room;
  if (gpu.software) return { view: "static", reason: "This device is drawing 3D in software, without a graphics card, so the room would stutter.", canTry: true };
  if (gpu.caveat) return { view: "static", reason: "This browser warned that 3D graphics would run slowly here.", canTry: true };
  return room;
}

export function rememberRoom() {
  write(VIEW_KEY, "room");
}

export function readQuality(): Quality {
  const value = read(QUALITY_KEY);
  return value === "hifi" || value === "lite" ? value : "auto";
}

export function writeQuality(quality: Quality) {
  write(QUALITY_KEY, quality === "auto" ? null : quality);
}

export const qualityLabel: Record<Quality, string> = { auto: "Auto", hifi: "High", lite: "Lite" };
