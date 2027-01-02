import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES = join(ROOT, 'documentation', 'mocup', 'models');
const RUNTIME = join(ROOT, 'public', 'models');

const PLAYED_CLIPS = [
  'Casual_Walk',
  'Walking_Woman',
  'Skip_Forward',
  'Injured_Walk',
  'Running',
  'Run_02',
  'Run_03',
  'Idle_Turn_Left',
  'Idle_Turn_Right',
  'Idle_3',
  'Idle_4',
  'Idle_7',
  'Idle_9',
  'Long_Breathe_and_Look_Around',
  'Short_Breathe_and_Look_Around',
  'Attack',
  'Collect_Object',
  'Pull_Radish',
  'Archery_Shot',
];

const WORK_CLIPS = ['coupe_arbre_hache', 'Heavy_Hammer_Swing', 'Sleep_Normally'];

/** Gestes des cut scenes. Sans doigts ni échelles : trois fois plus léger, et rien n’y change. */
const SCENE_CLIPS = ['CrouchLookAroundBow', 'Female_Crouch_Pick_Fruit_Basket_Stand', 'Sit_Cross_Legged_on_Floor'];
const FINGER = /Hand(Thumb|Index|Middle|Ring|Pinky)/;

extractBank('friendly-3d-character-animate.glb', PLAYED_CLIPS, 'anim-banque.glb', playedOnly);
extractBank('caveman_adult_male.glb', WORK_CLIPS, 'anim-metiers.glb', playedOnly);
extractBank('anim-scenes-source.glb', SCENE_CLIPS, 'anim-scenes.glb', bodyOnly);
// Gestes Mixamo, déjà posés sur le même squelette par `retarget-mixamo.py`.
extractBank('anim-mixamo-source.glb', ['Sitting_Idle', 'Kneeling'], 'anim-mixamo.glb');

/** Ce que le jeu garde d’un clip en le recalant (`retargetClip`) : les rotations et le déplacement du bassin. */
function playedOnly(clip, nodes) {
  return keepChannels(clip, ({ target }) => target.path === 'rotation' || (target.path === 'translation' && nodes[target.node].name === 'Hips'));
}

/** La même chose, sans les doigts. */
function bodyOnly(clip, nodes) {
  return keepChannels(playedOnly(clip, nodes), ({ target }) => !FINGER.test(nodes[target.node].name));
}

function keepChannels(clip, keeps) {
  const kept = clip.channels.filter(keeps);
  return {
    name: clip.name,
    samplers: kept.map(({ sampler }) => clip.samplers[sampler]),
    channels: kept.map(({ target }, sampler) => ({ sampler, target })),
  };
}

function extractBank(sourceName, clipNames, runtimeName, trim = (clip) => clip) {
  const source = splitGlb(readFileSync(join(SOURCES, sourceName)));
  const animations = clipNames.map((name) => {
    const clip = (source.json.animations ?? []).find((entry) => entry.name === name);
    if (!clip) throw new Error(`Missing clip ${name}`);
    return trim(clip, source.json.nodes);
  });

  const accessorIds = new Set();
  for (const clip of animations) {
    for (const sampler of clip.samplers ?? []) {
      if (sampler.input !== undefined) accessorIds.add(sampler.input);
      if (sampler.output !== undefined) accessorIds.add(sampler.output);
    }
  }

  const accessors = [];
  const accessorMap = new Map();
  const bufferViews = [];
  const viewMap = new Map();
  const chunks = [];
  let binLength = 0;

  for (const accessorId of accessorIds) {
    const accessor = source.json.accessors[accessorId];
    if (accessor.bufferView === undefined) throw new Error(`Accessor ${accessorId} has no bufferView`);
    if (!viewMap.has(accessor.bufferView)) {
      const view = source.json.bufferViews[accessor.bufferView];
      const start = view.byteOffset ?? 0;
      const bytes = source.bin.subarray(start, start + view.byteLength);
      const aligned = pad4(binLength);
      if (aligned > binLength) {
        chunks.push(Buffer.alloc(aligned - binLength));
        binLength = aligned;
      }
      chunks.push(Buffer.from(bytes));
      viewMap.set(accessor.bufferView, bufferViews.length);
      bufferViews.push({
        buffer: 0,
        byteOffset: binLength,
        byteLength: view.byteLength,
        ...(view.byteStride ? { byteStride: view.byteStride } : {}),
      });
      binLength += view.byteLength;
    }
    accessorMap.set(accessorId, accessors.length);
    accessors.push({
      bufferView: viewMap.get(accessor.bufferView),
      byteOffset: accessor.byteOffset ?? 0,
      componentType: accessor.componentType,
      count: accessor.count,
      type: accessor.type,
      ...(accessor.max ? { max: accessor.max } : {}),
      ...(accessor.min ? { min: accessor.min } : {}),
    });
  }

  const json = {
    asset: source.json.asset ?? { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: source.json.scenes?.[source.json.scene ?? 0]?.nodes ?? [0] }],
    nodes: (source.json.nodes ?? []).map((node) => {
      const next = { name: node.name };
      if (node.children) next.children = node.children;
      if (node.translation) next.translation = node.translation;
      if (node.rotation) next.rotation = node.rotation;
      if (node.scale) next.scale = node.scale;
      return next;
    }),
    animations: animations.map((clip) => ({
      name: clip.name,
      samplers: (clip.samplers ?? []).map((sampler) => ({
        input: accessorMap.get(sampler.input),
        output: accessorMap.get(sampler.output),
        ...(sampler.interpolation ? { interpolation: sampler.interpolation } : {}),
      })),
      channels: clip.channels,
    })),
    accessors,
    bufferViews,
    buffers: [{ byteLength: pad4(binLength) }],
  };

  writeFileSync(join(RUNTIME, runtimeName), packGlb(json, Buffer.concat(chunks)));
}

function splitGlb(bytes) {
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binHeader = 20 + jsonLength;
  const binLength = bytes.readUInt32LE(binHeader);
  return { json, bin: bytes.subarray(binHeader + 8, binHeader + 8 + binLength) };
}

function packGlb(json, bin) {
  const jsonBytes = Buffer.from(JSON.stringify(json));
  const jsonPadded = Buffer.concat([jsonBytes, Buffer.alloc((4 - (jsonBytes.length % 4)) % 4, 0x20)]);
  const binPadded = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
  const total = 12 + 8 + jsonPadded.length + 8 + binPadded.length;
  const out = Buffer.alloc(total);
  out.writeUInt32LE(0x46546c67, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(total, 8);
  out.writeUInt32LE(jsonPadded.length, 12);
  out.writeUInt32LE(0x4e4f534a, 16);
  jsonPadded.copy(out, 20);
  const binHeader = 20 + jsonPadded.length;
  out.writeUInt32LE(binPadded.length, binHeader);
  out.writeUInt32LE(0x004e4942, binHeader + 4);
  binPadded.copy(out, binHeader + 8);
  return out;
}

function pad4(value) {
  return value + ((4 - (value % 4)) % 4);
}
