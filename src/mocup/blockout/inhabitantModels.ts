import type { ResourceManager, Scene, SceneNode, World } from '@naanouff/w3dts-core';
import type { InhabitantBody, InhabitantLayout, InhabitantRole } from '../layout';
import { SLEEP_CLIP } from '../../gameView/inhabitantClip';
import { isStrideClip } from './locomotionPlayback';
import { groundSleepClip, kneelClip, sitClip } from './sleepClip';
import { retargetClip, retargetIdleClip } from './retargetIdleClip';
import { parseAnimBanque, type SkinnedGlbClip, type SkinnedGlbMesh } from './skinnedGlb';
import { InhabitantLookComponent } from './inhabitantLook';
import { InhabitantIkComponent } from './inhabitantIk';
import { spawnInhabitantTools } from './inhabitantTools';
import { loadToolModels, type ToolModels } from './toolModels';
import { closeLoop, loopWorkClip } from './workClips';
import { applyPose } from './spawn';
import { fetchModelBuffer } from './modelPrefetch';
import { loadSkinnedModel, spawnSkinnedModel, type SkinnedModel } from './skinnedModel';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const ADULT_GROUND_SINK = 0.02;
export const MALE_IDLE_CLIP = 'Short_Breathe_and_Look_Around';
export const WALK_CLIP = 'Walking';
export const ANIM_BANQUE_URL = '/models/anim-banque.glb';
export const WORK_BANK_URL = '/models/anim-metiers.glb';
const TURN_CLIPS = new Set(['Idle_Turn_Left', 'Idle_Turn_Right']);
export const ADOLESCENT_SCALE = 0.9;
export const CHILD_SCALE = 0.72;

export type CharacterModelRef = {
  id: InhabitantBody;
  url: string;
};

const MALE_MODEL: CharacterModelRef = {
  id: 'corps-h-adulte',
  url: '/models/corps-h-adulte.glb',
};

export function characterModelForPerson(person: InhabitantLayout): CharacterModelRef {
  return { id: person.body, url: `/models/${person.body}.glb` };
}

export function characterIdleClipForRole(_role: InhabitantRole): string {
  return MALE_IDLE_CLIP;
}

export function characterWalkClipForRole(_role: InhabitantRole): string {
  return WALK_CLIP;
}

export function assembleCharacterClips(
  body: InhabitantBody,
  nativeClips: readonly SkinnedGlbClip[],
  retargetedIdle: SkinnedGlbClip,
  bankClips: readonly SkinnedGlbClip[] = []
): SkinnedGlbClip[] {
  const walk = clipNamed(nativeClips, WALK_CLIP);
  const extras = bankClips.filter((clip) => clip.name !== MALE_IDLE_CLIP && clip.name !== WALK_CLIP);
  if (body === MALE_MODEL.id) {
    return [
      retargetedIdle,
      walk,
      ...nativeClips.filter((clip) => clip.name !== MALE_IDLE_CLIP && clip.name !== WALK_CLIP),
      ...extras.filter((clip) => !nativeClips.some((native) => native.name === clip.name)),
    ];
  }
  return [retargetedIdle, walk, ...extras];
}

export function characterScaleForModel(id: InhabitantBody): number {
  if (id === 'corps-h-adolescent' || id === 'corps-f-adolescente') return ADOLESCENT_SCALE;
  if (id === 'corps-h-enfant' || id === 'corps-f-enfant') return CHILD_SCALE;
  return 1;
}

export function characterPlacement(input: {
  groundY: number;
  minY: number;
  maxY: number;
  x: number;
  z: number;
  yaw: number;
  scale: number;
}): { x: number; y: number; z: number; yaw: number; scale: number } {
  return {
    x: input.x,
    y: input.groundY - input.minY * input.scale - ADULT_GROUND_SINK,
    z: input.z,
    yaw: input.yaw,
    scale: input.scale,
  };
}

export async function spawnCharacterInhabitants(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  people: readonly InhabitantLayout[]
): Promise<number[]> {
  const skinnedCache = new Map<string, Awaited<ReturnType<typeof loadSkinnedModel>>>();
  const maleSource = await loadSkinnedModel(resourceManager, device, MALE_MODEL);
  skinnedCache.set(MALE_MODEL.id, maleSource);
  const maleIdle = idleClipFrom(maleSource.parsed.clips, MALE_IDLE_CLIP);
  const bank = parseAnimBanque(await fetchModelBuffer(ANIM_BANQUE_URL));
  const workBank = parseAnimBanque(await fetchModelBuffer(WORK_BANK_URL));
  const tools = await loadToolModels(resourceManager, device);
  const entities: number[] = [];

  for (const [index, person] of people.entries()) {
    const model = characterModelForPerson(person);
    const idleClipName = characterIdleClipForRole(person.role);
    const groundY = sampleValleyHeight(field, person.x, person.z);

    let loaded = skinnedCache.get(model.id);
    if (!loaded) {
      loaded = await loadSkinnedModel(resourceManager, device, model);
      skinnedCache.set(model.id, loaded);
    }

    const idleClip =
      model.id === MALE_MODEL.id
        ? idleClipFrom(loaded.parsed.clips, MALE_IDLE_CLIP)
        : retargetIdleClip(maleSource.parsed.nodes, maleIdle, loaded.parsed.nodes);
    const { nodes } = loaded.parsed;
    const bankClips = bank.clips.map((clip) => {
      const fitted = retargetClip(bank.nodes, clip, nodes, {
        dropHipsRotation: TURN_CLIPS.has(clip.name),
      });
      return isStrideClip(clip.name) ? closeLoop(fitted) : fitted;
    });
    const tradeClips = workBank.clips.map((clip) => {
      const fitted = retargetClip(workBank.nodes, clip, nodes);
      return clip.name === SLEEP_CLIP ? groundSleepClip(fitted, nodes) : loopWorkClip(fitted, nodes);
    });
    const clips = assembleCharacterClips(model.id, loaded.parsed.clips, idleClip, [
      ...bankClips,
      ...tradeClips,
      sitClip(clipNamed(tradeClips, SLEEP_CLIP), nodes),
      kneelClip(clipNamed(bankClips, 'Pull_Radish')),
    ]);

    const pose = characterPlacement({
      groundY,
      minY: loaded.parsed.min[1],
      maxY: loaded.parsed.max[1],
      x: person.x,
      z: person.z,
      yaw: person.yaw,
      scale: characterScaleForModel(model.id),
    });
    entities.push(
      spawnSkinnedAdult(
        scene,
        world,
        resourceManager,
        device,
        `Inhabitant${index}`,
        loaded,
        pose,
        clips,
        idleClipName,
        tools
      )
    );
  }

  return entities;
}

function idleClipFrom(clips: SkinnedGlbClip[], name: string): SkinnedGlbClip {
  const clip = clips.find((entry) => entry.name === name);
  if (!clip) {
    throw new Error(`Le clip ${name} est absent du modèle homme.`);
  }
  return clip;
}

function spawnSkinnedAdult(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  name: string,
  loaded: SkinnedModel,
  pose: { x: number; y: number; z: number; yaw: number; scale: number },
  clips: SkinnedGlbClip[],
  idleClip: string,
  toolModels: ToolModels
): number {
  const { root, nodes } = spawnSkinnedModel(
    { scene, world, resourceManager, device },
    name,
    loaded,
    clipsStartingWith(clips, idleClip)
  );
  applyPose(world, root, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [pose.scale, pose.scale, pose.scale],
  });
  const neck = nodes.find((_, index) => loaded.parsed.nodes[index]?.name === 'neck');
  const head = nodes.find((_, index) => loaded.parsed.nodes[index]?.name === 'Head');
  if (!neck || !head) {
    throw new Error('Le squelette du personnage n’a pas de cou ou de tête.');
  }
  world.addComponent(root.entityId, new InhabitantLookComponent(neck.entityId, head.entityId));
  const bones = armBones(nodes, loaded.parsed.nodes);
  const tools = spawnInhabitantTools(scene, world, toolModels, name, bones);
  world.addComponent(
    root.entityId,
    new InhabitantIkComponent(
      bones.leftArm.entityId,
      bones.leftForeArm.entityId,
      bones.leftHand.entityId,
      bones.rightArm.entityId,
      bones.rightForeArm.entityId,
      bones.rightHand.entityId,
      tools,
      null
    )
  );
  return root.entityId;
}

function armBones(
  nodes: readonly SceneNode[],
  parsed: SkinnedGlbMesh['nodes']
): {
  leftArm: SceneNode;
  leftForeArm: SceneNode;
  leftHand: SceneNode;
  rightArm: SceneNode;
  rightForeArm: SceneNode;
  rightHand: SceneNode;
} {
  const named = (bone: string): SceneNode => {
    const node = nodes.find((_, index) => parsed[index]?.name === bone);
    if (!node) {
      throw new Error(`Le squelette du personnage n’a pas d’os ${bone}.`);
    }
    return node;
  };
  return {
    leftArm: named('LeftArm'),
    leftForeArm: named('LeftForeArm'),
    leftHand: named('LeftHand'),
    rightArm: named('RightArm'),
    rightForeArm: named('RightForeArm'),
    rightHand: named('RightHand'),
  };
}

function clipNamed(clips: readonly SkinnedGlbClip[], name: string): SkinnedGlbClip {
  const clip = clips.find((entry) => entry.name === name);
  if (!clip) {
    throw new Error(`Le clip ${name} est absent du modèle.`);
  }
  return clip;
}

function clipsStartingWith(clips: SkinnedGlbClip[], name: string): SkinnedGlbClip[] {
  const index = clips.findIndex((clip) => clip.name === name);
  if (index < 0) {
    throw new Error(`Le clip ${name} est absent du modèle homme.`);
  }
  if (index === 0) return clips;
  return [clips[index]!, ...clips.filter((_, clipIndex) => clipIndex !== index)];
}
