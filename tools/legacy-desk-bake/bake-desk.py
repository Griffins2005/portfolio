"""
Headless Cycles bake for the study shell — Felix-style irradiance for Three.js.

Usage:
  /Applications/Blender.app/Contents/MacOS/Blender -b -P tools/bake-desk.py

Writes:
  public/room/bake/floor_lm.png
  public/room/bake/wall_lm.png
  public/room/bake/desk_lm.png
  public/room/bake/ceiling_lm.png
  public/room/bake/desk-shell.glb
"""

from __future__ import annotations

import math
import os
import sys

import bpy
from mathutils import Vector

# Match study-room.ts bounds (meters).
ROOM_L, ROOM_R = -1.12, 0.86
WALL_Z, ROOM_FRONT = -1.12, 0.42
ROOM_H = 1.96
DESK_TOP, DESK_X, DESK_Z = 0.74, -0.16, -0.6
WIN_X0, WIN_X1 = -1.0, 0.02
WIN_Y0, WIN_Y1 = 0.7, 1.84

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "public", "room", "bake")
os.makedirs(OUT, exist_ok=True)


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in bpy.data.meshes:
        bpy.data.meshes.remove(block)
    for block in bpy.data.materials:
        bpy.data.materials.remove(block)
    for block in bpy.data.images:
        if not block.users:
            bpy.data.images.remove(block)


def mat(name: str, color: tuple[float, float, float], rough: float = 0.7) -> bpy.types.Material:
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    links = m.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m


def add_box(
    name: str,
    size: tuple[float, float, float],
    loc: tuple[float, float, float],
    material: bpy.types.Material,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    # Blender Z-up → our scene is Y-up in Three; we model in Three coords by swapping Y/Z at export.
    # Build directly in Y-up by rotating the collection later. For bake, use Z-up Blender space
    # matching: X same, Blender Y = Three -Z, Blender Z = Three Y.
    if obj.data.materials:
        obj.data.materials[0] = material
    else:
        obj.data.materials.append(material)
    return obj


def three_to_blender(x: float, y: float, z: float) -> tuple[float, float, float]:
    return (x, -z, y)


def box_three(
    name: str,
    size: tuple[float, float, float],
    center: tuple[float, float, float],
    material: bpy.types.Material,
) -> bpy.types.Object:
    sx, sy, sz = size
    cx, cy, cz = center
    # size in Three (x,y,z) → Blender (x, z, y) after axis remap of extents.
    # Blender cube `size` is edge length; size=2 + scale/2 → final edge = requested size.
    bpy.ops.mesh.primitive_cube_add(size=2, location=three_to_blender(cx, cy, cz))
    obj = bpy.context.active_object
    obj.name = name
    obj.data.name = name
    obj.scale = (sx / 2, sz / 2, sy / 2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if obj.data.materials:
        obj.data.materials[0] = material
    else:
        obj.data.materials.append(material)
    return obj


def unwrap_lightmap(obj: bpy.types.Object) -> None:
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    # Dedicated lightmap UVs — unique islands, no overlap (Felix requirement).
    bpy.ops.uv.lightmap_pack(
        PREF_CONTEXT="ALL_FACES",
        PREF_PACK_IN_ONE=True,
        PREF_NEW_UVLAYER=False,
        PREF_BOX_DIV=12,
        PREF_MARGIN_DIV=0.2,
    )
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)


def ensure_bake_uv(obj: bpy.types.Object) -> None:
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    mesh.uv_layers.active = mesh.uv_layers[0]


def attach_bake_target(obj: bpy.types.Object, image: bpy.types.Image) -> None:
    m = obj.data.materials[0]
    nodes = m.node_tree.nodes
    img_node = nodes.new("ShaderNodeTexImage")
    img_node.image = image
    img_node.name = "BakeTarget"
    nodes.active = img_node


def bake_object(obj: bpy.types.Object, image: bpy.types.Image, out_name: str) -> None:
    ensure_bake_uv(obj)
    attach_bake_target(obj, image)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    for other in bpy.context.scene.objects:
        if other != obj:
            other.select_set(False)
    # Diffuse lighting-only (no COLOR) → grayscale irradiance for Three lightMap.
    bpy.ops.object.bake(
        type="DIFFUSE",
        pass_filter={"DIRECT", "INDIRECT"},
        margin=8,
        use_clear=True,
    )
    image.filepath_raw = os.path.join(OUT, f"{out_name}_lm.png")
    image.file_format = "PNG"
    image.save()
    obj.select_set(False)


def setup_world_and_lights() -> None:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 160
    scene.cycles.bake_type = "DIFFUSE"
    scene.cycles.use_denoising = True
    if hasattr(scene.cycles, "denoiser"):
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    bake = scene.render.bake
    bake.use_pass_direct = True
    bake.use_pass_indirect = True
    bake.use_pass_color = False
    bake.use_pass_diffuse = True
    bake.margin = 8
    bake.use_clear = True

    world = bpy.data.worlds.new("StudyWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    wn = world.node_tree.nodes
    wl = world.node_tree.links
    wn.clear()
    out = wn.new("ShaderNodeOutputWorld")
    bg = wn.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0.55, 0.48, 0.42, 1.0)
    bg.inputs["Strength"].default_value = 0.35
    wl.new(bg.outputs["Background"], out.inputs["Surface"])

    # Window sun (cool)
    bpy.ops.object.light_add(type="AREA", location=three_to_blender(-1.6, 1.6, -1.4))
    sun = bpy.context.active_object
    sun.name = "WindowFill"
    sun.data.energy = 80
    sun.data.color = (0.75, 0.84, 0.95)
    sun.data.size = 1.4
    sun.rotation_euler = (math.radians(55), 0, math.radians(-25))

    # Lamp (warm key)
    bpy.ops.object.light_add(type="AREA", location=three_to_blender(DESK_X - 0.46, 1.14, DESK_Z + 0.05))
    lamp = bpy.context.active_object
    lamp.name = "DeskLamp"
    lamp.data.energy = 40
    lamp.data.color = (1.0, 0.72, 0.42)
    lamp.data.size = 0.18
    lamp.rotation_euler = (math.radians(105), 0, math.radians(20))

    # Soft fill
    bpy.ops.object.light_add(type="AREA", location=three_to_blender(0.2, 1.7, 0.1))
    fill = bpy.context.active_object
    fill.name = "CeilingFill"
    fill.data.energy = 18
    fill.data.color = (1.0, 0.85, 0.7)
    fill.data.size = 1.2
    fill.rotation_euler = (math.radians(180), 0, 0)


def build_shell() -> dict[str, bpy.types.Object]:
    floor_m = mat("Floor", (0.28, 0.17, 0.11), 0.92)
    wall_m = mat("Wall", (0.62, 0.45, 0.33), 0.88)
    desk_m = mat("Desk", (0.46, 0.30, 0.18), 0.62)
    ceil_m = mat("Ceiling", (0.70, 0.54, 0.40), 0.9)
    dark_m = mat("DarkWood", (0.22, 0.14, 0.09), 0.7)

    room_cx = (ROOM_L + ROOM_R) / 2
    room_cz = (WALL_Z + ROOM_FRONT) / 2
    room_w = ROOM_R - ROOM_L
    room_d = ROOM_FRONT - WALL_Z

    floor = box_three("floor", (room_w, 0.08, room_d), (room_cx, -0.04, room_cz), floor_m)
    ceiling = box_three("ceiling", (room_w, 0.1, room_d), (room_cx, ROOM_H, room_cz), ceil_m)
    # Window wall as piers (matches study-room.ts — no solid back covering the opening).
    left_pier = WIN_X0 - ROOM_L
    right_pier = ROOM_R - WIN_X1
    pier_l = box_three("wall_pier_l", (left_pier, ROOM_H, 0.08), (ROOM_L + left_pier / 2, ROOM_H / 2, WALL_Z), wall_m)
    pier_r = box_three("wall_pier_r", (right_pier, ROOM_H, 0.08), (WIN_X1 + right_pier / 2, ROOM_H / 2, WALL_Z), wall_m)
    sill = box_three("wall_sill", (WIN_X1 - WIN_X0, WIN_Y0, 0.08), ((WIN_X0 + WIN_X1) / 2, WIN_Y0 / 2, WALL_Z), wall_m)
    lintel = box_three(
        "wall_lintel",
        (WIN_X1 - WIN_X0, ROOM_H - WIN_Y1, 0.08),
        ((WIN_X0 + WIN_X1) / 2, (WIN_Y1 + ROOM_H) / 2, WALL_Z),
        wall_m,
    )
    desk = box_three("desk", (1.16, 0.042, 0.52), (DESK_X, DESK_TOP, DESK_Z), desk_m)
    desk_body = box_three("desk_body", (1.08, 0.72, 0.46), (DESK_X, 0.36, DESK_Z), dark_m)

    # Hero desk props — baked + exported (audit L2: props were the resting-frame gap).
    # Chassis center matches study-room monitor body (SCREEN + local offset).
    crt = box_three(
        "crt",
        (0.4, 0.34, 0.38),
        (DESK_X + 0.38, DESK_TOP + 0.13, DESK_Z - 0.14),
        mat("CRT", (0.88, 0.84, 0.76), 0.48),
    )
    # Match study-room keyboard: SCREEN.x / DESK_TOP+board / SCREEN.z+0.16
    kb = box_three(
        "keyboard",
        (0.42, 0.022, 0.16),
        (DESK_X + 0.38, DESK_TOP + 0.015, DESK_Z + 0.22),
        mat("KB", (0.48, 0.44, 0.38), 0.62),
    )
    mug = box_three(
        "mug",
        (0.056, 0.07, 0.056),
        (DESK_X + 0.02, DESK_TOP + 0.04, DESK_Z + 0.18),
        mat("Mug", (0.94, 0.91, 0.86), 0.42),
    )
    # Five journals × 0.036 + gaps ≈ 0.20 tall stack.
    journals = box_three(
        "journals",
        (0.2, 0.2, 0.15),
        (DESK_X - 0.22, DESK_TOP + 0.12, DESK_Z + 0.08),
        mat("Journals", (0.35, 0.22, 0.16), 0.7),
    )

    bpy.ops.object.light_add(
        type="AREA",
        location=three_to_blender((WIN_X0 + WIN_X1) / 2, (WIN_Y0 + WIN_Y1) / 2, WALL_Z - 0.05),
    )
    win = bpy.context.active_object
    win.name = "WindowPlane"
    win.data.energy = 120
    win.data.color = (0.72, 0.82, 0.95)
    win.data.size = 0.9
    win.data.size_y = 1.0
    win.rotation_euler = (math.radians(90), 0, 0)

    # Every exported shell/prop mesh gets its own lightmap (unique UV islands).
    shell = {
        "floor": floor,
        "ceiling": ceiling,
        "wall_pier_l": pier_l,
        "wall_pier_r": pier_r,
        "wall_sill": sill,
        "wall_lintel": lintel,
        "desk": desk,
        "desk_body": desk_body,
        "crt": crt,
        "keyboard": kb,
        "mug": mug,
        "journals": journals,
    }
    for obj in shell.values():
        unwrap_lightmap(obj)
    return shell


def main() -> None:
    clear_scene()
    setup_world_and_lights()
    shell = build_shell()

    for name, obj in shell.items():
        img = bpy.data.images.new(name=f"{name}_lm", width=1024, height=1024, alpha=False, float_buffer=False)
        print(f"Baking {name} ({obj.name})…", flush=True)
        bake_object(obj, img, name)

    export_path = os.path.join(OUT, "desk-shell.glb")
    export_names = set(shell.keys())
    for obj in bpy.context.scene.objects:
        obj.select_set(obj.type == "MESH" and obj.name in export_names)
    bpy.ops.export_scene.gltf(
        filepath=export_path,
        use_selection=True,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print(f"Wrote bake set → {OUT}", flush=True)


if __name__ == "__main__":
    main()
