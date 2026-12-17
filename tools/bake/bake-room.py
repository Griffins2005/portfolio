"""Bake the study's lightmaps with Cycles.

The browser is the source of truth for geometry: `__portfolioAudit.exportBakeScene()` writes the
room (world-space triangles, lightmap UVs, surface colours, lights) to JSON. This script rebuilds
that in Blender, renders diffuse light into the lightmap atlas once per layer, and writes

    public/room/bake/room-lm-sky.webp    window + overcast sky
    public/room/bake/room-lm-lamp.webp   desk lamp + glowing screens
    public/room/bake/room-lm.json        chart table + the range each map was stored with

Usage:
    blender -b -P tools/bake/bake-room.py -- scene.json [--samples 256] [--size 2048] [--out public/room/bake]

Each map stores (baked value / range), sRGB-encoded, 8 bits per channel. The baked value is the
light a white surface would send back, so the page shows albedo * value.
"""

import argparse
import base64
import json
import math
import os
import shutil
import subprocess
import sys
import time

import bpy
import numpy as np

print = __import__("functools").partial(print, flush=True)

LAYERS = ("sky", "lamp")


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("scene")
    parser.add_argument("--samples", type=int, default=256)
    parser.add_argument("--size", type=int, default=0, help="override the atlas size for a quick preview")
    parser.add_argument("--out", default="public/room/bake")
    parser.add_argument("--device", choices=("cpu", "gpu"), default="cpu", help="gpu uses Metal where it works")
    return parser.parse_args(argv)


def decode(text, dtype):
    return np.frombuffer(base64.b64decode(text), dtype=dtype)


def to_blender(points):
    """three.js (x, y, z) with y up -> Blender (x, -z, y) with z up."""
    points = points.reshape(-1, 3)
    return np.stack([points[:, 0], -points[:, 2], points[:, 1]], axis=1)


def vec_to_blender(v):
    return (v[0], -v[2], v[1])


def material_key(mat):
    return tuple(round(c, 3) for c in mat["color"] + mat["emissive"]) + (round(mat["roughness"], 2), round(mat["metalness"], 2))


class MaterialLibrary:
    """One Blender material per distinct surface; all of them bake into the same image."""

    def __init__(self, image):
        self.image = image
        self.by_key = {}
        self.materials = []
        self.emitters = []

    def index(self, mat):
        key = material_key(mat)
        if key in self.by_key:
            return self.by_key[key]
        material = bpy.data.materials.new(f"surface_{len(self.materials)}")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        bsdf = nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (*[min(1.0, max(0.0, c)) for c in mat["color"]], 1.0)
        bsdf.inputs["Roughness"].default_value = mat["roughness"]
        bsdf.inputs["Metallic"].default_value = mat["metalness"]
        glow = mat["emissive"]
        if max(glow) > 1e-4:
            bsdf.inputs["Emission Color"].default_value = (*glow, 1.0)
            self.emitters.append(bsdf)
        bsdf.inputs["Emission Strength"].default_value = 0.0
        target = nodes.new("ShaderNodeTexImage")
        target.image = self.image
        target.select = True
        nodes.active = target
        self.by_key[key] = len(self.materials)
        self.materials.append(material)
        return self.by_key[key]

    def set_emission(self, on):
        for bsdf in self.emitters:
            bsdf.inputs["Emission Strength"].default_value = 1.0 if on else 0.0


def build_object(name, parts, library, with_uv):
    """Join exported meshes into one object. Every triangle keeps its own three vertices."""
    positions = [to_blender(decode(part["pos"], np.float32)) for part in parts]
    count = sum(len(p) for p in positions)
    if count == 0:
        return None
    co = np.concatenate(positions).astype(np.float32)
    normals = np.concatenate(
        [to_blender(decode(part["nrm"], np.float32)) if part["nrm"] else np.zeros((len(pos), 3), np.float32) for part, pos in zip(parts, positions)]
    ).astype(np.float32)
    slots = []
    for part in parts:
        local = [library.index(mat) for mat in part["mats"]]
        tri = decode(part["triMat"], np.uint8)
        slots.append(np.array(local, dtype=np.int32)[np.minimum(tri, len(local) - 1)])
    slots = np.concatenate(slots)

    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(count)
    mesh.vertices.foreach_set("co", co.ravel())
    mesh.loops.add(count)
    mesh.loops.foreach_set("vertex_index", np.arange(count, dtype=np.int32))
    mesh.polygons.add(count // 3)
    mesh.polygons.foreach_set("loop_start", np.arange(0, count, 3, dtype=np.int32))
    try:
        mesh.polygons.foreach_set("loop_total", np.full(count // 3, 3, dtype=np.int32))
    except Exception:
        pass
    for material in library.materials:
        mesh.materials.append(material)
    mesh.polygons.foreach_set("material_index", slots)
    if with_uv:
        uv = np.concatenate([decode(part["uv"], np.float32) for part in parts]).astype(np.float32)
        layer = mesh.uv_layers.new(name="lightmap")
        try:
            layer.uv.foreach_set("vector", uv)
        except Exception:
            layer.data.foreach_set("uv", uv)
    mesh.update(calc_edges=True)
    lengths = np.linalg.norm(normals, axis=1)
    if np.all(lengths > 0.5):
        mesh.polygons.foreach_set("use_smooth", np.ones(count // 3, dtype=bool))
        mesh.normals_split_custom_set_from_vertices(normals.tolist())
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def build_light(spec):
    color = spec["color"]
    if spec["kind"] == "point":
        data = bpy.data.lights.new("point", "POINT")
        # Cycles watts -> candela: W = 4 * pi * cd.
        data.energy = 4.0 * math.pi * spec["intensity"]
        data.shadow_soft_size = spec["radius"]
    else:
        data = bpy.data.lights.new("area", "AREA")
        data.shape = "RECTANGLE"
        data.size = spec["width"]
        data.size_y = spec["height"]
        # A Cycles area light of P watts and area A shows radiance P / (4 A).
        data.energy = 4.0 * spec["width"] * spec["height"] * spec["radiance"]
        if spec.get("portal"):
            # A portal emits nothing itself; it tells Cycles where the sky gets into the room.
            data.cycles.is_portal = True
    data.color = color
    obj = bpy.data.objects.new(data.name, data)
    obj.location = vec_to_blender(spec["position"])
    if spec["kind"] == "area":
        from mathutils import Vector

        direction = Vector(vec_to_blender(spec["normal"])).normalized()
        obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(obj)
    return obj


def setup_cycles(samples, want_gpu):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    cycles = scene.cycles
    cycles.samples = samples
    cycles.use_adaptive_sampling = False
    cycles.max_bounces = 8
    cycles.diffuse_bounces = 6
    cycles.glossy_bounces = 2
    cycles.caustics_reflective = False
    cycles.caustics_refractive = False
    cycles.sample_clamp_indirect = 3.0
    try:
        cycles.use_denoising = True
        cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception as error:
        print("[bake] denoiser unavailable:", error)
    device = "CPU"
    try:
        if not want_gpu:
            raise RuntimeError("CPU requested")
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        usable = [d for d in prefs.devices if d.type == "METAL"]
        for d in prefs.devices:
            d.use = d.type == "METAL"
        if usable:
            device = "GPU"
    except Exception as error:
        print("[bake] not using the GPU:", error)
    cycles.device = device
    print(f"[bake] cycles on {device}, {samples} samples")
    bake = scene.render.bake
    bake.use_pass_direct = True
    bake.use_pass_indirect = True
    bake.use_pass_color = False
    bake.margin = 3
    try:
        bake.margin_type = "EXTEND"
    except Exception:
        pass
    bake.use_clear = True
    bake.target = "IMAGE_TEXTURES"


def encode_srgb(linear):
    return np.where(linear <= 0.0031308, linear * 12.92, 1.055 * np.power(np.maximum(linear, 1e-8), 1 / 2.4) - 0.055)


def important_texels(data, size):
    """Mask of the charts that were given real texel density (the faces seen from indoors)."""
    table = decode(data["charts"], np.uint16).reshape(-1, 6).astype(np.float64)
    scale = size / data["size"]
    mask = np.zeros((size, size), dtype=bool)
    for (x, y, w, h, _, _), density in zip(table, data.get("chartDensity") or [1.0] * len(table)):
        if density >= 0.5:
            mask[int(y * scale) : int(math.ceil((y + h) * scale)), int(x * scale) : int(math.ceil((x + w) * scale))] = True
    return mask


def chart_rects(data, size):
    table = decode(data["charts"], np.uint16).reshape(-1, 6).astype(np.float64)
    scale = size / data["size"]
    for x, y, w, h, _, _ in table:
        yield int(x * scale), int(y * scale), int(math.ceil((x + w) * scale)), int(math.ceil((y + h) * scale))


def blur(values, weights, sigma):
    """Gaussian blur that ignores texels with zero weight (normalised convolution)."""
    radius = max(1, int(math.ceil(sigma * 2.5)))
    kernel = np.exp(-0.5 * (np.arange(-radius, radius + 1) / sigma) ** 2)
    kernel /= kernel.sum()

    def sweep(array, axis):
        pad = [(0, 0)] * array.ndim
        pad[axis] = (radius, radius)
        padded = np.pad(array, pad, mode="constant")
        out = np.zeros_like(array)
        for i, k in enumerate(kernel):
            window = [slice(None)] * array.ndim
            window[axis] = slice(i, i + array.shape[axis])
            out += k * padded[tuple(window)]
        return out

    total = sweep(sweep(values * weights[..., None], 0), 1)
    weight = sweep(sweep(weights, 0), 1)
    return total / np.maximum(weight[..., None], 1e-6)


def denoise(rgb, valid, data, size):
    """Clean path-tracing noise chart by chart, so nothing bleeds between unrelated surfaces.

    Per chart: replace lone bright speckles with the local median, soften with a small gaussian,
    then copy the chart's edge texels outwards into the gutter so filtering at the border is safe.
    """
    out = np.zeros_like(rgb)
    gutter = max(1, int(round(2 * size / data["size"])))
    for x0, y0, x1, y1 in chart_rects(data, size):
        tile = rgb[y0:y1, x0:x1]
        mask = valid[y0:y1, x0:x1].astype(np.float32)
        height, width = tile.shape[:2]
        if height == 0 or width == 0:
            continue
        if height >= 3 and width >= 3:
            padded = np.pad(tile, ((1, 1), (1, 1), (0, 0)), mode="edge")
            around = np.stack([padded[dy : dy + height, dx : dx + width] for dy in range(3) for dx in range(3)])
            median = np.median(around, axis=0)
            speck = tile.max(axis=2) > median.max(axis=2) * 1.6 + 1e-4
            tile = np.where(speck[..., None], median, tile)
        smooth = blur(tile, mask, 1.6 if min(height, width) >= 24 else 0.8)
        ya, yb = max(0, y0 - gutter), min(size, y1 + gutter)
        xa, xb = max(0, x0 - gutter), min(size, x1 + gutter)
        grown = np.pad(smooth, ((gutter, gutter), (gutter, gutter), (0, 0)), mode="edge")
        out[ya:yb, xa:xb] = grown[ya - (y0 - gutter) : yb - (y0 - gutter), xa - (x0 - gutter) : xb - (x0 - gutter)]
    return out


def save_layer(image, size, out_dir, name, important, data):
    pixels = np.empty(size * size * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(size, size, 4)
    rgb = np.maximum(np.nan_to_num(pixels[:, :, :3]), 0.0)
    covered = pixels[:, :, 3] > 0.5
    rgb = denoise(rgb, covered, data, size)
    peak = rgb.max(axis=2)[covered & important]
    # The 8-bit range goes to the indoor faces; the brightest half-percent of those (texels right
    # beside the bulb) and anything outdoors may clip.
    limit = float(np.percentile(peak, 99.5)) * 1.15 if peak.size else 1.0
    limit = max(limit, 1e-3)
    stored = np.clip(encode_srgb(np.clip(rgb / limit, 0.0, 1.0)), 0.0, 1.0)
    out = np.ones((size, size, 4), dtype=np.float32)
    out[:, :, :3] = stored

    packed = bpy.data.images.new(f"{name}_packed", size, size, alpha=False, float_buffer=False)
    packed.colorspace_settings.name = "Non-Color"
    packed.pixels.foreach_set(out.ravel())
    png = os.path.join(out_dir, f"{name}.png")
    packed.filepath_raw = png
    packed.file_format = "PNG"
    packed.save()
    bpy.data.images.remove(packed)

    file = f"{name}.png"
    cwebp = shutil.which("cwebp") or "/opt/homebrew/bin/cwebp"
    if os.path.exists(cwebp):
        webp = os.path.join(out_dir, f"{name}.webp")
        done = subprocess.run([cwebp, "-quiet", "-q", "95", "-m", "6", "-sharp_yuv", png, "-o", webp])
        if done.returncode == 0:
            os.remove(png)
            file = f"{name}.webp"
    print(f"[bake] {file}: range {limit:.4f}, mean {float(rgb[covered].mean()) if peak.size else 0:.4f}, coverage {covered.mean():.2%}")
    return {"file": file, "range": round(limit, 5)}


def main():
    args = parse_args()
    with open(args.scene) as handle:
        data = json.load(handle)
    size = args.size or data["size"]
    os.makedirs(args.out, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    setup_cycles(args.samples, args.device == "gpu")

    image = bpy.data.images.new("lightmap", size, size, alpha=True, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    library = MaterialLibrary(image)

    baked = [mesh for mesh in data["meshes"] if mesh["role"] == "lm"]
    blockers = [mesh for mesh in data["meshes"] if mesh["role"] == "occluder"]
    # Register every material before the first object so both objects share the same slot list.
    for part in baked + blockers:
        for mat in part["mats"]:
            library.index(mat)
    target = build_object("room", baked, library, True)
    build_object("blockers", blockers, library, False)
    print(f"[bake] {len(baked)} baked meshes, {len(blockers)} blockers, {len(library.materials)} materials, {len(target.data.polygons)} triangles")

    lights = {layer: [build_light(spec) for spec in data["lights"] if spec["layer"] == layer] for layer in LAYERS}

    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    background = world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (*data["world"]["color"], 1.0)
    scene.world = world

    ground = data.get("ground")
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, ground["y"]))
        soil = bpy.data.materials.new("ground")
        soil.use_nodes = True
        soil.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*ground["color"], 1.0)
        bpy.context.active_object.data.materials.append(soil)

    bpy.ops.object.select_all(action="DESELECT")
    target.select_set(True)
    bpy.context.view_layer.objects.active = target

    important = important_texels(data, size)
    manifest = {
        "version": data["version"],
        # Chart rectangles are in texels of the full-size atlas even when a preview bakes smaller.
        "size": data["size"],
        "texelsPerMeter": data["texelsPerMeter"],
        "charts": data["charts"],
        "layers": {},
    }
    for layer in LAYERS:
        started = time.time()
        for name, group in lights.items():
            for light in group:
                light.hide_render = name != layer
        background.inputs["Strength"].default_value = data["world"]["strength"] if layer == "sky" else 0.0
        library.set_emission(layer == "lamp")
        bpy.ops.object.bake(type="DIFFUSE")
        manifest["layers"][layer] = save_layer(image, size, args.out, f"room-lm-{layer}", important, data)
        print(f"[bake] {layer} layer took {time.time() - started:.0f}s")

    with open(os.path.join(args.out, "room-lm.json"), "w") as handle:
        json.dump(manifest, handle)
    print("[bake] wrote", os.path.join(args.out, "room-lm.json"))


main()
