"""Lighten the pieces of a close-up character for the game, and paint on them the colours of the close-up.

Runs inside Blender, called by closeup_game.py. Lengths are in metres, y is up, the face looks to +z.

Usage: blender -b --factory-startup -P scripts/closeup_game_blender.py -- <folder>
"""
import json
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np

WORK = Path(sys.argv[-1])
SET = json.loads((WORK / "game.json").read_text(encoding="utf8"))
HIGH = np.load(WORK / "high.npz")
BAKE = 2048


def shape_of(name, points, tris, uv):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points.tolist(), [], tris.reshape(-1, 3).tolist())
    layer = mesh.uv_layers.new(name="source")
    layer.data.foreach_set("uv", np.c_[uv[:, 0], 1 - uv[:, 1]][tris].astype(np.float32).ravel())
    shape = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(shape)
    return shape


def choose(shapes, active):
    bpy.ops.object.select_all(action="DESELECT")
    for shape in shapes:
        shape.select_set(True)
    bpy.context.view_layer.objects.active = active


def wearing(picture):
    material = bpy.data.materials.new("high")
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    image, shine, out = nodes.new("ShaderNodeTexImage"), nodes.new("ShaderNodeEmission"), nodes.new("ShaderNodeOutputMaterial")
    image.image = picture
    links.new(image.outputs[0], shine.inputs[0])
    links.new(shine.outputs[0], out.inputs[0])
    return material


def lightened(name, high):
    """A copy in one piece, with few triangles. What must stay fine gives fewer of them."""
    shape = high.copy()
    shape.data = high.data.copy()
    shape.name = f"low-{name}"
    bpy.context.scene.collection.objects.link(shape)
    bm = bmesh.new()
    bm.from_mesh(shape.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    bm.to_mesh(shape.data)
    bm.free()
    spots = np.empty(len(shape.data.vertices) * 3)
    shape.data.vertices.foreach_get("co", spots)
    from_high = HIGH[f"{name}_points"]
    tree = __import__("mathutils").kdtree.KDTree(len(from_high))
    for index, spot in enumerate(from_high):
        tree.insert(spot, index)
    tree.balance()
    group = shape.vertex_groups.new(name="free")
    near = [tree.find(spot)[1] for spot in spots.reshape(-1, 3)]
    for index, source in enumerate(near):
        group.add([index], float(HIGH[f"{name}_free"][source]), "REPLACE")
    if f"{name}_ears" in HIGH:
        calmed(shape, HIGH[f"{name}_ears"][near])
    # The weights shift the count: a few tries land on it.
    wanted, now = SET["triangles"][name], len(shape.data.polygons)
    ratio, best = wanted / now, None
    for _ in range(12):
        modifier = shape.modifiers.new("light", "DECIMATE")
        modifier.ratio, modifier.vertex_group, modifier.vertex_group_factor = min(ratio, 1), "free", 1
        modifier.use_collapse_triangulate = True
        bpy.context.view_layer.update()
        count = len(shape.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)
        if count <= wanted and (best is None or count > best[0]):
            best = (count, modifier.ratio)
        shape.modifiers.remove(modifier)
        if 0 <= wanted - count <= 15:
            break
        ratio *= wanted / count
    modifier = shape.modifiers.new("light", "DECIMATE")
    modifier.ratio, modifier.vertex_group, modifier.vertex_group_factor = best[1] if best else wanted / now, "free", 1
    choose([shape], shape)
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    print("LIGHT", name, now, "->", len(shape.data.polygons))
    return shape


def calmed(shape, share):
    """The small folds go and the size stays: lightened, a fold would turn over. `share`: where, from 0 to 1, for each point."""
    edges, spots = np.empty(len(shape.data.edges) * 2, int), np.empty(len(shape.data.vertices) * 3)
    shape.data.edges.foreach_get("vertices", edges)
    shape.data.vertices.foreach_get("co", spots)
    spots, (a, b) = spots.reshape(-1, 3), edges.reshape(-1, 2).T
    count = np.maximum(np.bincount(np.r_[a, b], minlength=len(spots)), 1)[:, None]
    for push in (0.5, -0.52) * 12:
        beside = np.zeros_like(spots)
        np.add.at(beside, a, spots[b])
        np.add.at(beside, b, spots[a])
        spots = spots + push * share[:, None] * (beside / count - spots)
    shape.data.vertices.foreach_set("co", spots.ravel())


def unfolded(shapes):
    """One new unfolding for all. The face gets more pixels than the rest."""
    for name, shape in shapes.items():
        shape.data.uv_layers.remove(shape.data.uv_layers["source"])
        shape.data.uv_layers.new(name="atlas")
    choose(shapes.values(), next(iter(shapes.values())))
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    bpy.ops.uv.smart_project(angle_limit=SET.get("fold", 1.15), island_margin=0, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    for name, shape in shapes.items():
        grown(shape, SET["pixels"][name], SET["face"] if name == "skin" else None)
    choose(shapes.values(), next(iter(shapes.values())))
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=0.0035)
    bpy.ops.object.mode_set(mode="OBJECT")


def grown(shape, density, face):
    """Make the islands of a piece bigger, those of the face much more."""
    bm = bmesh.new()
    bm.from_mesh(shape.data)
    layer = bm.loops.layers.uv.verify()
    left = set(bm.faces)
    while left:
        stack, island = [left.pop()], []
        while stack:
            face_ = stack.pop()
            island.append(face_)
            for loop in face_.loops:
                for other in loop.edge.link_loops:
                    if other.face in left and joined(loop, other, layer):
                        left.discard(other.face)
                        stack.append(other.face)
        area = sum(f.calc_area() for f in island)
        spot = sum((f.calc_center_median() * f.calc_area() for f in island), island[0].calc_center_median() * 0) / max(area, 1e-12)
        grow = density * (face["pixels"] if face and spot.y > face["low"] and spot.z > face["front"] else 1)
        for f in island:
            for loop in f.loops:
                loop[layer].uv *= grow
    bm.to_mesh(shape.data)
    bm.free()


def joined(loop, other, layer):
    a, b = (loop, loop.link_loop_next), (other.link_loop_next, other)
    if loop.vert is other.vert:
        b = b[::-1]
    return all((p[layer].uv - q[layer].uv).length < 1e-5 for p, q in zip(a, b))


def baked(highs, lows):
    image = bpy.data.images.new("atlas", BAKE, BAKE, alpha=True)
    image.pixels.foreach_set(np.zeros(BAKE * BAKE * 4, np.float32))
    scene = bpy.context.scene
    scene.render.engine, scene.cycles.samples = "CYCLES", 4
    bake = scene.render.bake
    bake.margin, bake.use_clear, bake.use_selected_to_active, bake.cage_extrusion, bake.max_ray_distance = 3, False, True, SET.get("near", 0.015), 4 * SET.get("near", 0.015)
    # The margin stays under the gap between two pieces of the unfolding. closeup_game.py fills what stays clear.
    scene.view_settings.view_transform = "Standard"
    for name, low in lows.items():
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        target = material.node_tree.nodes.new("ShaderNodeTexImage")
        target.image = image
        material.node_tree.nodes.active = target
        low.data.materials.clear()
        low.data.materials.append(material)
        for face in low.data.polygons:
            face.use_smooth = True
        choose([highs[name], low], low)
        bpy.ops.object.bake(type="EMIT")
    image.filepath_raw, image.file_format = str(WORK / "game.png"), "PNG"
    image.save()


def arrays(shape):
    """Points cut along the unfolding, and triangles."""
    data = shape.data
    loops, uv, spots = np.empty(len(data.loops), int), np.empty(len(data.loops) * 2), np.empty(len(data.vertices) * 3)
    data.loops.foreach_get("vertex_index", loops)
    data.uv_layers["atlas"].data.foreach_get("uv", uv)
    data.vertices.foreach_get("co", spots)
    uv = uv.reshape(-1, 2)
    _, first, back = np.unique(np.c_[loops, (uv * 1e6).round()], axis=0, return_index=True, return_inverse=True)
    tris = np.array([face.loop_indices[:] for face in data.polygons]).ravel()
    return {"points": spots.reshape(-1, 3)[loops[first]], "uv": np.c_[uv[first][:, 0], 1 - uv[first][:, 1]], "tris": back.ravel()[tris]}


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material = wearing(bpy.data.images.load(str(WORK / "high.png")))
    highs, lows = {}, {}
    for name in SET["triangles"]:
        highs[name] = shape_of(name, *(HIGH[f"{name}_{key}"] for key in ("points", "tris", "uv")))
        highs[name].data.materials.append(material)
        lows[name] = lightened(name, highs[name])
    unfolded(lows)
    baked(highs, lows)
    np.savez(WORK / "low.npz", **{f"{name}_{key}": value for name, shape in lows.items() for key, value in arrays(shape).items()})


main()
