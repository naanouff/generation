"""Bring Mixamo gestures to the skeleton of the cut scene bank.

blender -b --factory-startup --python scripts/retarget-mixamo.py -- "Sitting Idle.fbx=Sitting_Idle" "Kneeling.fbx=Kneeling"

Writes documentation/mocup/models/anim-mixamo-source.glb: a skeleton and its clips, no mesh.
Then run: node scripts/extract-anim-banque.mjs
"""
import json
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

MODELS = Path(__file__).resolve().parent.parent / "documentation" / "mocup" / "models"
SKELETON = MODELS / "anim-scenes-source.glb"
OUTPUT = MODELS / "anim-mixamo-source.glb"
# Blender stands on Z, the game on Y.
UPRIGHT = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0))).to_quaternion()

# Our bone: the Mixamo bone, then our child and theirs that show where the bone points.
BONES = {
    "Hips": ("Hips", None, None),
    "Spine02": ("Spine", None, None),
    "Spine01": ("Spine1", None, None),
    "Spine": ("Spine2", None, None),
    "neck": ("Neck", None, None),
    "Head": ("Head", None, None),
}
for side in ("Left", "Right"):
    BONES |= {
        f"{side}Shoulder": (f"{side}Shoulder", f"{side}Arm", f"{side}Arm"),
        f"{side}Arm": (f"{side}Arm", f"{side}ForeArm", f"{side}ForeArm"),
        f"{side}ForeArm": (f"{side}ForeArm", f"{side}Hand", f"{side}Hand"),
        f"{side}Hand": (f"{side}Hand", f"{side}HandMiddle1", f"{side}HandMiddle1"),
        f"{side}UpLeg": (f"{side}UpLeg", f"{side}Leg", f"{side}Leg"),
        f"{side}Leg": (f"{side}Leg", f"{side}Foot", f"{side}Foot"),
        f"{side}Foot": (f"{side}Foot", f"{side}ToeBase", f"{side}ToeBase"),
        f"{side}ToeBase": (f"{side}ToeBase", None, None),
    }


def read_skeleton():
    data = SKELETON.read_bytes()
    size = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20 : 20 + size])
    keep = ("name", "children", "translation", "rotation", "scale")
    nodes = [{key: node[key] for key in keep if key in node} for node in doc["nodes"]]
    roots = doc["scenes"][doc.get("scene", 0)]["nodes"]
    return nodes, roots


def rest_pose(nodes, roots):
    """World rotation and place of every node, and its parent."""
    rest, parent = {}, {}

    def visit(index, turn, place):
        node = nodes[index]
        x, y, z, w = node.get("rotation", (0, 0, 0, 1))
        here = place + turn @ Vector(node.get("translation", (0, 0, 0)))
        own = turn @ Quaternion((w, x, y, z))
        rest[node["name"]] = (own, here)
        for child in node.get("children", []):
            parent[nodes[child]["name"]] = node["name"]
            visit(child, own, here)

    for root in roots:
        visit(root, Quaternion(), Vector())
    return rest, parent


def order_of(nodes, roots):
    names = []

    def visit(index):
        names.append(nodes[index]["name"])
        for child in nodes[index].get("children", []):
            visit(child)

    for root in roots:
        visit(root)
    return names


def retarget(path, rest, parent, order):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(path))
    rig = next(item for item in bpy.data.objects if item.type == "ARMATURE")
    start, end = (round(value) for value in bpy.data.actions[0].frame_range)
    scene = bpy.context.scene

    def theirs(name):
        return rig.pose.bones[f"mixamorig:{name}"]

    def turned(matrix):
        return UPRIGHT @ (rig.matrix_world @ matrix).to_quaternion()

    def placed(vector):
        return UPRIGHT @ (rig.matrix_world @ vector)

    # The gesture is told from the rest pose: a limb that rests elsewhere is first laid along theirs.
    base = {}
    for bone, (source, child, source_child) in BONES.items():
        own = rest[bone][0]
        if child:
            ours = rest[child][1] - rest[bone][1]
            wanted = placed(theirs(source_child).bone.head_local) - placed(theirs(source).bone.head_local)
            own = ours.rotation_difference(wanted) @ own
        base[bone] = turned(theirs(source).bone.matrix_local).inverted() @ own
    grown = rest["Hips"][1].y / placed(theirs("Hips").bone.head_local).y

    rotations = {bone: [] for bone in BONES}
    hips = []
    for frame in range(start, end + 1):
        scene.frame_set(frame)
        world = {}
        for bone in order:
            above = world.get(parent.get(bone), Quaternion())
            if bone in BONES:
                world[bone] = turned(theirs(BONES[bone][0]).matrix) @ base[bone]
                local = above.inverted() @ world[bone]
                track = rotations[bone]
                if track and track[-1].dot(local) < 0:
                    local.negate()
                track.append(local)
            else:
                up = rest[parent[bone]][0] if bone in parent else Quaternion()
                world[bone] = above @ up.inverted() @ rest[bone][0]
        place = placed(theirs("Hips").head) * grown
        hips.append(place)
    # The actor stands where the hips start: the studio places the body there.
    first = hips[0].copy()
    hips = [Vector((place.x - first.x, place.y, place.z - first.z)) for place in hips]
    fps = scene.render.fps / scene.render.fps_base
    return [index / fps for index in range(end - start + 1)], rotations, hips


def write(nodes, roots, clips):
    views, accessors, animations, blob = [], [], [], b""
    index_of = {node["name"]: index for index, node in enumerate(nodes)}

    def add(values, kind, bounds=None):
        nonlocal blob
        chunk = struct.pack(f"<{len(values)}f", *values)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(chunk)})
        width = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}[kind]
        accessors.append({"bufferView": len(views) - 1, "componentType": 5126, "count": len(values) // width, "type": kind} | (bounds or {}))
        blob += chunk
        return len(accessors) - 1

    for name, (times, rotations, hips) in clips.items():
        clock = add(times, "SCALAR", {"min": [times[0]], "max": [times[-1]]})
        samplers, channels = [], []

        def track(bone, path, values, kind):
            samplers.append({"input": clock, "output": add(values, kind), "interpolation": "LINEAR"})
            channels.append({"sampler": len(samplers) - 1, "target": {"node": index_of[bone], "path": path}})

        track("Hips", "translation", [part for place in hips for part in place], "VEC3")
        for bone, turns in rotations.items():
            track(bone, "rotation", [part for q in turns for part in (q.x, q.y, q.z, q.w)], "VEC4")
        animations.append({"name": name, "samplers": samplers, "channels": channels})

    doc = {
        "asset": {"version": "2.0", "generator": "retarget-mixamo.py"},
        "scene": 0,
        "scenes": [{"nodes": roots}],
        "nodes": nodes,
        "animations": animations,
        "accessors": accessors,
        "bufferViews": views,
        "buffers": [{"byteLength": len(blob)}],
    }
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    head = struct.pack("<III", 0x46546C67, 2, 28 + len(text) + len(blob)) + struct.pack("<II", len(text), 0x4E4F534A)
    OUTPUT.write_bytes(head + text + struct.pack("<II", len(blob), 0x004E4942) + blob)


def main():
    nodes, roots = read_skeleton()
    rest, parent = rest_pose(nodes, roots)
    order = order_of(nodes, roots)
    clips = {}
    for argument in sys.argv[sys.argv.index("--") + 1 :]:
        path, name = argument.rsplit("=", 1)
        clips[name] = retarget(Path(path), rest, parent, order)
        print(f"{name}: {len(clips[name][0])} images, hips from {clips[name][2][0].y:.2f} m")
    write(nodes, roots, clips)


main()
