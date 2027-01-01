import { GltfAnimationPlayerComponent, TransformComponent, type SceneNode, type World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { InhabitantIkComponent, refreshLimb } from '../../mocup/blockout/inhabitantIk';
import { InhabitantLookComponent } from '../../mocup/blockout/inhabitantLook';
import { ADULT_GROUND_SINK, characterSize, MALE_IDLE_CLIP } from '../../mocup/blockout/inhabitantModels';
import { showInhabitantTool } from '../../mocup/blockout/inhabitantTools';
import { isStrideClip, stridesOver } from '../../mocup/blockout/locomotionPlayback';
import { matteMaterial } from '../../mocup/blockout/materials';
import { applyMeshVisibility } from '../../mocup/blockout/meshVisibility';
import { PoseMixer } from '../../mocup/blockout/poseMixer';
import { loadUploadedProp } from '../../mocup/blockout/propModels';
import { applyPose, spawnMesh } from '../../mocup/blockout/spawn';
import { CAST } from '../../avatar/avatar';
import { wearAvatar } from '../../mocup/blockout/avatarBody';
import { wearShape } from '../../mocup/blockout/bodyShape';
import type { InhabitantBody } from '../../mocup/layout';
import type { ActorGesture, ActorPose } from '../evaluate';
import type { PropBox } from '../pickBox';
import type { ActorId, Carry } from '../sequence';
import { linear, MODELS, type Rgb } from '../sets/kit';
import { BASKET, carryBasket, closeHand, holdClose, lendHand, loadOnBack, loseBalance, pointAhead, pointOf, sitInTheCold } from './bodyPlay';
import { blowOnEmber, feedEmber } from './emberPlay';
import { gatherEmber } from './gatherPlay';
import { LAYS, layDown, type LayPlay } from './layPlay';
import { risePlay, standUp } from './legPlay';
import { createPebbleMesh } from './pebbleMesh';
import { createSoleMesh, looseSole } from './solePlay';
import { shapeStone } from './stonePlay';
import type { StageContext } from './propStage';
import type { EmberSpot } from './sceneryStage';

export const ACTOR_BODIES: Record<ActorId, InhabitantBody> = { awa: CAST.get('awa')!.body, tor: CAST.get('tor')!.body };

/** Le panier du tison : la braise est sous son bord, `up` au-dessus du fond. En mètres. */
const BASKET_EMBER = { up: 0.13, width: 0.22 };
/** Sa lumière part d’un peu plus loin devant, sinon elle brûle la poitrine et laisse le visage dans l’ombre. */
const BASKET_LAMP = { ahead: 0.32, up: 0.3 };
/** Son modèle fait 1 de haut : ainsi, le fagot mesure un peu plus de 60 cm de long. */
const FAGGOT_HEIGHT = 0.24;
/** La poignée de brindilles, et celle qu’on tend : la même échelle que le fagot, et la part d’un bâton d’1,5 m. */
const TWIGS_HEIGHT = 0.19;
const TWIG_SCALE = 0.2;
/** Le bâton qui sort une braise du feu. */
const STICK_SCALE = 0.62 / 1.5;
/** Le galet qui frappe et celui qu’on taille : la longueur de chacun, en mètres. */
const STONES = { hammer: 0.13, core: 0.17 };
/** Les gestes que le studio joue lui-même, par-dessus un geste filmé presque immobile. */
const PLAYED = { Sitting_Cold: 'Sitting_Idle', Standing_Up: 'Sitting_Idle', Holding_Close: MALE_IDLE_CLIP, Gathering_Ember: 'Kneeling', Losing_Balance: MALE_IDLE_CLIP, Lending_Hand: MALE_IDLE_CLIP, Blowing_Ember: 'Kneeling', Feeding_Ember: 'Kneeling', Pointing_Ahead: MALE_IDLE_CLIP, Shaping_Stone: 'Kneeling', Laying_Load: 'Kneeling', Laying_Basket: 'Kneeling' } as const;
type Played = keyof typeof PLAYED;
const WALK_CLIPS = ['Walking_Woman', 'Walking', 'Casual_Walk'];

export type StageActor = {
  entity: number;
  body: InhabitantBody;
  mixer: PoseMixer | null;
  clips: readonly string[];
  walkClip: string;
  idleClip: string;
  carry: Carry | null;
  onStage: boolean;
  /** Sa taille de tête, tant qu’elle est cachée. */
  headSize: vec3 | null;
  /** Les gestes joués par le studio à cet instant : depuis quand, et leur part dans la pose. */
  playing: readonly { play: Played; time: number; weight: number }[];
  /** Le panier du tison, tenu à deux mains. */
  basket: SceneNode | null;
  basketAt: readonly [number, number, number] | null;
  /** Le fagot, sur le dos. */
  faggot: SceneNode | null;
  /** De quoi nourrir la braise : la brindille tendue, et les autres dans l’autre main. */
  twig: SceneNode | null;
  twigs: SceneNode | null;
  /** Le bâton qui sort une braise du feu, et cette braise. */
  stick: SceneNode | null;
  gathered: EmberSpot | null;
  /** Un galet dans chaque main. */
  hammer: SceneNode | null;
  core: SceneNode | null;
  /** La semelle qui se décolle, et si le décor est celui du long voyage. */
  sole: SceneNode | null;
  worn: boolean;
};

/** Un personnage de la distribution, tel que le studio d’avatar l’a réglé. */
export async function createCastActor(context: StageContext, entity: number, id: ActorId): Promise<StageActor> {
  const { world, scene, resourceManager, device } = context;
  wearAvatar(world, entity, CAST.get(id)!.avatar);
  wearShape(world, entity, CAST.get(id)!.shape);
  const actor = createStageActor(world, entity, ACTOR_BODIES[id]);
  actor.clips = [...actor.clips, ...Object.entries(PLAYED).flatMap(([play, under]) => (actor.clips.includes(under) ? [play] : []))];
  const held = async (file: string, name: string): Promise<SceneNode> => {
    const { mesh, material } = await loadUploadedProp(resourceManager, device, { id: `studio-outdoor-${file}`, url: `/models/${file}.glb` });
    const node = spawnMesh(scene, world, resourceManager, `${id}-${name}`, mesh, material, { x: 0, y: 0, z: 0 });
    applyMeshVisibility(world, node, false);
    return node;
  };
  actor.basket = await held(MODELS.emberBasket, 'panier-tison');
  actor.faggot = await held(MODELS.faggot, 'fagot');
  actor.twig = await held(MODELS.stick, 'brindille');
  actor.twigs = await held(MODELS.faggot, 'brindilles');
  actor.stick = await held(MODELS.stick, 'baton');
  const pebble = (name: string, color: Rgb): SceneNode => {
    const node = spawnMesh(scene, world, resourceManager, `${id}-${name}`, createPebbleMesh(), matteMaterial(resourceManager, `SetPebble-${name}`, linear(color)), { x: 0, y: 0, z: 0 });
    applyMeshVisibility(world, node, false);
    return node;
  };
  actor.hammer = pebble('percuteur', [0.68, 0.66, 0.62]);
  actor.core = pebble('galet', [0.86, 0.83, 0.76]);
  if (id === 'tor') {
    actor.sole = spawnMesh(scene, world, resourceManager, 'tor-semelle', createSoleMesh(), matteMaterial(resourceManager, 'SetSole', [1, 1, 1]), { x: 0, y: 0, z: 0 });
    applyMeshVisibility(world, actor.sole, false);
  }
  return actor;
}

export function createStageActor(world: World, entity: number, body: InhabitantBody): StageActor {
  const clips = world.getComponent(entity, GltfAnimationPlayerComponent)?.clips.map((clip) => clip.name) ?? [];
  return {
    entity,
    body,
    mixer: null,
    clips,
    walkClip: WALK_CLIPS.find((clip) => clips.includes(clip)) ?? clips[0] ?? '',
    idleClip: clips.includes(MALE_IDLE_CLIP) ? MALE_IDLE_CLIP : (clips[0] ?? ''),
    carry: null,
    onStage: false,
    headSize: null,
    playing: [],
    basket: null,
    basketAt: null,
    faggot: null,
    twig: null,
    twigs: null,
    stick: null,
    gathered: null,
    hammer: null,
    core: null,
    sole: null,
    worn: false,
  };
}

/** Tout près de l’objectif, un corps prend la place de la caméra : on voit par ses yeux, donc pas sa tête. */
const EYES_OF = 0.42;
export function hideOwnHead(world: World, actor: StageActor, eye: readonly [number, number, number] | null): void {
  const head = world.getComponent(actor.entity, InhabitantLookComponent)?.headEntity;
  const transform = head === undefined ? undefined : world.getComponent(head, TransformComponent);
  if (head === undefined || !transform) return;
  refreshLimb(world, actor.entity);
  // On ne voit que les bras de qui pose une chose au sol.
  const onlyArms = actor.playing.some(({ play }) => isLay(play));
  const hidden = eye !== null && actor.onStage && (onlyArms || vec3.distance(pointOf(world, head), eye) < EYES_OF);
  if (hidden) actor.headSize ??= vec3.clone(transform.scale);
  if (!actor.headSize) return;
  vec3.scale(transform.scale, actor.headSize, hidden ? 0.01 : 1);
  if (!hidden) actor.headSize = null;
  transform.updateLocalTransform();
  refreshLimb(world, head);
}

/** Pose l’acteur où la séquence le veut. Sans clé dans le plan, il quitte la scène. */
export function driveStageActor(
  world: World,
  actor: StageActor,
  pose: Pick<ActorPose, 'x' | 'z' | 'yaw' | 'distance' | 'gestures' | 'carry'> | null,
  ground: (x: number, z: number) => number
): void {
  const transform = world.getComponent(actor.entity, TransformComponent);
  const player = world.getComponent(actor.entity, GltfAnimationPlayerComponent);
  if (!transform || !player) return;
  actor.playing = pose?.gestures.flatMap(({ clip, walking, time, weight }) => (isPlayed(clip) && !walking ? [{ play: clip, time, weight }] : [])) ?? [];
  actor.onStage = pose !== null;
  if (!pose) {
    vec3.set(transform.scale, 0, 0, 0);
    transform.updateLocalTransform();
    showCarry(world, actor, 'none');
    return;
  }
  const size = characterSize(world, actor.entity, actor.body);
  vec3.set(transform.scale, size, size, size);
  vec3.set(transform.position, pose.x, ground(pose.x, pose.z) - ADULT_GROUND_SINK, pose.z);
  quat.setAxisAngle(transform.rotation, [0, 1, 0], pose.yaw);
  transform.updateLocalTransform();

  if (!actor.mixer || player.source !== actor.mixer) {
    actor.mixer = new PoseMixer(player.clips);
    player.source = actor.mixer;
  }
  // La pose se lit dans le plan, jamais dans ce qui a été joué avant : en pause, l’image reste juste.
  actor.mixer.hold(
    pose.gestures.flatMap((gesture) => {
      const clip = clipOf(actor, gesture);
      const held = { clip, weight: gesture.weight, time: gesture.time, strides: stridesOver(clip, pose.distance) };
      if (gesture.clip !== 'Standing_Up' || gesture.walking) return [held];
      const { up } = risePlay(gesture.time);
      return [{ ...held, weight: held.weight * (1 - up) }, { ...held, clip: actor.idleClip, weight: held.weight * up }];
    })
  );
  showCarry(world, actor, pose.carry);
}

/** Le clip de marche que joue cet acteur à cet instant. */
export const strideOf = (actor: StageActor, { clip, walking }: Pick<ActorPose, 'clip' | 'walking'>): string => clipOf(actor, { clip, walking, time: 0, weight: 1 });

/** Un acteur qui se déplace garde l’allure choisie si c’en est une, sinon il marche. */
function clipOf(actor: StageActor, { clip, walking }: ActorGesture): string {
  if (isPlayed(clip)) return walking ? actor.walkClip : PLAYED[clip];
  const known = actor.clips.includes(clip);
  if (walking) return known && isStrideClip(clip) ? clip : actor.walkClip;
  return known ? clip : actor.idleClip;
}

/** Une braise voyage du feu au panier : d’ici là, le panier est froid. */
export const gathersEmber = (gestures: readonly ActorGesture[]): boolean => gestures.some(({ clip }) => clip === 'Gathering_Ember');
export const isLay = (clip: string): clip is LayPlay => Object.hasOwn(LAYS, clip);
const isPlayed = (clip: string): clip is Played => Object.hasOwn(PLAYED, clip);

/** La braise du panier porté : dans l’intro, c’est là que voyage le tison. */
export function carriedEmber(world: World, actor: StageActor): EmberSpot | null {
  if (actor.gathered) return actor.gathered;
  if (!actor.basketAt) return null;
  const [x, y, z] = actor.basketAt;
  const [aheadX, , aheadZ] = vec3.transformQuat(vec3.create(), [0, 0, BASKET_LAMP.ahead], world.getComponent(actor.entity, TransformComponent)!.rotation);
  return { at: [x, y + BASKET_EMBER.up, z], width: BASKET_EMBER.width, lamp: [x + aheadX, y + BASKET_LAMP.up, z + aheadZ] };
}

/** Ce que le corps fait par-dessus son geste. Avant le regard, qui rattrape le buste, et avant la braise, qui suit le panier. */
export function playBody(world: World, actor: StageActor, boxOf: (model: string) => PropBox | null = () => null): void {
  let lap: ReturnType<typeof blowOnEmber> = null;
  let stones: ReturnType<typeof shapeStone> = null;
  let gathered: ReturnType<typeof gatherEmber> = null;
  for (const { play, time, weight } of actor.playing) {
    if (play === 'Sitting_Cold') sitInTheCold(world, actor.entity, time, weight);
    if (play === 'Standing_Up') standUp(world, actor.entity, time, weight);
    if (play === 'Holding_Close') lap = holdClose(world, actor.entity, time, weight);
    if (play === 'Gathering_Ember') {
      const [hearth, basket] = [boxOf(MODELS.hearth), boxOf(MODELS.emberBasket)];
      if (hearth && basket) gathered = gatherEmber(world, actor.entity, hearth, basket, time, weight);
    }
    if (play === 'Losing_Balance') loseBalance(world, actor.entity, time, weight);
    // La hache occupe la main droite.
    if (play === 'Pointing_Ahead') pointAhead(world, actor.entity, 1, time, weight);
    if (play === 'Shaping_Stone') stones = shapeStone(world, actor.entity, time, weight);
    if (isLay(play)) layDown(world, actor.entity, play, time, weight, boxOf);
    if (play === 'Blowing_Ember') lap = blowOnEmber(world, actor.entity, time, weight);
  }
  actor.gathered = gathered?.ember ?? null;
  if (actor.stick) {
    applyMeshVisibility(world, actor.stick, gathered !== null);
    if (gathered) placeHeld(world, actor.stick, gathered.stick, STICK_SCALE);
  }
  for (const name of ['hammer', 'core'] as const) {
    const node = actor[name];
    if (!node) continue;
    applyMeshVisibility(world, node, stones !== null);
    if (stones) placeHeld(world, node, stones[name], STONES[name]);
  }
  const sole = actor.sole && actor.worn && actor.onStage ? looseSole(world, actor.entity) : null;
  if (actor.sole) {
    applyMeshVisibility(world, actor.sole, sole !== null);
    if (sole) placeHeld(world, actor.sole, sole, 1);
  }
  if (holdsAxe(actor.carry)) closeHand(world, actor.entity, -1);
  carryFaggot(world, actor);
  actor.basketAt = actor.basket && actor.carry === 'basket' ? carryBasket(world, actor.entity, lap ?? undefined) : null;
  if (!actor.basket || !actor.basketAt) return;
  const [x, y, z] = actor.basketAt;
  const [, turnY, , turnW] = world.getComponent(actor.entity, TransformComponent)!.rotation;
  // Son rabat de peau pend du côté du ventre : sur un flanc, une main le traverserait.
  applyPose(world, actor.basket, { x, y, z, yaw: 2 * Math.atan2(turnY, turnW), scale: [BASKET.width, BASKET.width, BASKET.width] });
}

function carryFaggot(world: World, { entity, carry, faggot }: StageActor): void {
  const load = faggot && carry === 'axe-faggot' ? loadOnBack(world, entity) : null;
  if (!faggot || !load) return;
  placeHeld(world, faggot, load, FAGGOT_HEIGHT);
}

function placeHeld(world: World, node: SceneNode, { at, turn }: { at: readonly [number, number, number]; turn: quat }, size: number): void {
  const transform = world.getComponent(node.entityId, TransformComponent)!;
  vec3.copy(transform.position, at);
  quat.copy(transform.rotation, turn);
  vec3.set(transform.scale, size, size, size);
  transform.updateLocalTransform();
}

const holdsAxe = (carry: Carry | null): boolean => carry === 'axe' || carry === 'axe-faggot';

/** Un acteur aide l’autre, quand les deux corps ont pris leur pose. La hache occupe la main droite. */
export function playHelp(world: World, actor: StageActor, partner: StageActor): void {
  const help = actor.playing.find(({ play }) => play === 'Lending_Hand');
  if (help) lendHand(world, actor.entity, partner.entity, 1, help.time, help.weight);
  const feed = actor.playing.find(({ play }) => play === 'Feeding_Ember');
  const [x, y, z] = partner.basketAt ?? [0, 0, 0];
  const given = feed && partner.basketAt ? feedEmber(world, actor.entity, [x, y + BASKET_EMBER.up, z], feed.time, feed.weight) : null;
  for (const [node, place, size] of [[actor.twig, given?.twig, TWIG_SCALE], [actor.twigs, given?.twigs, TWIGS_HEIGHT]] as const) {
    if (!node) continue;
    applyMeshVisibility(world, node, Boolean(place));
    if (place) placeHeld(world, node, place, size);
  }
}

function showCarry(world: World, actor: StageActor, carry: Carry): void {
  if (actor.carry === carry) return;
  actor.carry = carry;
  const ik = world.getComponent(actor.entity, InhabitantIkComponent);
  // Le panier du jeu pend à une main : dans l’intro, c’est celui du tison, tenu à deux mains.
  if (ik) showInhabitantTool(world, ik, holdsAxe(carry) ? 'axe' : null);
  if (actor.basket) applyMeshVisibility(world, actor.basket, carry === 'basket');
  if (actor.faggot) applyMeshVisibility(world, actor.faggot, carry === 'axe-faggot');
}
