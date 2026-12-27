import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Quality } from "./quality";
import { createRayFlight } from "./world/ray-flight";
import { createStudyRoom } from "./world/study-room";

export type Shot = "rest" | "window" | "computer" | "work" | "globe" | "phone" | "shelf" | "tv";
export type ShelfId = "projects" | "research" | "reading";

export type StudyPick =
  | { kind: "shot"; shot: Shot }
  | { kind: "book"; shelf: ShelfId; index: number }
  /** One shelf of the bookcase: its rail and its name plate. */
  | { kind: "row"; shelf: ShelfId }
  | { kind: "journal"; index: number }
  | { kind: "place"; id: string }
  /** The television's power button. */
  | { kind: "power" };

export type StudyHandle = {
  /** `row` is the one shelf of the bookcase to stand close to; without it the whole case is framed. */
  focus: (shot: Shot, section?: ShelfId, row?: ShelfId | null) => void;
  /** On a window too narrow for both pages of the open book: which page to look at. */
  readSide: (side: "verso" | "recto") => void;
  /** Turn the head back to straight ahead. False if it already is. */
  lookAhead: () => boolean;
  pullBook: (shelf: ShelfId | null, index: number | null) => void;
  pullJournal: (index: number | null) => void;
  playArrival: () => void;
  showRoom: () => void;
  dispose: () => void;
  /** Resolution and shadows. Antialiasing is chosen once, when the room is built. */
  setQuality: (quality: Quality) => void;
  /** Production-audit hooks only — not product UI. */
  audit: {
    setBakeEnabled: (on: boolean) => boolean;
    /** Everything Blender needs to bake the lightmaps (see tools/bake/bake-room.py). */
    exportBakeScene: () => string;
    /** Save the bake scene as a file: the manual route to the same JSON. */
    downloadBakeScene: () => void;
    /** Tune the grade live: layer strengths, exposure, tone mapping. */
    setLook: (next: { sky?: number; lamp?: number; vista?: number; exposure?: number; toneMapping?: "aces" | "agx" | "neutral" }) => unknown;
    bakeStatus: () => ReturnType<ReturnType<typeof createStudyRoom>["bakeStatus"]>;
    renderScale: () => { quality: Quality; ratio: number; cap: number; antialias: boolean; preserve: boolean };
    journalStackStatus: () => ReturnType<ReturnType<typeof createStudyRoom>["journalStackStatus"]>;
    interruptJournals: () => ReturnType<ReturnType<typeof createStudyRoom>["interruptJournals"]>;
    scrubFlight: (progress: number) => unknown;
    resumeFlight: () => void;
    setHazeColor: (r: number, g: number, b: number) => number[];
    sweepFocus: () => unknown;
    /** The bookcase against everything else in the room, by real bounds. */
    caseClearance: () => unknown;
    readPixel: (x: number, y: number) => number[];
    flightDiagnostics: () => unknown;
    cameraSample: () => {
      position: number[];
      look: number[];
      fov: number;
      near: number;
      far: number;
      exposure: number;
      clear: string;
    };
    focusStatus: () => ReturnType<ReturnType<typeof createStudyRoom>["focusStatus"]>;
    /** Move to a shot and run the room forward until the camera has settled, then draw it. */
    settle: (next: Shot, yaw?: number) => void;
    /** Every canvas-painted texture in the scene: its size, whether its 2D context survived, and its mean colour. */
    textureReport: () => { name: string; width: number; height: number; lost: boolean; mean: number }[];
    /** What a pointer at this spot of the canvas (-1..1 each way) would pick. */
    pickAt: (x: number, y: number) => StudyPick | null;
    /** Every clickable thing and the box it fills in the picture (fractions of the view). */
    pickBounds: () => ReturnType<ReturnType<typeof createStudyRoom>["pickBounds"]>;
    /** Where every volume is: in its place, drawn out, in the air, or on the desk and how far open. */
    readingStatus: () => ReturnType<ReturnType<typeof createStudyRoom>["readingStatus"]>;
    /** The open book's two pages as the camera sees them (null until it lies open). */
    pageCorners: () => ReturnType<ReturnType<typeof createStudyRoom>["pageCorners"]>;
    /** What the open book's bounds run into (nothing, if it lies clear). */
    spreadTouching: () => ReturnType<ReturnType<typeof createStudyRoom>["spreadTouching"]>;
    /** The glass of a screen as the camera sees it: four corners, clockwise from top-left, as fractions of the view. */
    screenCorners: (which: "tv" | "crt") => [number, number][] | null;
    /** What last stood between the camera and a screen, if anything did. */
    sightBlocker: () => string | null;
    /** Start the film held: nothing advances until filmStep is called. */
    filmBegin: () => void;
    /** Advance the held film by exactly dt seconds and draw that frame. */
    filmStep: (dt: number) => { done: boolean; progress: number; clearAir: boolean; approach: number; caption: string };
    /** Run the whole film at a fixed step without drawing: [t, progress, immersed, clearAir, caption, x, y, z] every 0.1 s. */
    filmTimeline: (dt?: number) => (number | string)[][];
    /** Restart the film, run it to this many seconds without drawing, then draw that frame. */
    filmSeek: (seconds: number) => void;
    /** Mean colour of the frame just drawn, whole and on a 4 x 3 grid (sRGB, 0-255). */
    frameStats: () => { mean: number[]; luma: number; cells: number[] };
    /**
     * Run the room's camera through a list of views at a fixed step, without drawing, and return
     * every frame as [x, y, z, dirX, dirY, dirZ, fov, settled]. A step shorter than its move interrupts it.
     */
    focusTrace: (steps: { shot: Shot; frames: number; book?: [ShelfId, number] }[], dt?: number) => number[][];
  };
};

export function mountStudy(
  canvas: HTMLCanvasElement,
  overlays: {
    crt: HTMLElement;
    tv: HTMLElement;
    veil: HTMLElement;
    plate: HTMLElement;
    caption: HTMLElement;
    progress: HTMLElement;
  },
  onPick: (pick: StudyPick) => void,
  onArrivalDone: () => void,
  options: { quality?: Quality } = {},
): StudyHandle {
  let alive = true;
  // Only the audit scripts read pixels back after the frame; visitors do not pay for a kept buffer.
  const preserve = navigator.webdriver || new URLSearchParams(window.location.search).has("audit");
  let quality: Quality = options.quality ?? "auto";
  const deviceRatio = window.devicePixelRatio || 1;
  const capFor = (q: Quality) => (q === "hifi" ? Math.min(deviceRatio, 2) : q === "lite" ? Math.min(deviceRatio, 1) : Math.min(deviceRatio, 1.5));
  let ratioCap = capFor(quality);
  let ratio = ratioCap;
  // A sharp screen hides jaggies already: past 1.5 device pixels Auto leaves multisampling to High.
  const antialias = quality === "hifi" || (quality === "auto" && deviceRatio < 1.5);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha: false, preserveDrawingBuffer: preserve, powerPreference: "high-performance" });
  renderer.setPixelRatio(ratio);
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // AgX keeps the lamp's hot spots and the window from clipping to flat white the way a camera would.
  const grade = { toneMapping: THREE.AgXToneMapping as THREE.ToneMapping, exposure: 1.0 };
  renderer.toneMapping = grade.toneMapping;
  renderer.toneMappingExposure = grade.exposure;
  renderer.shadowMap.enabled = quality !== "lite";
  // three r187+: PCFSoftShadowMap removed — PCF + higher maps + bias soften the contact.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // The lamp's shadow map is drawn again only on a frame after something that casts a shadow moved.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.setClearColor(0x6d7678, 1);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const studyRoom = createStudyRoom({ reducedMotion });
  const roomRoot = canvas.closest(".room");
  // Until the lightmaps arrive, reflections come from a generic studio; afterwards from the room itself.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  studyRoom.scene.environment = env;
  pmrem.dispose();
  let roomEnv: THREE.WebGLRenderTarget | null = null;
  function refreshEnvironment() {
    const previous = roomEnv;
    roomEnv = studyRoom.captureEnvironment(renderer).target;
    previous?.dispose();
  }
  void studyRoom.loadLightmap().then((ok) => {
    if (ok && alive) refreshEnvironment();
    // Build the film's shaders while the call is still ringing. Left to the moment of answering,
    // that work froze the first three quarters of a second of the film.
    const idle = (window as unknown as { requestIdleCallback?: (run: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
    const warm = () => {
      if (alive && mode === "idle") warmFilm();
    };
    if (idle) idle(warm, { timeout: 1500 });
    else setTimeout(warm, 300);
  });
  const rayFlight = createRayFlight(studyRoom.scene);
  // The planet photographs arrive off the main thread. Send each to the GPU as it lands, while the
  // call is still ringing, so the first frames of the flight are not the frames that upload them.
  void rayFlight.ready.then(() => {
    if (!alive) return;
    for (const texture of rayFlight.maps) {
      if (texture.image) renderer.initTexture(texture);
    }
  });

  let mode: "idle" | "arrival" | "room" = "idle";
  let shot: Shot = "rest";
  let shelfSection: ShelfId = "projects";
  let shelfRow: ShelfId | null = null;
  let arrivalDone = false;
  /** Audit only: keep the last scrubbed flight frame on screen. */
  let held = false;
  let pullShelf: ShelfId | null = null;
  let pullIndex: number | null = null;
  let pullJournalIndex: number | null = null;
  let last = performance.now();

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    if (width < 2 || height < 2) return;
    const aspect = width / Math.max(height, 1);
    studyRoom.resize(aspect);
    renderer.setSize(width, height, false);
  }
  resize();
  // Resizing empties the drawing buffer. Draw the room again in the same frame, with everything
  // that is laid over it, so a window being dragged never shows a blank or a picture off its glass.
  let live = false;
  const observer = new ResizeObserver(() => {
    resize();
    if (live && mode === "room") stepRoom(0);
  });
  observer.observe(canvas);

  let casters: THREE.Object3D[] = [];
  let castersAt = -Infinity;
  let casterPoses = new Float64Array(0);
  /** Whether anything that casts a shadow has moved, or shown or hidden, since the last call. */
  function castersMoved() {
    const now = performance.now();
    if (now - castersAt > 2000) {
      casters = [];
      studyRoom.scene.traverse((object) => {
        if (object.castShadow) casters.push(object);
      });
      castersAt = now;
      casterPoses = new Float64Array(casters.length * 17);
    }
    let moved = false;
    casters.forEach((object, index) => {
      const at = index * 17;
      const elements = object.matrixWorld.elements;
      for (let k = 0; k < 16; k += 1) {
        if (casterPoses[at + k] !== elements[k]) {
          casterPoses[at + k] = elements[k];
          moved = true;
        }
      }
      const shown = object.visible ? 1 : 2;
      if (casterPoses[at + 16] !== shown) {
        casterPoses[at + 16] = shown;
        moved = true;
      }
    });
    return moved;
  }

  function stepRoom(dt: number) {
    studyRoom.update(dt, shot, pullJournalIndex, pullShelf, pullIndex, shelfRow);
    renderer.toneMapping = grade.toneMapping;
    renderer.toneMappingExposure = grade.exposure;
    renderer.setClearColor(0x7a93a8, 1);
    renderer.render(studyRoom.scene, studyRoom.camera);
    // The world matrices are this frame's once it is drawn; a move shows in the next frame's shadow.
    if (renderer.shadowMap.enabled && castersMoved()) renderer.shadowMap.needsUpdate = true;
    const focusReady = studyRoom.contentVisible();
    if (roomRoot instanceof HTMLElement) {
      roomRoot.dataset.focusReady = focusReady ? "1" : "0";
    }
    placeBook();
    placeTv();
    // The terminal's text is laid square over the tube, once the camera has stopped in front of it.
    if (focusReady && shot === "computer") studyRoom.fitCrt(overlays.crt, canvas);
    else overlays.crt.style.visibility = "hidden";
  }

  /**
   * The one projective transform that carries a box of `boxW` by `boxH` CSS pixels, pinned at the
   * view's top-left corner, onto the four points where the camera sees a rectangle in the room
   * (clockwise from its top-left, as fractions of the view). Text laid out in the box then sits on
   * that rectangle exactly, in perspective, and the box's own edges are the rectangle's edges.
   */
  function quadMatrix(corners: [number, number][], width: number, height: number, boxW: number, boxH: number) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners.map(([x, y]) => [x * width, y * height]);
    // Unit square to quadrilateral (Heckbert), then scaled to the box's own pixels.
    const dx1 = x1 - x2;
    const dx2 = x3 - x2;
    const sx = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2;
    const dy2 = y3 - y2;
    const sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(den) < 1e-6) return null;
    const g = (sx * dy2 - dx2 * sy) / den;
    const h = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1;
    const b = x3 - x0 + h * x3;
    const d = y1 - y0 + g * y1;
    const e = y3 - y0 + h * y3;
    const m = [a / boxW, d / boxW, 0, g / boxW, b / boxH, e / boxH, 0, h / boxH, 0, 0, 1, 0, x0, y0, 0, 1];
    return `matrix3d(${m.map((v) => +v.toFixed(7)).join(",")})`;
  }

  // The television's picture is a page of its own, as many pixels wide as the glass is drawn once
  // the camera has settled on it (within what its layout is made for), and it is carried onto the
  // glass by the transform above on every frame the glass is in clear sight. Its edges are the
  // edges of the glass, so nothing on it can be anywhere else.
  const TV_GLASS = 0.6 / 0.338;
  let tvWide = 0;
  let tvShown = false;
  function placeTv() {
    const layer = overlays.tv;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const corners = shot === "tv" && width >= 2 && height >= 2 ? studyRoom.screenQuad("tv") : null;
    const wide = Math.round(Math.max(400, Math.min(960, studyRoom.tvShare() * width)) / 8) * 8;
    // The box is whole pixels on both sides. A fractional height rounds differently in layout than in
    // the transform, and once the glass is drawn larger than the box that fraction is more than a pixel.
    const tall = Math.round(wide / TV_GLASS);
    const matrix = corners ? quadMatrix(corners, width, height, wide, tall) : null;
    if (!matrix) {
      // Gone at once: a picture left fading where the glass used to be would be off the glass.
      if (tvShown) {
        tvShown = false;
        layer.dataset.on = "0";
      }
      return;
    }
    if (wide !== tvWide) {
      tvWide = wide;
      layer.style.width = `${wide}px`;
      layer.style.height = `${tall}px`;
    }
    layer.style.transform = matrix;
    if (!tvShown) {
      tvShown = true;
      layer.dataset.on = "1";
    }
  }

  // What is written in the open book is two pages of HTML, each laid out at this size and carried
  // onto its own page of the book on the desk. Until the book lies open and flat there is nothing to
  // carry them onto, and they are not drawn.
  const BOOK_PAGE = { width: 400, height: 427 };
  let bookStage: HTMLElement | null = null;
  let bookShown = false;
  function placeBook() {
    if (!bookStage || !bookStage.isConnected) {
      const found = roomRoot instanceof HTMLElement ? roomRoot.querySelector(".book-stage") : null;
      bookStage = found instanceof HTMLElement ? found : null;
      bookShown = false;
    }
    if (!bookStage) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const corners = width >= 2 && height >= 2 ? studyRoom.pageCorners() : null;
    const verso = corners ? quadMatrix(corners.verso, width, height, BOOK_PAGE.width, BOOK_PAGE.height) : null;
    const recto = corners ? quadMatrix(corners.recto, width, height, BOOK_PAGE.width, BOOK_PAGE.height) : null;
    if (!verso || !recto) {
      if (bookShown || bookStage.dataset.on !== "0") {
        bookShown = false;
        bookStage.dataset.on = "0";
      }
      return;
    }
    const pages = bookStage.querySelectorAll<HTMLElement>(".book-page");
    if (pages.length < 2) return;
    pages[0].style.transform = verso;
    pages[1].style.transform = recto;
    // The pages are laid out at one size and drawn at whatever size the book is in the picture. On a
    // small window the type is set larger on the page so that it is never small on the screen.
    const far = Math.hypot((corners!.recto[1][0] - corners!.recto[0][0]) * width, (corners!.recto[1][1] - corners!.recto[0][1]) * height) / BOOK_PAGE.width;
    const type = `${Math.round(Math.max(14, Math.min(24, 13.6 / Math.max(0.3, far))) * 2) / 2}px`;
    if (bookStage.style.getPropertyValue("--book-type") !== type) bookStage.style.setProperty("--book-type", type);
    const single = studyRoom.readingStatus().wide ? "0" : "1";
    if (bookStage.dataset.single !== single) bookStage.dataset.single = single;
    if (!bookShown) {
      bookShown = true;
      bookStage.dataset.on = "1";
    }
  }

  let drag: { x: number; y: number; moved: boolean; globe: boolean; id: number } | null = null;

  function ndc(event: PointerEvent) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      y: -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
      ok: bounds.width >= 2 && bounds.height >= 2,
    };
  }

  function isGlobe(pick: StudyPick | null) {
    return pick?.kind === "place" || (pick?.kind === "shot" && pick.shot === "globe");
  }

  function lookRate() {
    const height = Math.max(1, canvas.clientHeight);
    return (1.6 * 2 * Math.tan(THREE.MathUtils.degToRad(studyRoom.camera.fov) / 2)) / height;
  }

  // Arrow keys turn the head in the resting view; Enter or the space bar goes to whatever is in the
  // middle of the picture. In a focused view the arrows belong to what is in focus.
  function onLookKey(event: KeyboardEvent) {
    if (mode !== "room" || shot !== "rest" || event.metaKey || event.ctrlKey || event.altKey) return;
    // With a book open on the desk the arrows turn its pages.
    if (pullJournalIndex !== null || pullIndex !== null) return;
    const node = document.activeElement;
    const tag = node?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const step = event.shiftKey ? 0.09 : 0.26;
    if (event.key === "ArrowLeft") studyRoom.nudgeView(step, 0);
    else if (event.key === "ArrowRight") studyRoom.nudgeView(-step, 0);
    else if (event.key === "ArrowUp") studyRoom.nudgeView(0, step * 0.5);
    else if (event.key === "ArrowDown") studyRoom.nudgeView(0, -step * 0.5);
    else if (event.key === "Home") studyRoom.lookAhead();
    else if ((event.key === "Enter" || event.key === " ") && (!node || node === document.body || node === canvas)) {
      const pick = studyRoom.pick(0, 0);
      if (!pick) return;
      onPick(pick);
    } else return;
    event.preventDefault();
  }
  window.addEventListener("keydown", onLookKey);

  function onPointerDown(event: PointerEvent) {
    if (mode !== "room") return;
    const point = ndc(event);
    if (!point.ok) return;
    const pick = studyRoom.pick(point.x, point.y);
    drag = { x: event.clientX, y: event.clientY, moved: false, globe: isGlobe(pick), id: event.pointerId };
    // A pointer that has already gone (a tap that ended in the same task) cannot be captured, and need not be.
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {}
  }

  function onPointerMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    if (drag.globe) studyRoom.nudgeGlobe(dx * 0.008, dy * 0.004);
    // The picture follows the hand: drag it right and the view turns left, at the rate the lens
    // makes a point on the far wall keep up with the pointer (a little faster, so a wrist is enough).
    else studyRoom.turnView(dx * lookRate(), dy * lookRate());
    drag.x = event.clientX;
    drag.y = event.clientY;
  }

  function onPointerUp(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const spun = drag.moved;
    if (drag.globe) studyRoom.releaseGlobe();
    drag = null;
    if (spun || mode !== "room") return;
    const point = ndc(event);
    if (!point.ok) return;
    const pick = studyRoom.pick(point.x, point.y);
    if (pick) onPick(pick);
  }
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);

  function setCaption(text: string) {
    overlays.caption.textContent = text;
  }

  const plateWash = overlays.plate.parentElement?.querySelector(".room-plate-wash");

  function setWash(opacity: number) {
    if (plateWash instanceof HTMLElement) plateWash.style.opacity = opacity.toFixed(3);
  }

  const deskRay = overlays.plate.querySelector(".arrival-ray");

  function setDeskRay(opacity: number) {
    if (deskRay instanceof HTMLElement) deskRay.style.opacity = opacity.toFixed(3);
  }

  function clearPassage() {
    overlays.veil.style.opacity = "0";
    overlays.veil.style.transform = "none";
    overlays.veil.style.filter = "none";
    overlays.veil.style.background = "";
    overlays.veil.style.backgroundImage = "";
    overlays.veil.style.backgroundSize = "";
    setDeskRay(0);
  }

  function setApproach(_on: boolean) {}

  function restPlate() {
    overlays.plate.style.opacity = "1";
    overlays.plate.style.transform = "none";
    overlays.plate.style.transformOrigin = "50% 50%";
    overlays.plate.style.filter = "none";
    overlays.plate.style.backgroundImage = "none";
    overlays.plate.style.backgroundColor = "transparent";
    setWash(0);
    setDeskRay(0);
  }

  function releaseScreens() {
    for (const element of [overlays.crt, overlays.tv]) {
      element.style.opacity = "";
      element.style.pointerEvents = "";
      element.style.left = "";
      element.style.top = "";
      element.style.width = "";
      element.style.height = "";
    }
  }

  let lastFilmFrame: ReturnType<typeof rayFlight.update> | null = null;
  let warmed = false;
  /**
   * On a first visit the film runs before the room has ever been drawn, so the house and the land
   * would have their shaders built and their textures uploaded in the one frame where they appear
   * under the clouds. Do that work once, up front, behind the film's opening black.
   */
  function warmFilm() {
    if (warmed) return;
    warmed = true;
    // Space, Earth and cloud first, then (below) the house and the land.
    rayFlight.begin();
    renderer.compile(studyRoom.scene, studyRoom.camera);
    rayFlight.end();
    renderer.toneMapping = grade.toneMapping;
    renderer.toneMappingExposure = grade.exposure;
    renderer.compile(studyRoom.scene, studyRoom.camera);
    const seen = new Set<THREE.Texture>();
    studyRoom.scene.traverse((object) => {
      const material = (object as THREE.Mesh).material;
      if (!material) return;
      for (const one of Array.isArray(material) ? material : [material]) {
        // A shader material keeps its textures in its uniforms (the Earth's map, the cloud noise): those
        // were missed, and went to the GPU in the film's first frame.
        const uniforms = (one as THREE.ShaderMaterial).uniforms as Record<string, { value: unknown }> | undefined;
        const held = [...Object.values(one), ...(uniforms ? Object.values(uniforms).map((uniform) => uniform?.value) : [])];
        for (const value of held) {
          const texture = value as THREE.Texture | null;
          if (texture && texture.isTexture && !seen.has(texture)) {
            seen.add(texture);
            renderer.initTexture(texture);
          }
        }
      }
    });
  }

  function finishFlight() {
    rayFlight.end(studyRoom.camera);
    studyRoom.setOutdoors(0);
    studyRoom.setScreenWake(1);
    studyRoom.snapRest();
    setApproach(false);
    renderer.setClearColor(0x6d7678, 1);
    renderer.toneMapping = grade.toneMapping;
    renderer.toneMappingExposure = grade.exposure;
    clearPassage();
    restPlate();
    releaseScreens();
    setCaption("");
    overlays.progress.style.width = "0";
  }

  /**
   * Space and the cloud deck keep their own grade. Below the clouds the film is
   * already in the room's grade, so landing on the rest pose changes nothing.
   */
  function drawArrival(clearAir: boolean, murk = 0) {
    // Outside the house the room's exposure would burn the walls white; ease it in through the window.
    studyRoom.setOutdoors((-0.5 - studyRoom.camera.position.z) / 1.1, clearAir, murk);
    renderer.toneMapping = clearAir ? grade.toneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = clearAir ? grade.exposure : 1.08;
    renderer.setClearColor(0x070910, 1);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(studyRoom.scene, studyRoom.camera);
  }

  function stepArrival(dt: number) {
    const frame = rayFlight.update(dt, studyRoom.camera);
    lastFilmFrame = frame;
    overlays.plate.style.opacity = "0";
    overlays.plate.style.transform = "none";
    overlays.plate.style.backgroundImage = "none";
    overlays.veil.style.opacity = "0";
    overlays.crt.style.opacity = "0";
    overlays.crt.style.pointerEvents = "none";
    overlays.tv.style.opacity = "0";
    overlays.tv.style.pointerEvents = "none";
    setWash(0);
    setDeskRay(0);
    setCaption(frame.caption);
    overlays.progress.style.width = `${frame.progress * 100}%`;
    studyRoom.setScreenWake(frame.wake);
    drawArrival(frame.clearAir, frame.murk);
    if (frame.done && !arrivalDone) {
      arrivalDone = true;
      mode = "room";
      shot = "rest";
      finishFlight();
      onArrivalDone();
    }
  }

  // Auto quality: when frames run long, draw fewer pixels; when they stay short for a while, more.
  const RATIO_FLOOR = 0.6;
  const pace = { sum: 0, count: 0, calm: 0, hold: 0 };
  function setRatio(next: number) {
    if (Math.abs(next - ratio) < 0.01) return;
    ratio = next;
    renderer.setPixelRatio(ratio);
    resize();
  }
  function govern(ms: number) {
    if (quality !== "auto" || preserve || document.hidden || (mode !== "room" && mode !== "arrival")) return;
    pace.sum += Math.min(ms, 60);
    pace.count += 1;
    if (pace.count < 30) return;
    const mean = pace.sum / pace.count;
    pace.sum = 0;
    pace.count = 0;
    if (pace.hold > 0) pace.hold -= 1;
    if (mean > 24 && ratio > RATIO_FLOOR) {
      setRatio(Math.max(RATIO_FLOOR, ratio - 0.2));
      pace.calm = 0;
      pace.hold = 4;
    } else if (mean < 19 && ratio < ratioCap && pace.hold === 0) {
      pace.calm += 1;
      if (pace.calm >= 4) {
        setRatio(Math.min(ratioCap, ratio + 0.2));
        pace.calm = 0;
      }
    } else pace.calm = 0;
  }

  function frame(now: number) {
    if (!alive) return;
    const ms = now - last;
    // Every move is timed, not sprung, so the film and the room keep their pace down to 10 fps.
    const dt = Math.min(0.1, ms / 1000);
    last = now;
    govern(ms);
    if (mode === "arrival") stepArrival(dt);
    else if (mode === "room") stepRoom(dt);
    else if (!held) renderer.clear();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  live = true;

  const handle: StudyHandle = {
    setQuality(next) {
      quality = next;
      ratioCap = capFor(next);
      pace.sum = 0;
      pace.count = 0;
      setRatio(ratioCap);
      const shadows = next !== "lite";
      if (renderer.shadowMap.enabled !== shadows) {
        renderer.shadowMap.enabled = shadows;
        renderer.shadowMap.needsUpdate = true;
        studyRoom.scene.traverse((object) => {
          const material = (object as THREE.Mesh).material;
          if (!material) return;
          for (const item of Array.isArray(material) ? material : [material]) item.needsUpdate = true;
        });
      }
    },
    focus(next, section, row = null) {
      if (section) shelfSection = section;
      shelfRow = next === "shelf" ? row : null;
      shot = next;
      if (next !== "work") pullJournalIndex = null;
      if (next !== "shelf") {
        pullShelf = null;
        pullIndex = null;
      }
    },
    pullBook(nextShelf, index) {
      pullShelf = nextShelf;
      pullIndex = index;
    },
    pullJournal(index) {
      pullJournalIndex = index;
    },
    readSide(side) {
      studyRoom.setReadSide(side);
    },
    lookAhead() {
      return studyRoom.lookAhead();
    },
    playArrival() {
      mode = "arrival";
      held = false;
      arrivalDone = false;
      shot = "rest";
      clearPassage();
      overlays.plate.style.opacity = "0";
      overlays.plate.style.filter = "none";
      overlays.plate.style.transform = "none";
      setWash(0);
      setApproach(false);
      overlays.progress.style.width = "0";
      setCaption("");
      overlays.plate.style.backgroundImage = "none";
      warmFilm();
      rayFlight.begin();
    },
    showRoom() {
      mode = "room";
      held = false;
      shot = "rest";
      arrivalDone = true;
      finishFlight();
      studyRoom.snapRest();
      renderer.setClearColor(0x6d7678, 1);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(studyRoom.scene, studyRoom.camera);
    },
    dispose() {
      alive = false;
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onLookKey);
      observer.disconnect();
      studyRoom.dispose();
      rayFlight.dispose();
      env.dispose();
      roomEnv?.dispose();
      renderer.dispose();
      if ((window as unknown as { __portfolioAudit?: StudyHandle }).__portfolioAudit === handle) {
        delete (window as unknown as { __portfolioAudit?: StudyHandle }).__portfolioAudit;
      }
    },
    audit: {
      setBakeEnabled: (on) => studyRoom.setBakeEnabled(on),
      exportBakeScene: () => studyRoom.exportBakeScene(),
      downloadBakeScene: () => {
        const url = URL.createObjectURL(new Blob([studyRoom.exportBakeScene()], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "room-bake-scene.json";
        link.click();
        URL.revokeObjectURL(url);
      },
      setLook: (next) => {
        if (next.exposure !== undefined) grade.exposure = next.exposure;
        if (next.toneMapping) {
          grade.toneMapping =
            next.toneMapping === "aces" ? THREE.ACESFilmicToneMapping : next.toneMapping === "neutral" ? THREE.NeutralToneMapping : THREE.AgXToneMapping;
        }
        const look = studyRoom.setLook({ sky: next.sky, lamp: next.lamp, vista: next.vista });
        if (studyRoom.bakeStatus().enabled) refreshEnvironment();
        return { ...look, exposure: grade.exposure };
      },
      bakeStatus: () => studyRoom.bakeStatus(),
      renderScale: () => ({ quality, ratio, cap: ratioCap, antialias, preserve }),
      journalStackStatus: () => studyRoom.journalStackStatus(),
      interruptJournals: () => studyRoom.interruptJournals(),
      scrubFlight: (progress) => {
        // Freeze on this frame: the loop stays idle until the film or the room is asked for again.
        mode = "idle";
        held = true;
        rayFlight.begin();
        const frame = rayFlight.scrub(progress, studyRoom.camera);
        drawArrival(frame.clearAir, frame.murk);
        return { frame, diagnostics: rayFlight.diagnostics(studyRoom.camera) };
      },
      /** Which solids the straight camera moves between views pass through. */
      sweepFocus: () => studyRoom.sweepFocus(),
      caseClearance: () => studyRoom.caseClearance(),
      /** Linear haze colour, for matching the far field to the sky. */
      setHazeColor: (r: number, g: number, b: number) => studyRoom.setHazeColor(r, g, b),
      /** One pixel of the frame just drawn (call straight after a draw, before the browser presents it). */
      readPixel: (x: number, y: number) => {
        const gl = renderer.getContext();
        const pixel = new Uint8Array(4);
        gl.readPixels(Math.round(x), Math.round(y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        return Array.from(pixel);
      },
      /** Let the film run on in real time from wherever scrubFlight left it. */
      resumeFlight: () => {
        held = false;
        arrivalDone = false;
        mode = "arrival";
      },
      flightDiagnostics: () => rayFlight.diagnostics(studyRoom.camera),
      cameraSample: () => ({
        position: studyRoom.camera.position.toArray(),
        look: (() => {
          const dir = new THREE.Vector3();
          studyRoom.camera.getWorldDirection(dir);
          return studyRoom.camera.position.clone().add(dir).toArray();
        })(),
        fov: studyRoom.camera.fov,
        near: studyRoom.camera.near,
        far: studyRoom.camera.far,
        exposure: renderer.toneMappingExposure,
        clear: `#${renderer.getClearColor(new THREE.Color()).getHexString()}`,
      }),
      focusStatus: () => studyRoom.focusStatus(),
      textureReport: () => {
        const seen = new Set<THREE.Texture>();
        const report: { name: string; width: number; height: number; lost: boolean; mean: number }[] = [];
        studyRoom.scene.traverse((object) => {
          const material = (object as THREE.Mesh).material;
          if (!material) return;
          for (const one of Array.isArray(material) ? material : [material]) {
            for (const [key, value] of Object.entries(one)) {
              const texture = value as THREE.Texture | null;
              if (!texture || !texture.isTexture || seen.has(texture)) continue;
              seen.add(texture);
              const image = texture.image as HTMLCanvasElement | undefined;
              if (!(image instanceof HTMLCanvasElement)) continue;
              const ctx = image.getContext("2d");
              let mean = -1;
              if (ctx) {
                const data = ctx.getImageData(0, 0, image.width, image.height).data;
                let sum = 0;
                // Alpha counts: a sheet of dark print on nothing is not blank, a lost canvas is.
                for (let i = 0; i < data.length; i += 64) sum += data[i] + data[i + 1] + data[i + 2] + data[i + 3];
                mean = +(sum / (data.length / 64) / 4).toFixed(1);
              }
              const lost = Boolean(ctx && (ctx as CanvasRenderingContext2D & { isContextLost?: () => boolean }).isContextLost?.());
              report.push({ name: `${object.name || object.type}.${key}`, width: image.width, height: image.height, lost, mean });
            }
          }
        });
        return report;
      },
      pickAt: (x, y) => studyRoom.pick(x, y),
      pickBounds: () => studyRoom.pickBounds(),
      readingStatus: () => studyRoom.readingStatus(),
      pageCorners: () => studyRoom.pageCorners(),
      spreadTouching: () => studyRoom.spreadTouching(),
      screenCorners: (which) => studyRoom.screenCorners(which),
      sightBlocker: () => studyRoom.sightBlocker(),
      filmBegin: () => {
        handle.playArrival();
        mode = "idle";
        held = true;
      },
      filmStep: (dt) => {
        if (!arrivalDone) stepArrival(dt);
        const frame = lastFilmFrame;
        return {
          done: arrivalDone,
          progress: frame?.progress ?? 0,
          clearAir: frame?.clearAir ?? false,
          approach: frame?.approach ?? 0,
          caption: frame?.caption ?? "",
        };
      },
      filmTimeline: (dt = 1 / 60) => {
        handle.playArrival();
        mode = "idle";
        held = true;
        const rows: (number | string)[][] = [];
        for (let i = 0; i < 12000; i += 1) {
          const frame = rayFlight.update(dt, studyRoom.camera);
          if (i % 6 === 0 || frame.done) {
            rows.push([+(i * dt).toFixed(2), +frame.progress.toFixed(3), +frame.immersed.toFixed(2), frame.clearAir ? 1 : 0, frame.caption.split("\n")[0], ...studyRoom.camera.position.toArray().map((v) => +v.toFixed(2))]);
          }
          if (frame.done) break;
        }
        return rows;
      },
      filmSeek: (seconds) => {
        handle.playArrival();
        mode = "idle";
        held = true;
        arrivalDone = false;
        const dt = 1 / 60;
        for (let i = 0; i < Math.round(seconds / dt); i += 1) rayFlight.update(dt, studyRoom.camera);
        stepArrival(dt);
      },
      focusTrace: (steps, dt = 1 / 60) => {
        const wasMode = mode;
        const wasHeld = held;
        mode = "idle";
        held = true;
        const rows: number[][] = [];
        const dir = new THREE.Vector3();
        for (const step of steps) {
          for (let i = 0; i < step.frames; i += 1) {
            studyRoom.update(dt, step.shot, null, step.book ? step.book[0] : null, step.book ? step.book[1] : null);
            studyRoom.camera.getWorldDirection(dir);
            rows.push([...studyRoom.camera.position.toArray(), dir.x, dir.y, dir.z, studyRoom.camera.fov, studyRoom.focusStatus().settled ? 1 : 0]);
          }
        }
        shot = steps[steps.length - 1]?.shot ?? shot;
        mode = wasMode;
        held = wasHeld;
        return rows;
      },
      frameStats: () => {
        const gl = renderer.getContext();
        const w = gl.drawingBufferWidth;
        const h = gl.drawingBufferHeight;
        const pixels = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        const sum = [0, 0, 0];
        const cells = new Array(12).fill(0);
        const counts = new Array(12).fill(0);
        let n = 0;
        for (let y = 0; y < h; y += 6) {
          for (let x = 0; x < w; x += 6) {
            const i = (y * w + x) * 4;
            sum[0] += pixels[i];
            sum[1] += pixels[i + 1];
            sum[2] += pixels[i + 2];
            n += 1;
            // Rows from the top of the picture down (GL rows run bottom-up).
            const cell = Math.min(2, Math.floor(((h - 1 - y) / h) * 3)) * 4 + Math.min(3, Math.floor((x / w) * 4));
            cells[cell] += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
            counts[cell] += 1;
          }
        }
        const mean = sum.map((v) => +(v / n).toFixed(2));
        return {
          mean,
          luma: +(0.2126 * mean[0] + 0.7152 * mean[1] + 0.0722 * mean[2]).toFixed(2),
          cells: cells.map((v, i) => +(v / Math.max(1, counts[i])).toFixed(1)),
        };
      },
      settle: (next, yaw = 0) => {
        mode = "room";
        held = false;
        shot = next;
        for (let i = 0; i < 120; i += 1) studyRoom.update(1 / 30, shot, pullJournalIndex, pullShelf, pullIndex, shelfRow);
        if (yaw) studyRoom.orbitRoom(yaw);
        stepRoom(1 / 30);
      },
    },
  };
  (window as unknown as { __portfolioAudit?: StudyHandle }).__portfolioAudit = handle;
  return handle;
}
