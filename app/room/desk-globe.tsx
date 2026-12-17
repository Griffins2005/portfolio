"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { places } from "@/lib/room-content";

// SphereGeometry puts u=0.25 on +Z. Equirectangular earth puts longitude −180 at u=0.
// Shift the map so Uasin Gishu sits on the camera axis before the globe spins.
const TEXTURE_OFFSET = (35.03 + 180) / 360 - 0.25;

function onSphere(lat: number, lon: number, radius: number) {
  const u = (lon + 180) / 360 - TEXTURE_OFFSET;
  const v = (90 - lat) / 180;
  const phi = u * Math.PI * 2;
  const theta = v * Math.PI;
  const ring = Math.sin(theta);
  return new THREE.Vector3(-radius * ring * Math.cos(phi), radius * Math.cos(theta), radius * ring * Math.sin(phi));
}

export function DeskGlobe({
  onBody,
  onPlace,
}: {
  active: boolean;
  onBody: () => void;
  onPlace: (id: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bodyRef = useRef(onBody);
  const placeRef = useRef(onPlace);
  bodyRef.current = onBody;
  placeRef.current = onPlace;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const canvas: HTMLCanvasElement = node;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 10);
    camera.position.set(0, 0.04, 3.9);
    const spin = new THREE.Group();
    scene.add(spin);

    const material = new THREE.MeshBasicMaterial({ color: 0xfff4e4 });
    material.toneMapped = false;
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), material);
    spin.add(sphere);
    const loader = new THREE.TextureLoader();
    loader.load("/room/earth.jpg", (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.offset.x = TEXTURE_OFFSET;
      material.map = texture;
      material.needsUpdate = true;
    });

    const pins: THREE.Mesh[] = places.map((place) => {
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffe7a8 }),
      );
      pin.material.toneMapped = false;
      pin.position.copy(onSphere(place.lat, place.lon, 1.03));
      pin.userData.id = place.id;
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 10, 10),
        new THREE.MeshBasicMaterial({
          color: 0xffc56a,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        }),
      );
      glow.material.toneMapped = false;
      glow.position.copy(pin.position);
      spin.add(pin, glow);
      return pin;
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let alive = true;
    let yaw = 0;
    let lastFrame = performance.now();
    let dragging = false;
    let moved = false;
    let lastX = 0;

    function resize() {
      const width = canvas.clientWidth || 160;
      const height = canvas.clientHeight || 160;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    function frame(now: number) {
      if (!alive) return;
      const dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;
      if (!dragging) yaw += dt * 0.12;
      spin.rotation.y = yaw;
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    function onDown(event: PointerEvent) {
      dragging = true;
      moved = false;
      lastX = event.clientX;
    }
    function onMove(event: PointerEvent) {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      if (Math.abs(dx) > 2) moved = true;
      yaw += dx * 0.01;
      lastX = event.clientX;
    }
    function onUp(event: PointerEvent) {
      if (!dragging) return;
      dragging = false;
      if (moved) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(pins, false)[0];
      const id = hit?.object.userData.id as string | undefined;
      if (id) placeRef.current(id);
      else if (raycaster.intersectObject(sphere, false).length) bodyRef.current();
    }
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    return () => {
      alive = false;
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="desk-globe" aria-label="Desk globe" />;
}
