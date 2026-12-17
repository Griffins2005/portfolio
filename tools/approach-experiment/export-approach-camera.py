"""
Isolated experiment: authored Blender camera path for Uasin Gishu → room.

Does not touch production ray-flight. Exports JSON samples and measures
final-frame delta against the interactive rest pose.

Usage:
  blender -b -P tools/approach-experiment/export-approach-camera.py
"""

from __future__ import annotations

import json
import math
import os

import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(os.path.dirname(__file__), "out")
os.makedirs(OUT, exist_ok=True)

# Production rest pose (Three Y-up) — must match ray-flight REST_* / study room.
REST_POS = Vector((0.04, 1.02, 0.28))
REST_LOOK = Vector((0.08, 0.92, -0.7))
REST_FOV = 40.0

# Approach start: above highland, looking toward the window wall.
START_POS = Vector((-1.5, 3.4, -18.0))
START_LOOK = Vector((-0.5, 1.0, -2.0))


def three_to_blender(v: Vector) -> Vector:
    # Three (x,y,z) → Blender (x,-z,y)
    return Vector((v.x, -v.z, v.y))


def clear() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def add_camera() -> bpy.types.Object:
    bpy.ops.object.camera_add()
    cam = bpy.context.active_object
    cam.name = "ApproachCam"
    cam.data.lens_unit = "FOV"
    cam.data.angle = math.radians(REST_FOV)
    bpy.context.scene.camera = cam
    return cam


_fov_keys: dict[int, float] = {}


def key_look(cam: bpy.types.Object, location: Vector, target: Vector, frame: int, fov_deg: float) -> None:
    cam.location = three_to_blender(location)
    direction = three_to_blender(target) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam.keyframe_insert(data_path="location", frame=frame)
    cam.keyframe_insert(data_path="rotation_euler", frame=frame)
    # Blender 5: camera.angle is not keyframable — store FOV curve in JSON.
    _fov_keys[frame] = fov_deg


def sample_fov(frame: int) -> float:
    keys = sorted(_fov_keys.items())
    if not keys:
        return REST_FOV
    if frame <= keys[0][0]:
        return keys[0][1]
    if frame >= keys[-1][0]:
        return keys[-1][1]
    for i in range(1, len(keys)):
        f0, v0 = keys[i - 1]
        f1, v1 = keys[i]
        if f0 <= frame <= f1:
            t = (frame - f0) / max(1, f1 - f0)
            return v0 + (v1 - v0) * t
    return REST_FOV


def sample_path(cam: bpy.types.Object, frames: range) -> list[dict]:
    scene = bpy.context.scene
    samples = []
    for frame in frames:
        scene.frame_set(frame)
        loc = cam.matrix_world.translation
        # Blender → Three
        pos = [loc.x, loc.z, -loc.y]
        samples.append(
            {
                "frame": frame,
                "u": (frame - frames.start) / max(1, frames.stop - 1 - frames.start),
                "position": pos,
                "fov": sample_fov(frame),
            }
        )
    return samples


def main() -> None:
    clear()
    cam = add_camera()
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = 72

    # Author a simple ease-in to the production rest pose (experiment baseline).
    key_look(cam, START_POS, START_LOOK, 1, 36.0)
    mid = REST_POS.lerp(START_POS, 0.35)
    mid_look = REST_LOOK.lerp(START_LOOK, 0.35)
    key_look(cam, mid, mid_look, 36, 38.0)
    key_look(cam, REST_POS, REST_LOOK, 72, REST_FOV)
    # Blender 5 action layers differ from 4.x fcurves API — default bezier is fine for this experiment.

    samples = sample_path(cam, range(1, 73))
    final = samples[-1]
    pos_err = [
        final["position"][0] - REST_POS.x,
        final["position"][1] - REST_POS.y,
        final["position"][2] - REST_POS.z,
    ]
    pos_len = math.sqrt(sum(v * v for v in pos_err))
    fov_err = final["fov"] - REST_FOV
    match = {
        "restPosition": list(REST_POS),
        "restLook": list(REST_LOOK),
        "restFov": REST_FOV,
        "finalPosition": final["position"],
        "finalFov": final["fov"],
        "positionErrorMeters": pos_err,
        "positionErrorLength": pos_len,
        "fovErrorDegrees": fov_err,
        "passPosition": pos_len < 0.01,
        "passFov": abs(fov_err) < 0.25,
    }

    with open(os.path.join(OUT, "approach-camera.json"), "w", encoding="utf-8") as fh:
        json.dump({"samples": samples, "note": "Isolated experiment — not wired to production"}, fh, indent=2)
    with open(os.path.join(OUT, "final-frame-match.json"), "w", encoding="utf-8") as fh:
        json.dump(match, fh, indent=2)

    print(json.dumps(match, indent=2), flush=True)
    print(f"Wrote {OUT}", flush=True)


if __name__ == "__main__":
    main()
