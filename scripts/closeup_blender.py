"""Cut a face modelled by the author so that it can act, join it to its body, and paint one atlas.

Runs inside Blender. The rest, skeleton and file, is in build-closeup.py, which calls this script.
Lengths of the face are in the units of the head model, 2 units tall. Up is z, the face looks to -y.

Usage: blender -b --factory-startup -P scripts/closeup_blender.py -- <settings.json>
"""
import heapq
import json
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

SET = json.loads(Path(sys.argv[-1]).read_text(encoding="utf8"))
OUT = Path(SET["work"])
ATLAS, STRIP = 4096, 0.14  # the strip at the top of the atlas is painted here: eyes, teeth, mouth
FACE_DENSITY = 3.0  # the face gets this many times the pixels of the body


def smooth(value, low, high):
    t = np.clip((np.asarray(value, float) - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


# --- Reading ----------------------------------------------------------------


def load(name):
    """The quads come from the FBX, the picture from the GLB beside it. Without the FBX, the triangles of the GLB make the quads again."""
    source = Path(SET["models"]) / name
    bpy.ops.import_scene.gltf(filepath=f"{source}.glb")
    twin = mesh_read()
    colour = twin.data.materials[0].node_tree.nodes
    picture = next(n.inputs["Base Color"].links[0].from_node.image for n in colour if n.type == "BSDF_PRINCIPLED")
    if Path(f"{source}.fbx").exists():
        for thing in list(bpy.context.selected_objects):
            bpy.data.objects.remove(thing)
        bpy.ops.import_scene.fbx(filepath=f"{source}.fbx")
        shape = mesh_read()
    else:
        shape = in_quads(twin)
    stand = shape.matrix_world.copy()
    shape.parent = None
    shape.modifiers.clear()
    shape.vertex_groups.clear()
    shape.data.transform(stand)
    shape.matrix_world.identity()
    face_outward(shape)
    shape.name = name
    wear(shape, picture)
    return shape, picture


def mesh_read():
    """The model just read. A rigged one comes with its skeleton, which build-closeup.py reads."""
    return next(thing for thing in bpy.context.selected_objects if thing.type == "MESH" and "Icosphere" not in thing.name)


def in_quads(shape):
    """The file cuts the points along the unfolding, and each quad in two."""
    bm = bmesh.new()
    bm.from_mesh(shape.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    # No quad crosses a cut of the unfolding: its colours would tear.
    flags = {f"cmp_{name}": name == "uvs" for name in ("seam", "sharp", "uvs", "vcols", "materials")}
    bmesh.ops.join_triangles(bm, faces=bm.faces, angle_face_threshold=3.14, angle_shape_threshold=3.14, **flags)
    bm.to_mesh(shape.data)
    bm.free()
    return shape


def face_outward(shape):
    """Some models of the author come inside out: seen from outside, each face would show its back."""
    bm = bmesh.new()
    bm.from_mesh(shape.data)
    if bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        bm.to_mesh(shape.data)
        print("TURNED", shape.name)
    bm.free()


def wear(shape, picture):
    """A material that shows the picture through its first unfolding, ready to bake."""
    material = bpy.data.materials.new(shape.name)
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    unfold, image = nodes.new("ShaderNodeUVMap"), nodes.new("ShaderNodeTexImage")
    unfold.uv_map, image.image = "source", picture
    gain, shine, out = nodes.new("ShaderNodeVectorMath"), nodes.new("ShaderNodeEmission"), nodes.new("ShaderNodeOutputMaterial")
    gain.operation, gain.name, gain.inputs[1].default_value = "MULTIPLY", "gain", (1, 1, 1)
    links.new(unfold.outputs[0], image.inputs[0])
    links.new(image.outputs[0], gain.inputs[0])
    links.new(gain.outputs[0], shine.inputs[0])
    links.new(shine.outputs[0], out.inputs[0])
    shape.data.materials.clear()
    shape.data.materials.append(material)
    shape.data.uv_layers[0].name = "source"


def points(shape):
    flat = np.empty(len(shape.data.vertices) * 3)
    shape.data.vertices.foreach_get("co", flat)
    return flat.reshape(-1, 3)


def tree_of(spots):
    tree = KDTree(len(spots))
    for index, spot in enumerate(spots):
        tree.insert(spot, index)
    tree.balance()
    return tree


# --- The head on the body -----------------------------------------------------


def lay_over(head, body):
    """Size and place that lay the detailed head over the head of the body."""
    source, target = head[head[:, 2] > -0.5][::5], body[body[:, 2] > SET["neck"] - 0.01]
    tree = tree_of(target)
    size, place = 0.25, np.array([0, 0, 1.75])
    for _ in range(60):
        near = np.array([target[tree.find(Vector(spot * size + place))[1]] for spot in source])
        gap = np.linalg.norm(near - (source * size + place), axis=1)
        kept = gap < np.quantile(gap, 0.9)
        a, b = source[kept], near[kept]
        size = ((a - a.mean(0)) * (b - b.mean(0))).sum() / ((a - a.mean(0)) ** 2).sum()
        place = b.mean(0) - size * a.mean(0)
    print("HEAD size", size, "place", place, "gap", gap.mean())
    return size, place


# --- Cutting the face ---------------------------------------------------------


def hollows(bm):
    """How deep the crease is at each point: the most negative angle of its edges."""
    bm.normal_update()
    return np.array([min((edge.calc_face_angle_signed(0) for edge in vert.link_edges), default=0) for vert in bm.verts])


def sphere_of(spots):
    a = np.c_[2 * spots, np.ones(len(spots))]
    found = np.linalg.lstsq(a, (spots**2).sum(1), rcond=None)[0]
    return found[:3], np.sqrt(found[3] + found[:3] @ found[:3])


def eyeball(bm, spots, crease, side):
    """The points of the eye the author modelled in one piece with the lids."""
    seed = (abs(spots[:, 0] - side * SET["eye"][0]) < 0.05) & (abs(spots[:, 2] - SET["eye"][1]) < 0.05) & (spots[:, 1] < -0.2)
    centre, radius = sphere_of(spots[seed])
    for _ in range(6):
        on = (abs(np.linalg.norm(spots - centre, axis=1) - radius) < 0.007) & (spots[:, 1] < -0.2)
        start = int(np.flatnonzero(seed & on)[0])
        found, stack = {start}, [start]
        while stack:
            vert = bm.verts[stack.pop()]
            if crease[vert.index] < -0.35:
                continue
            for edge in vert.link_edges:
                other = edge.other_vert(vert).index
                if other not in found and on[other]:
                    found.add(other)
                    stack.append(other)
        centre, radius = sphere_of(spots[list(found)])
    print("EYE", side, len(found), centre.round(4), round(float(radius), 4))
    return found, centre, radius


def lip_line(bm, spots, crease):
    """The crease between the lips, from one corner to the other."""
    height, half = SET["mouth"]
    near = (abs(spots[:, 2] - height) < 0.03) & (spots[:, 1] < -0.3)

    def corner(side):
        some = np.flatnonzero(near & (abs(spots[:, 0] - side * half) < 0.013))
        return int(some[np.argmin(crease[some])])

    start, end = corner(-1), corner(1)
    best, before, heap = {start: 0.0}, {}, [(0.0, start)]
    while heap:
        done, index = heapq.heappop(heap)
        if index == end:
            break
        for edge in bm.verts[index].link_edges:
            other = edge.other_vert(bm.verts[index]).index
            # `straight`: where two creases run side by side, the line does not jump from one to the other.
            cost = done + (edge.calc_length() + SET.get("straight", 0) * abs(spots[index][2] - spots[other][2])) * np.exp(4 * crease[other])
            if cost < best.get(other, 1e9):
                best[other], before[other] = cost, index
                heapq.heappush(heap, (cost, other))
    line = [end]
    while line[-1] != start:
        line.append(before[line[-1]])
    return line[::-1]


def pixels_of(picture):
    width, height = picture.size
    pixels = np.empty(width * height * 4, np.float32)
    picture.pixels.foreach_get(pixels)
    return pixels.reshape(height, width, 4)[..., :3]


def draw_eye(bm, eye):
    """One clean line around the eye, once the ball is out."""
    near = lambda spot: (spot - Vector(eye["centre"])).length < eye["radius"] * 1.15 and spot.y < -0.2
    # A face held by one side, then a face that stands as a corner in the opening: both would show as a tooth.
    for sides in (3, 3, 2):
        spurs = [f for f in bm.faces if near(f.calc_center_median()) and sum(e.is_boundary for e in f.edges) >= sides]
        bmesh.ops.delete(bm, geom=spurs, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    borders = {e for e in bm.edges if e.is_boundary and near(e.verts[0].co) and near(e.verts[1].co)}
    loops = []
    while borders:
        first = borders.pop()
        ring, end = [first.verts[0]], first.verts[1]
        while end is not ring[0]:
            ring.append(end)
            following = next(e for e in end.link_edges if e in borders)
            borders.discard(following)
            end = following.other_vert(end)
        loops.append(ring)
    ring = max(loops, key=len)
    for _ in range(10):
        # One step in, one step out: the zigzags go, the size of the eye stays.
        for step in (0.5, -0.52):
            spots = [v.co.copy() for v in ring]
            for i, vert in enumerate(ring):
                vert.co = spots[i] + step * ((spots[i - 1] + spots[(i + 1) % len(ring)]) / 2 - spots[i])
    eye["rim"] = np.array([v.co for v in ring])
    lay_lash(bm, eye)
    print("RIM", len(ring), "loops", len(loops))


def lay_lash(bm, eye):
    """Toward the nose, the fold of the lashes stands off the ball and shows a hollow from the side. Lay it down."""
    centre, radius, rim = np.array(eye["centre"]), eye["radius"], eye["rim"]
    verts = [v for v in bm.verts if v.co.y < -0.2 and (v.co - Vector(centre)).length < radius * 1.5]
    spots = np.array([v.co for v in verts])
    beside = np.min(np.linalg.norm(spots[:, None] - rim[None], axis=2), 1)
    way = spots - centre
    far = np.linalg.norm(way, axis=1)
    inward = -np.sign(centre[0]) * way[:, 0] / radius
    held = smooth(inward, -0.6, 0.35) * (1 - smooth(beside, 0.05, 0.16))
    flat = np.minimum(far, radius * 1.004 + 0.22 * beside)
    way *= ((far + (flat - far) * held) / far)[:, None]
    for vert, spot in zip(verts, centre + way):
        vert.co = spot


def cut_face(head):
    """Open the eyes and the mouth. Returns what the shapes of the face need to know."""
    bm = bmesh.new()
    bm.from_mesh(head.data)
    bm.verts.ensure_lookup_table()
    spots, crease = np.array([v.co for v in bm.verts]), hollows(bm)
    lip = bm.verts.layers.int.new("lip")
    eyes, doomed = [], []
    for side in (1, -1):
        found, centre, radius = eyeball(bm, spots, crease, side)
        doomed += [face for face in bm.faces if all(v.index in found for v in face.verts)]
        eyes.append({"centre": centre, "radius": radius})
    line = lip_line(bm, spots, crease)
    mouth = spots[line]
    print("MOUTH", len(line), mouth[0].round(3), mouth[len(line) // 2].round(3), mouth[-1].round(3))
    pairs = {frozenset(pair) for pair in zip(line, line[1:])}
    bmesh.ops.split_edges(bm, edges=[e for e in bm.edges if frozenset(v.index for v in e.verts) in pairs])
    for edge in bm.edges:
        if edge.is_boundary:
            face = edge.link_faces[0]
            above = face.calc_center_median().z > (edge.verts[0].co.z + edge.verts[1].co.z) / 2
            for vert in edge.verts:
                vert[lip] = 1 if above else -1
    for spot in (mouth[0], mouth[-1]):
        for vert in bm.verts:
            if (vert.co - Vector(spot)).length < 1e-6:
                vert[lip] = 0
    bmesh.ops.delete(bm, geom=doomed, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    for eye in eyes:
        draw_eye(bm, eye)
    bm.to_mesh(head.data)
    bm.free()
    return {"eyes": eyes, "mouth": mouth}


def keep_side(shape, height, above):
    """Cut at a height, and keep what is above or below."""
    bm = bmesh.new()
    bm.from_mesh(shape.data)
    everything = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=everything, plane_co=(0, 0, height), plane_no=(0, 0, 1), clear_inner=above, clear_outer=not above)
    bm.to_mesh(shape.data)
    bm.free()


def lay_hand(hand, body):
    """The author's right hand stands upright, its back to the front. It goes at the end of the right arm, in place of the old one."""
    size, wrist, end = SET["hand"]["size"], SET["hand"]["wrist"], SET["hand"]["arm"]
    spots = points(body)
    slice_ = spots[abs(spots[:, 0] + end) < 0.012]
    middle = (slice_.min(0) + slice_.max(0)) / 2
    spots = points(hand)
    slice_ = spots[abs(spots[:, 2] - wrist) < 0.03]
    x, y, z = (spots - (slice_.min(0) + slice_.max(0)) / 2).T * size
    hand.data.vertices.foreach_set("co", np.stack([-(points(hand)[:, 2] - wrist) * size - end, x + middle[1], -y + middle[2]], 1).ravel())


def keep_beyond(shape, away, beyond):
    """Cut across both arms, and keep what lies beyond or before."""
    bm = bmesh.new()
    bm.from_mesh(shape.data)
    for side in (-1, 1):
        if beyond and side > 0:
            continue
        everything = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=everything, plane_co=(side * away, 0, 0), plane_no=(side, 0, 0), clear_inner=beyond, clear_outer=not beyond)
    bm.to_mesh(shape.data)
    bm.free()


# --- One atlas ----------------------------------------------------------------


def unfolded(shapes):
    """One unfolding for all the shapes, below the painted strip."""
    for shape, density in shapes:
        layer = shape.data.uv_layers.new(name="atlas")
        source = np.empty(len(shape.data.loops) * 2)
        shape.data.uv_layers["source"].data.foreach_get("uv", source)
        world = sum(face.area for face in shape.data.polygons)
        uv, flat = source.reshape(-1, 2), 0
        for face in shape.data.polygons:
            ring = uv[list(face.loop_indices)]
            flat += abs(np.dot(ring[:, 0], np.roll(ring[:, 1], 1)) - np.dot(ring[:, 1], np.roll(ring[:, 0], 1))) / 2
        layer.data.foreach_set("uv", (uv * density * np.sqrt(world / flat)).ravel())
        shape.data.uv_layers.active = layer
    choose([shape for shape, _ in shapes])
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=0.004)
    bpy.ops.object.mode_set(mode="OBJECT")
    for shape, _ in shapes:
        layer = shape.data.uv_layers["atlas"].data
        flat = np.empty(len(layer) * 2)
        layer.foreach_get("uv", flat)
        flat[1::2] *= 1 - STRIP
        layer.foreach_set("uv", flat)


def choose(shapes):
    bpy.ops.object.select_all(action="DESELECT")
    for shape in shapes:
        shape.select_set(True)
    bpy.context.view_layer.objects.active = shapes[0]


def baked(shapes):
    image = bpy.data.images.new("atlas", ATLAS, ATLAS)
    scene = bpy.context.scene
    scene.render.engine, scene.cycles.samples = "CYCLES", 1
    scene.render.bake.margin, scene.render.bake.use_clear = 14, False
    scene.view_settings.view_transform = "Standard"
    for shape in shapes:
        nodes = shape.data.materials[0].node_tree.nodes
        target = nodes.new("ShaderNodeTexImage")
        target.image = image
        nodes.active = target
        choose([shape])
        bpy.ops.object.bake(type="EMIT")
    image.filepath_raw, image.file_format = str(OUT / "atlas.png"), "PNG"
    image.save()


def skin_at(shape, picture, chosen):
    """The mean colour of the picture at some points, as the renderer sees it."""
    pixels = pixels_of(picture)
    height, width = pixels.shape[:2]
    layer, tones = shape.data.uv_layers["source"].data, []
    for loop in shape.data.loops:
        if chosen[loop.vertex_index]:
            u, v = layer[loop.index].uv
            tones.append(pixels[int(v * height) % height, int(u * width) % width, :3])
    tone = np.median(tones, 0)
    return np.where(tone <= 0.04045, tone / 12.92, ((tone + 0.055) / 1.055) ** 2.4)


# --- Fewer triangles ------------------------------------------------------------


def lightened(shape, target, freedom):
    """Fewer triangles where the freedom is high, none taken where it is zero."""
    group = shape.vertex_groups.new(name="free")
    for index, value in enumerate(freedom):
        group.add([index], float(value), "REPLACE")
    now = sum(len(face.vertices) - 2 for face in shape.data.polygons)
    if now > target:
        modifier = shape.modifiers.new("light", "DECIMATE")
        modifier.ratio, modifier.vertex_group, modifier.vertex_group_factor = target / now, "free", 1
        choose([shape])
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    print("LIGHT", shape.name, now, "->", sum(len(face.vertices) - 2 for face in shape.data.polygons))


def face_freedom(spots):
    """The eyes, the brows, the nose and the mouth keep every point. The back of the skull gives most."""
    front = 1 - smooth(spots[:, 1], -0.36, -0.1)
    chin = SET["face"]["chin"]
    face = front * (1 - smooth(spots[:, 2], 0.42, 0.6)) * smooth(spots[:, 2], chin - 0.11, chin + 0.02)
    ears = smooth(abs(spots[:, 0]), 0.5, 0.56) * 0.4
    free = np.clip(1 - face - ears, 0, 1) * smooth(spots[:, 2], spots[:, 2].min() + 1e-3, spots[:, 2].min() + 0.12)
    if SET.get("bare"):
        # No hair hides this skull: it stays round.
        free *= 1 - 0.7 * smooth(spots[:, 2], -0.35, 0)
    return np.where(free < (0.05 if SET.get("bare") else 0.3), 0, free)


def body_freedom(spots):
    end = SET["hand"]["arm"]
    return (1 - smooth(abs(spots[:, 0]), end - 0.02, end - 2e-3)) * (1 - smooth(spots[:, 2], spots[:, 2].max() - 0.03, spots[:, 2].max() - 1e-3))


def hand_freedom(spots):
    """The rim of the wrist stays, and the fingers keep more than the palm. The thumb stands apart, toward the front."""
    along = -spots[:, 0] - SET["hand"]["arm"]
    thumb = 1 - smooth(spots[:, 1], spots[:, 1].min() + 0.03, spots[:, 1].min() + 0.06)
    return smooth(along, 2e-3, 0.02) * (1 - 0.35 * np.maximum(smooth(along, 0.08, 0.13), thumb))


# --- The hair -------------------------------------------------------------------


def mirrored(hair):
    """The left side of the hair is the clean one: it serves for both."""
    choose([hair])
    modifier = hair.modifiers.new("twin", "MIRROR")
    modifier.use_bisect_axis[0], modifier.merge_threshold = True, 0.004
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    # What the middle did not join.
    bm = bmesh.new()
    bm.from_mesh(hair.data)
    slits = [v for v in bm.verts if v.is_boundary and abs(v.co.x) < 0.012]
    bmesh.ops.remove_doubles(bm, verts=slits, dist=0.012)
    bm.to_mesh(hair.data)
    bm.free()


def around_ears(locks):
    """The model leaves an arch for the ear, too far forward for this head. Its sides slide back until the ear stands in it."""
    x, y, z = locks.T
    side = smooth(abs(x), 0.25, 0.45) * (1 - smooth(z, 0.3, 0.85)) * (1 - smooth(y, -0.09, 0.36))
    moved = locks.copy()
    moved[:, 1] += SET["earShift"] * side
    return moved


def height_over(head):
    """A function that gives how high points stand over the skin, and the way out. The ears do not count."""
    spots, (wide, top) = points(head), SET["face"]["ears"]
    solid = [tuple(f.vertices) for f in head.data.polygons if all(abs(spots[v][0]) < wide or spots[v][2] > top for v in f.vertices)]
    skull = BVHTree.FromPolygons([tuple(v) for v in spots], solid)

    def above(points_):
        """Height over the skin, and the way out."""
        found = [skull.find_nearest(Vector(spot)) for spot in points_]
        way = np.array([hit[1] for hit in found])
        return ((points_ - np.array([hit[0] for hit in found])) * way).sum(1), way

    return above


def closest(cap, start, above):
    """The size, the depth and the height that lay a hollow shape on the skin, as close as it goes."""
    best = (1e9,)
    size, back, lift = start
    for step in (0.08, 0.03, 0.01):
        for ds in (-2, -1, 0, 1, 2):
            for dy in (-2, -1, 0, 1, 2):
                for dz in (-2, -1, 0, 1, 2):
                    tried = (size + ds * step / 2, back + dy * step, lift + dz * step)
                    over = above(cap * tried[0] + (0, tried[1], tried[2]))[0]
                    cost = np.where(over < 0.01, 6 * (0.01 - over), over - 0.01).mean()
                    best = min(best, (cost, tried))
        size, back, lift = best[1]
    print("LAID", best)
    return size, np.array([0, back, lift])


def lay_hair(hair, head):
    """Put the hollow hair on the skull, then nothing left under the skin."""
    above, locks = height_over(head), points(hair)
    if "knot" in SET:
        size, place = closest(locks[locks[:, 2] > 0.1][::6], SET["hair"], above)
        locks = combed(hair, locks * size + place, above)
    elif "cut" in SET:
        locks = settled(hair, shaped(locks, SET["cut"]), above, SET["cut"])
    elif "reach" in SET:
        locks = reached(locks, above)
    else:
        # Thick locks that stand off the skull: as close as they go would be too close.
        locks = locks * SET["hair"][0] + (0, *SET["hair"][1:])
        raised(locks, above)
    hair.data.vertices.foreach_set("co", locks.ravel())


def lay_beard(beard, head):
    """The beard goes on the jaw the same way. Its inner side touches the skin."""
    above, hairs = height_over(head), points(beard)
    if "marks" in SET and "off" in SET["marks"]:
        hairs = settled(beard, on_marks(hairs), above, SET["marks"])
    elif "marks" in SET:
        hairs = against(beard, on_marks(hairs), above)
    else:
        size, place = closest(hairs[::5], SET["beard"], above)
        hairs = hairs * size + place
        raised(hairs, above)
    beard.data.vertices.foreach_set("co", hairs.ravel())


def reached(locks, above):
    """Hair whose proportions the author's tool changed: the nape shortens and comes to the neck, and the cut reaches from the forehead to the back."""
    reach, (size, _, lift) = SET["reach"], SET["hair"]
    locks = locks.copy()
    low = locks[:, 2] < reach["under"]
    locks[low, 2] = reach["under"] + (locks[low, 2] - reach["under"]) * reach["share"]
    locks = locks * size + (0, 0, lift)
    x, y, z = locks.T
    top = reach["front"] + (reach["back"] - reach["front"]) * smooth(y, -0.65, 0.2)
    side = reach["sides"] + (reach["back"] - reach["sides"]) * smooth(y, -0.3, 0.3)
    side = side + reach["left"] * smooth(x, 0.25, 0.5) * (1 - smooth(y, -0.05, 0.4))
    high = smooth(z, 0.25, 0.6)
    locks[:, 1] += top * high + side * (1 - high)
    over, _ = above(locks)
    locks[:, 1] -= smooth(-z, -0.1, 0.45) * smooth(locks[:, 1], 0, 0.35) * reach["nape"] * np.clip(over - 0.06, 0, 0.45)
    raised(locks, above)
    return locks


def shaped(locks, cut):
    """Each axis takes its own size, for the author's tool flattens the depth. `hang` sends the tail behind the neck, `sides` slides what hangs before the ears."""
    locks = locks * cut["size"] + cut["place"]
    if "hang" in cut:
        locks[:, 1] += np.interp(locks[:, 2], *cut["hang"])
    if "sides" in cut:
        share = smooth(abs(locks[:, 0]), 0.25, 0.48) * (1 - smooth(locks[:, 2], *cut["upto"]))
        locks[:, 1] += share * (np.interp(locks[:, 1], *cut["sides"]) - locks[:, 1])
    return locks


def settled(shape, locks, above, cut):
    """The inner side of the hair comes out of the skin, and no further from it than `off`, by height. In front it touches the forehead. The outer side follows."""
    ends = np.array([edge.vertices[:] for edge in shape.data.edges])

    def facing(way):
        shape.data.vertices.foreach_set("co", locks.ravel())
        shape.data.update()
        return (np.array([vert.normal for vert in shape.data.vertices]) * way).sum(1)

    def shared(values):
        """Each point and its neighbours."""
        total = values.copy()
        np.add.at(total, ends[:, 0], values[ends[:, 1]])
        np.add.at(total, ends[:, 1], values[ends[:, 0]])
        return total

    def by_parts(points_):
        return (slice(start, start + 1000) for start in range(0, len(points_), 1000))

    inner = np.flatnonzero(facing(above(locks)[1]) < -0.3)
    pull = np.empty((len(locks), len(inner)), np.float32)
    for part in by_parts(locks):
        gap = ((locks[part, None] - locks[inner][None]) ** 2).sum(2)
        pull[part] = np.exp((gap.min(1, keepdims=True) - gap) / 0.1**2)
    pull /= pull.sum(1, keepdims=True)
    for _ in range(8):
        over, way = above(locks[inner])
        most = 0.006 + (np.interp(locks[inner, 2], *cut["off"]) - 0.006) * smooth(locks[inner, 1], -0.45, -0.1)
        move = np.where(over < 0.004, 0.004 - over, np.minimum(most - over, 0))
        locks = locks + 0.8 * pull @ (move[:, None] * way)
    # Where the two sides crossed, the outer one goes back over the inner one.
    over, way = above(locks)
    outer = np.setdiff1d(np.flatnonzero(facing(way) > 0.2), inner)
    lift = np.zeros((len(locks), 1))
    for part in by_parts(outer):
        mine = outer[part]
        gap = locks[mine][:, None] - locks[inner][None]
        along = (gap * way[mine][:, None]).sum(2)
        beside = np.sqrt(np.maximum((gap**2).sum(2) - along**2, 0))
        under = np.where((beside < 0.03) & (abs(along) < 0.15), over[inner][None], -1).max(1)
        lift[mine, 0] = np.maximum(under + 0.015 - over[mine], 0)
    spread, count = lift, shared(np.ones((len(locks), 1)))
    for _ in range(4):
        spread = np.maximum(shared(spread) / count, lift)
    return locks + way * spread


def on_marks(hairs):
    """The landmarks of the beard go on those of the face."""
    x, y, z = hairs.T
    marks = SET["marks"]
    return np.stack([np.sign(x) * np.interp(abs(x), *marks["x"]), np.interp(y, *marks["y"]), np.interp(z, *marks["z"])], 1)


def against(beard, hairs, above):
    """The inner side of the beard comes against the skin, and the outer side follows it."""
    ends = np.array([edge.vertices[:] for edge in beard.data.edges])

    def facing(way):
        beard.data.vertices.foreach_set("co", hairs.ravel())
        beard.data.update()
        return (np.array([vert.normal for vert in beard.data.vertices]) * way).sum(1)

    def shared(values):
        """Each point and its neighbours."""
        total = values.copy()
        np.add.at(total, ends[:, 0], values[ends[:, 1]])
        np.add.at(total, ends[:, 1], values[ends[:, 0]])
        return total

    count = shared(np.ones((len(hairs), 1)))
    for _ in range(6):
        over, way = above(hairs)
        held = (facing(way) < -0.3).astype(float)[:, None]
        move = (0.002 - over)[:, None] * way * held
        for _ in range(40):
            move, held = shared(move) / count, shared(held) / count
        hairs = hairs + 0.8 * move / np.maximum(held, 1e-6)
    over, way = above(hairs)
    thin = (facing(way) > 0.3) & (over < 0.03)
    hairs[thin] += way[thin] * (0.03 - over[thin])[:, None]
    return hairs


def widened(head, share):
    """Larger eyes: everything around each one goes away from its middle, less and less up to the brow and the nose."""
    spots = points(head)
    moved = spots.copy()
    for side in (1, -1):
        seed = (abs(spots[:, 0] - side * SET["eye"][0]) < 0.05) & (abs(spots[:, 2] - SET["eye"][1]) < 0.05) & (spots[:, 1] < -0.2)
        centre, radius = sphere_of(spots[seed])
        way = spots - centre
        far = np.linalg.norm(way, axis=1) / radius
        moved += way * ((share - 1) * (1 - smooth(far, 1.15, 2)) * (spots[:, 1] < -0.2))[:, None]
    head.data.vertices.foreach_set("co", moved.ravel())


def raised(locks, above):
    """Nothing stays under the skin."""
    over, way = above(locks)
    buried = (over < 0.012) & (locks[:, 2] > -0.3)
    locks[buried] += way[buried] * (0.012 - over[buried])[:, None]


def combed(hair, locks, above):
    """The hair pulled back into a ponytail: around the ears, then flat at the top."""
    height, _ = above(locks)
    slid = around_ears(locks)
    over, way = above(slid)
    # What slid keeps its height over the skin. The correction is shared between neighbours, or the locks would crumple.
    fix = np.where(np.linalg.norm(slid - locks, axis=1) > 1e-6, height - over, 0)[:, None] * way
    ends = np.array([edge.vertices[:] for edge in hair.data.edges])
    count = np.bincount(ends.ravel(), minlength=len(locks))[:, None]
    for _ in range(25):
        total = np.zeros_like(fix)
        np.add.at(total, ends[:, 0], fix[ends[:, 1]])
        np.add.at(total, ends[:, 1], fix[ends[:, 0]])
        fix = total / np.maximum(count, 1)
    locks = slid + fix
    raised(locks, above)
    # At the top of the head, two locks gape. They come down, and keep their order: laid flat, they would show through each other.
    over, way = above(locks)
    gap = np.linalg.norm(locks[:, None, :2] - locks[None, :, :2], axis=2)
    near = np.exp(-((gap / 0.09) ** 2)) * (locks[:, 2] > 0.85)
    crown = (1 - smooth(np.linalg.norm(locks[:, :2] - (0, 0.1), axis=1), 0.18, 0.42)) * (locks[:, 2] > 0.85)
    shared = near @ over / np.maximum(near.sum(1), 1e-9)
    locks += way * (0.65 * crown * (shared - over))[:, None]
    # A scrap hangs under the knot, before the tail: it goes back up under the hair.
    scrap = (locks[:, 2] < -0.24) & (locks[:, 2] > -0.42)
    locks[:, 2] += scrap * (1 - smooth(locks[:, 1], 0.42, 0.5)) * (-0.24 - locks[:, 2])
    return locks


# --- Leaving Blender --------------------------------------------------------------


def arrays(shape):
    """Points cut along the unfolding, triangles, and what holds each point."""
    data = shape.data
    data.calc_loop_triangles()
    loops = np.empty(len(data.loops), int)
    data.loops.foreach_get("vertex_index", loops)
    uv = np.empty(len(data.loops) * 2)
    data.uv_layers["atlas"].data.foreach_get("uv", uv)
    tris = np.empty(len(data.loop_triangles) * 3, int)
    data.loop_triangles.foreach_get("loops", tris)
    keys = np.c_[loops, (uv.reshape(-1, 2) * 1e6).round()]
    _, first, back = np.unique(keys, axis=0, return_index=True, return_inverse=True)
    lip = np.zeros(len(data.vertices), int)
    if "lip" in data.attributes:
        data.attributes["lip"].data.foreach_get("value", lip)
    owner = loops[first]
    return {"points": points(shape)[owner], "uv": uv.reshape(-1, 2)[first], "tris": back.ravel()[tris], "lip": lip[owner]}


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    head, head_picture = load(SET["head"])
    body, body_picture = load(SET["body"])
    hair, hair_picture = load(SET["hairModel"])
    hand, hand_picture = load(SET["hand"]["model"])
    size, place = lay_over(points(head), points(body))
    lay_hand(hand, body)
    if "knot" in SET:
        mirrored(hair)
    lay_hair(hair, head)
    beard, beard_picture = load(SET["beardModel"]) if "beardModel" in SET else (None, None)
    if beard:
        lay_beard(beard, head)
    if "eyesWider" in SET:
        widened(head, SET["eyesWider"])
    marks = cut_face(head)
    seam = (SET["neck"] - place[2]) / size
    gap = 0.002
    keep_side(head, seam + gap / size, True)
    keep_side(body, SET["neck"] - gap, False)
    keep_beyond(body, SET["hand"]["arm"] - gap / 2, False)
    keep_beyond(hand, SET["hand"]["arm"] + gap / 2, True)
    tones = [
        skin_at(head, head_picture, points(head)[:, 2] < seam + 0.06),
        skin_at(body, body_picture, points(body)[:, 2] > SET["neck"] - 0.015),
        skin_at(body, body_picture, abs(points(body)[:, 0]) > SET["hand"]["arm"] - 0.02),
        skin_at(hand, hand_picture, points(hand)[:, 0] > -SET["hand"]["arm"] - 0.02),
    ]
    print("TONES", tones)
    body.data.materials[0].node_tree.nodes["gain"].inputs[1].default_value = tuple(tones[0] / tones[1])
    hand.data.materials[0].node_tree.nodes["gain"].inputs[1].default_value = tuple(tones[0] / tones[1] * tones[2] / tones[3])

    if "marks" in SET:
        # Hair and beard come from two models: one brown for both.
        every = lambda shape: np.ones(len(shape.data.vertices), bool)
        beard.data.materials[0].node_tree.nodes["gain"].inputs[1].default_value = tuple(skin_at(hair, hair_picture, every(hair)) / skin_at(beard, beard_picture, every(beard)))

    parts = [(head, FACE_DENSITY * size), (body, 1), (hand, 2), (hair, 2 * size)]
    parts += [(beard, 2 * size)] if beard else []
    unfolded(parts)
    baked([shape for shape, _ in parts])
    lightened(head, SET["triangles"]["head"], face_freedom(points(head)))
    lightened(body, SET["triangles"]["body"], body_freedom(points(body)))
    lightened(hand, SET["triangles"]["hand"], hand_freedom(points(hand)))
    lightened(hair, SET["triangles"]["hair"], np.ones(len(hair.data.vertices)))
    named = {"head": head, "body": body, "hand": hand, "hair": hair}
    if beard:
        lightened(beard, SET["triangles"]["beard"], np.ones(len(beard.data.vertices)))
        named["beard"] = beard
    kept = {f"{name}_{key}": value for name, shape in named.items() for key, value in arrays(shape).items()}
    for index, eye in enumerate(marks["eyes"]):
        kept.update({f"eye{index}_{key}": value for key, value in eye.items()})
    np.savez(OUT / "parts.npz", size=size, place=place, mouth=marks["mouth"], strip=STRIP, **kept)


main()
