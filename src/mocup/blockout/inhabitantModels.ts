import { RenderableComponent, type Mesh, type ResourceManager, type Scene, type SceneNode, type World } from '@naanouff/w3dts-core';
import type { FormDeltas } from '../../avatar/shape';
import type { InhabitantBody, InhabitantLayout } from '../layout';
import { FISH_CLIP, KNEEL_CLIP, SIT_CLIP, SLEEP_CLIP } from '../../gameView/inhabitantClip';
import { isStrideClip } from './locomotionPlayback';
import { fishClip } from './fishClip';
import { aboveGround } from './aboveGround';
import { groundSleepClip, kneelClip, sitClip } from './sleepClip';
import { retargetClip, retargetIdleClip } from './retargetIdleClip';
import { parseAnimBanque, parseSkinnedGlb, type SkinnedGlbClip, type SkinnedGlbMesh } from './skinnedGlb';
import { AvatarComponent, statureOf } from './avatarBody';
import { AvatarFaceComponent } from './avatarFace';
import { BodyShapeComponent } from './bodyShape';
import { checkSharedSkeleton, closeUrl, detailedBodyUrl } from './detailedBodies';
import { InhabitantLookComponent } from './inhabitantLook';
import { InhabitantIkComponent } from './inhabitantIk';
import { LegBonesComponent, type LegBones } from './legBones';
import { createHairdresser, pieceSpans } from './hairdresser';
import { bareIndices, SLEEVE_DEPTH, sleevelessIndices, InhabitantOutfitComponent, joinSkinned, wearOutfit, type Hair, type Look } from './inhabitantOutfit';
import { spawnInhabitantTools } from './inhabitantTools';
import { createTailor, type Tailor } from './tailor';
import { loadToolModels, type ToolModels } from './toolModels';
import { lazyClip } from './lazyClip';
import { loadTravelLoads, spawnTravelLoad, travelLoadUrls, type TravelLoadModels } from './travelLoads';
import { closeLoop, loopWorkClip } from './workClips';
import { applyPose } from './spawn';
import { fetchModelBuffer, RETRY_MS } from './modelPrefetch';
import { loadSkinnedModel, skinnedMesh, spawnSkinnedModel, spawnWornModel, type Reshape, type SkinnedModel } from './skinnedModel';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const ADULT_GROUND_SINK = 0.02;
export const MALE_IDLE_CLIP = 'Short_Breathe_and_Look_Around';
export const WALK_CLIP = 'Walking';
export const ANIM_BANQUE_URL = '/models/anim-banque.glb';
export const WORK_BANK_URL = '/models/anim-metiers.glb';
export const SCENE_BANK_URLS = ['/models/anim-scenes.glb', '/models/anim-mixamo.glb'];
const TURN_CLIPS = new Set(['Idle_Turn_Left', 'Idle_Turn_Right']);
export const ADOLESCENT_SCALE = 0.9;
export const CHILD_SCALE = 0.72;

export type CharacterModelRef = {
  id: InhabitantBody;
  url: string;
};

/** Personne ne montre plus ce modèle : il donne l’attente qui respire à tous les corps. */
const IDLE_SOURCE = 'corps-h-adulte';

export function characterModelForPerson(person: InhabitantLayout): CharacterModelRef {
  return modelRef(person.body);
}

function modelRef(body: InhabitantBody): CharacterModelRef {
  return { id: body, url: `/models/${body}.glb` };
}

/** Un vêtement, ce qu’il laisse voir du corps, et leur forme réunie. */
type Garment = { model: SkinnedModel; body: Mesh; silhouette: Mesh; brim?: number };
type CharacterModel = {
  loaded: SkinnedModel;
  clips: SkinnedGlbClip[];
  hides: Garment;
  summer: Garment | null;
  travel: Garment | null;
  travelsDaily: boolean;
  shape: BodyShapeComponent | null;
  tailor: Tailor | null;
  hair: ({ model: SkinnedModel } & Pick<Hair, 'dress' | 'join'>) | null;
  /** Ce qu’un voyageur porte sur lui. */
  loads: TravelLoadModels | null;
};

/** Le corps, les tenues de peau et les habits de voyage de chacun. Tous partagent les mêmes os. */
type Wardrobe = {
  body: string;
  /** Un corps au crâne nu porte une coiffure par-dessus, prise dans ce fichier. */
  hair?: string;
  hides: string;
  summer?: string;
  travel?: string;
  /** Les habits de voyage sont aussi ceux de tous les jours. */
  travelsDaily?: boolean;
};

/** Les tenues à bonnet, et la hauteur de son bord, en mètres. */
const BRIMS: Readonly<Record<string, number>> = { 'tenue-peau-h-adulte': 1.72 };

const WARDROBES: Partial<Record<InhabitantBody, Wardrobe>> = {
  'corps-h-adulte': { body: 'corps-h-nu', hair: 'coiffures-h-adulte', hides: 'tenue-peau-h-adulte', summer: 'tenue-ete-h-adulte' },
  'corps-f-adulte': { body: 'corps-f-nu', hair: 'coiffures-f-adulte', hides: 'tenue-peau-f-adulte', summer: 'tenue-ete-f-adulte' },
  'corps-h-ancien': { body: 'corps-h-ancien', hides: 'tenue-peau-h-adulte', summer: 'tenue-ete-h-adulte' },
  'corps-f-ancienne': { body: 'corps-f-ancienne', hides: 'tenue-peau-f-adulte', summer: 'tenue-ete-f-adulte' },
  'corps-h-passant': {
    body: 'corps-h-nu',
    hair: 'coiffures-h-adulte',
    hides: 'tenue-peau-h-adulte',
    summer: 'tenue-ete-h-adulte',
    travel: 'tenue-voyage-h-adulte',
    travelsDaily: true,
  },
  'corps-f-passante': {
    body: 'corps-f-nu',
    hair: 'coiffures-f-adulte',
    hides: 'tenue-peau-f-adulte',
    summer: 'tenue-ete-f-adulte',
    travel: 'tenue-voyage-f-adulte',
    travelsDaily: true,
  },
  'corps-awa': {
    body: 'corps-awa',
    hides: 'tenue-peau-f-adulte',
    summer: 'tenue-ete-f-adulte',
    travel: 'tenue-voyage-f-adulte',
  },
  'corps-tor': {
    body: 'corps-tor',
    hides: 'tenue-peau-h-adulte',
    summer: 'tenue-ete-h-adulte',
    travel: 'tenue-voyage-h-adulte',
  },
  // La tunique des enfants est légère : elle sert toute l’année.
  'corps-h-enfant': { body: 'corps-h-enfant', hides: 'tenue-peau-h-enfant' },
  'corps-f-enfant': { body: 'corps-f-enfant', hides: 'tenue-peau-f-enfant' },
};

function wardrobeOf(body: InhabitantBody): Wardrobe {
  return (
    WARDROBES[body] ?? {
      body,
      hides: body.replace('corps-', 'tenue-peau-'),
      summer: body.replace('corps-', 'tenue-ete-'),
    }
  );
}

/** Tous les fichiers qu’il faut pour poser un corps. */
export function bodyModelUrls(body: InhabitantBody): string[] {
  const { body: file, hair, hides, summer, travel } = wardrobeOf(body);
  const files = [file, hair, hides, summer, travel].filter((name) => name !== undefined);
  return [...files.map((name) => `/models/${name}.glb`), ...travelLoadUrls(body)];
}

/** Le modèle que montre un corps, sans ses vêtements. */
export function bodyFileOf(body: InhabitantBody): string {
  return wardrobeOf(body).body;
}

/** Vrai pour un corps au crâne nu : sa coupe et sa barbe se choisissent. */
export function takesHairdo(body: InhabitantBody): boolean {
  return wardrobeOf(body).hair !== undefined;
}

export function assembleCharacterClips(
  nativeClips: readonly SkinnedGlbClip[],
  retargetedIdle: SkinnedGlbClip,
  bankClips: readonly SkinnedGlbClip[] = []
): SkinnedGlbClip[] {
  const walk = clipNamed(nativeClips, WALK_CLIP);
  const extras = bankClips.filter((clip) => clip.name !== MALE_IDLE_CLIP && clip.name !== WALK_CLIP);
  return [retargetedIdle, walk, ...extras];
}

export function characterScaleForModel(id: InhabitantBody): number {
  if (id === 'corps-h-adolescent' || id === 'corps-f-adolescente') return ADOLESCENT_SCALE;
  if (id === 'corps-h-enfant' || id === 'corps-f-enfant') return CHILD_SCALE;
  return 1;
}

/** La taille d’une personne : celle de son âge d’abord, puis sa stature. Un enfant reste plus petit qu’un adolescent. */
export function characterSize(world: World, entity: number, body: InhabitantBody): number {
  return characterScaleForModel(body) * statureOf(world, entity);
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

/** Ce que demandent les studios et le jeu. */
export type CharacterOptions = {
  /** La version de gros plan, quand elle existe. */
  detailed?: boolean;
  reshape?: Reshape;
  /** Les formes de morphologie d’un corps : il se règle alors avec `wearShape`. */
  forms?: (file: string, body: SkinnedGlbMesh) => FormDeltas;
  /** Une foule : chaque corps prend une carrure avec `wearBuild`, et les maillages se partagent. */
  tailored?: boolean;
};

type Place = { x: number; z: number; yaw: number };

/** Les corps d’une vallée, chargés quand on les demande. */
export type CharacterCrowd = {
  /** Charge un corps et ses tenues, une seule fois. */
  prepare(body: InhabitantBody): Promise<void>;
  ready(body: InhabitantBody): boolean;
  /** Pose un corps déjà chargé. */
  spawn(body: InhabitantBody, place: Place): number;
};

/** Charge les corps demandés et leurs gestes. Ensuite, en poser un ne demande plus d’attendre. */
export async function loadCharacterSpawner(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  bodies: readonly InhabitantBody[],
  options?: CharacterOptions
): Promise<CharacterCrowd['spawn']> {
  const crowd = await openCharacterCrowd(scene, world, resourceManager, device, field, options);
  for (const body of bodies) await crowd.prepare(body);
  return crowd.spawn;
}

/** Charge ce que tous les corps partagent : les gestes et les outils. */
export async function openCharacterCrowd(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  { detailed = false, reshape, forms, tailored = false }: CharacterOptions = {}
): Promise<CharacterCrowd> {
  const files = new Map<string, Promise<SkinnedModel>>();
  const load = (id: string, url = `/models/${id}.glb`): Promise<SkinnedModel> => {
    const file = files.get(id) ?? loadSkinnedModel(resourceManager, device, { id, url }, reshape);
    files.set(id, file);
    file.catch(() => files.delete(id));
    return file;
  };
  /** Le corps montré : le gros plan s’il est demandé et s’il existe, celui du jeu sinon. */
  const loadShown = async (file: string): Promise<SkinnedModel> => {
    const game = await load(file);
    const url = detailed ? detailedBodyUrl(file) : null;
    if (!url) return game;
    const shown = await load(`${file}-gros-plan`, url);
    checkSharedSkeleton(file, game.parsed, shown.parsed);
    return shown;
  };
  const idleSource = parseSkinnedGlb(await fetchModelBuffer(`/models/${IDLE_SOURCE}.glb`));
  const maleIdle = idleClipFrom(idleSource.clips, MALE_IDLE_CLIP);
  const bank = parseAnimBanque(await fetchModelBuffer(ANIM_BANQUE_URL));
  const workBank = parseAnimBanque(await fetchModelBuffer(WORK_BANK_URL));
  const sceneBanks = await Promise.all(SCENE_BANK_URLS.map(async (url) => parseAnimBanque(await fetchModelBuffer(url))));
  const tools = await loadToolModels(resourceManager, device);
  let travelLoads: Promise<TravelLoadModels> | null = null;
  const models = new Map<InhabitantBody, CharacterModel>();
  const clipsByFile = new Map<string, SkinnedGlbClip[]>();

  const clipsFor = (file: string, loaded: SkinnedModel): SkinnedGlbClip[] => {
    const known = clipsByFile.get(file);
    if (known) return known;
    const { nodes } = loaded.parsed;
    const idleClip = retargetIdleClip(idleSource.nodes, maleIdle, nodes);
    const bankClips = bank.clips.map((clip) =>
      lazyClip(clip.name, () => {
        const fitted = retargetClip(bank.nodes, clip, nodes, {
          dropHipsRotation: TURN_CLIPS.has(clip.name),
        });
        return isStrideClip(clip.name) ? closeLoop(fitted) : fitted;
      })
    );
    const tradeClips = workBank.clips.map((clip) =>
      lazyClip(clip.name, () => {
        const fitted = retargetClip(workBank.nodes, clip, nodes);
        return clip.name === SLEEP_CLIP ? groundSleepClip(fitted, nodes) : loopWorkClip(fitted, nodes);
      })
    );
    const clips = assembleCharacterClips(loaded.parsed.clips, idleClip, [
      ...bankClips,
      ...tradeClips,
      lazyClip(SIT_CLIP, () => sitClip(clipNamed(tradeClips, SLEEP_CLIP), nodes)),
      lazyClip(KNEEL_CLIP, () => kneelClip(clipNamed(bankClips, 'Pull_Radish'))),
      lazyClip(FISH_CLIP, () => fishClip(idleClip, nodes)),
      ...sceneBanks.flatMap(({ nodes: source, clips }) =>
        clips.map((clip) => lazyClip(clip.name, () => aboveGround(retargetClip(source, clip, nodes), nodes)))
      ),
    ]);
    clipsByFile.set(file, clips);
    return clips;
  };

  /** Une coiffure se coud la première fois qu’on la porte. Elle suit alors la morphologie du corps, s’il en a une à régler. */
  const loadHair = async (file: string, shape: BodyShapeComponent | null): Promise<NonNullable<CharacterModel['hair']>> => {
    const model = await (detailed ? load(`${file}-gros-plan`, closeUrl(file)) : load(file));
    const join: Hair['join'] = (joined) => skinnedMesh(resourceManager, file, joined);
    const sew: Hair['join'] = (pieces) => {
      const mesh = join(pieces);
      shape?.follow(mesh);
      return mesh;
    };
    return { model, join, dress: createHairdresser(model.parsed, pieceSpans(file, detailed)!, sew) };
  };

  const dress = async (body: InhabitantBody): Promise<void> => {
    const wardrobe = wardrobeOf(body);
    const file = wardrobe.body;
    const loaded = await loadShown(file);
    const under = (label: string, indices: Uint32Array) => {
      const shape = { ...loaded.parsed, indices };
      return { shape, mesh: skinnedMesh(resourceManager, `${body}-${label}`, shape) };
    };
    const covered = under('tete-mains', bareIndices(loaded.parsed, detailed ? SLEEVE_DEPTH : 0));
    const garment = async (id: string, { shape, mesh } = covered): Promise<Garment> => {
      const model = await load(id);
      const silhouette = skinnedMesh(resourceManager, `${body}-${id}`, joinSkinned(shape, model.parsed));
      return { model, body: mesh, silhouette, brim: BRIMS[id] };
    };
    const hides = await garment(wardrobe.hides);
    const summer = wardrobe.summer
      ? await garment(wardrobe.summer, under('bras-jambes', sleevelessIndices(loaded.parsed, (await load(wardrobe.summer)).parsed)))
      : null;
    const travel = wardrobe.travel ? await garment(wardrobe.travel) : null;
    const worn = [hides, summer, travel].filter((item) => item !== null);
    const deltas = forms?.(file, loaded.parsed);
    const skins = [...new Set([loaded.mesh, ...worn.map((item) => item.body)])];
    const shape = deltas && !tailored ? new BodyShapeComponent(deltas, skins, worn.map((item) => item.model.mesh), resourceManager) : null;
    const tailor =
      deltas && tailored
        ? createTailor(deltas, { skins, silhouettes: new Map(worn.map((item) => [item.silhouette, item.model.mesh])) }, (mesh, vertices) =>
            skinnedMesh(resourceManager, mesh.name, { vertices, indices: Uint32Array.from(mesh.indices), skinVertexData: mesh.skinVertexData! })
          )
        : null;
    const hair = wardrobe.hair ? await loadHair(wardrobe.hair, shape) : null;
    const loads = travelLoadUrls(body).length > 0 ? await (travelLoads ??= loadTravelLoads(resourceManager, device)) : null;
    models.set(body, { loaded, clips: clipsFor(file, await load(file)), hides, summer, travel, travelsDaily: wardrobe.travelsDaily ?? false, shape, tailor, hair, loads });
  };

  const preparing = new Map<InhabitantBody, Promise<void>>();
  const prepare = (body: InhabitantBody): Promise<void> => {
    const task = preparing.get(body) ?? dress(body);
    if (!preparing.has(body)) {
      preparing.set(body, task);
      // Refusé par le réseau : le jeu le redemande à chaque image, le chargement attend un peu.
      task.catch(() => setTimeout(() => preparing.delete(body), RETRY_MS));
    }
    return task;
  };

  let serial = 0;
  const spawn = (body: InhabitantBody, place: Place): number => {
    const model = models.get(body);
    if (!model) throw new Error(`Le corps ${body} n’est pas chargé.`);
    const { loaded } = model;
    const pose = characterPlacement({
      groundY: sampleValleyHeight(field, place.x, place.z),
      minY: loaded.parsed.min[1],
      maxY: loaded.parsed.max[1],
      ...place,
      scale: characterScaleForModel(body),
    });
    const name = `Inhabitant${serial}`;
    serial += 1;
    const { root, nodes } = spawnSkinnedAdult(scene, world, resourceManager, device, name, model, pose, MALE_IDLE_CLIP, tools);
    if (model.shape) world.addComponent(root, model.shape);
    if (model.loads) spawnTravelLoad(scene, world, model.loads, body, { name, root, nodes, skeleton: loaded.parsed });
    return root;
  };
  return { prepare, ready: (body) => models.has(body), spawn };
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
  { loaded, clips, hides, summer, travel, travelsDaily, tailor, hair: hairModel }: CharacterModel,
  pose: { x: number; y: number; z: number; yaw: number; scale: number },
  idleClip: string,
  toolModels: ToolModels
): { root: number; nodes: readonly SceneNode[] } {
  const target = { scene, world, resourceManager, device };
  const spawned = spawnSkinnedModel(target, name, loaded, clipsStartingWith(clips, idleClip), true);
  const { root, nodes } = spawned;
  const dressed = ({ model, body, silhouette, brim }: Garment, label: string): Look => ({
    cloth: spawnWornModel(target, `${name}-${label}`, model, spawned).entityId,
    clothMesh: model.mesh,
    body,
    silhouette,
    brim,
  });
  const bare: Look = { cloth: null, body: loaded.mesh, silhouette: loaded.mesh };
  const travelling = travel ? dressed(travel, 'voyage') : bare;
  const winter = dressed(hides, 'tenue');
  const looks = {
    everyday: travelsDaily ? travelling : bare,
    travel: travelling,
    winter,
    summer: summer ? dressed(summer, 'ete') : winter,
  };
  const hair: Hair | null = hairModel && { ...hairModel, entity: spawnWornModel(target, `${name}-cheveux`, hairModel.model, spawned, true).entityId };
  if (hair) world.getComponent(root.entityId, AvatarFaceComponent)?.followers.push(hair.entity);
  world.addComponent(root.entityId, new InhabitantOutfitComponent(spawned.meshNode.entityId, looks, tailor, hair));
  wearOutfit(world, root.entityId, 'everyday');
  const { material } = world.getComponent(spawned.meshNode.entityId, RenderableComponent)!;
  const materialOf = (worn: number | null | undefined) => (worn == null ? [] : (world.getComponent(worn, RenderableComponent)?.material ?? []));
  const cloths = [...new Set(Object.values(looks).map(({ cloth }) => cloth))].flatMap(materialOf);
  if (material) world.addComponent(root.entityId, new AvatarComponent(material, resourceManager, cloths, [hair?.entity].flatMap(materialOf)));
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
  world.addComponent(root.entityId, legBones(nodes, loaded.parsed.nodes));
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
  return { root: root.entityId, nodes };
}

function boneNamed(nodes: readonly SceneNode[], parsed: SkinnedGlbMesh['nodes'], bone: string): SceneNode {
  const node = nodes.find((_, index) => parsed[index]?.name === bone);
  if (!node) {
    throw new Error(`Le squelette du personnage n’a pas d’os ${bone}.`);
  }
  return node;
}

function legBones(nodes: readonly SceneNode[], parsed: SkinnedGlbMesh['nodes']): LegBonesComponent {
  const named = (bone: string): number => boneNamed(nodes, parsed, bone).entityId;
  const leg = (side: string): LegBones => [named(`${side}UpLeg`), named(`${side}Leg`), named(`${side}Foot`), named(`${side}ToeBase`)];
  return new LegBonesComponent(named('Hips'), leg('Left'), leg('Right'));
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
  const named = (bone: string): SceneNode => boneNamed(nodes, parsed, bone);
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
