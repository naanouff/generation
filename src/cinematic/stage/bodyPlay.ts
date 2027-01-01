import { solveTwoBoneIk } from '@naanouff/w3dts-animation';
import { HierarchyComponent, TransformComponent, type World } from '@naanouff/w3dts-core';
import { mat3, mat4, quat, vec3 } from 'gl-matrix';
import { rotateTo } from '../../avatar/stage/gaze';
import { InhabitantIkComponent, refreshLimb, rotateToward } from '../../mocup/blockout/inhabitantIk';

export type Point = [number, number, number];
/** À gauche du corps : 1. À droite : −1. */
export type Side = 1 | -1;
/** Où va une main, dans le repère du corps : le poignet, les doigts, et le côté de la paume. `elbow` : vers où part le coude, depuis l’épaule. */
export type Hold = { wrist: Point; fingers: Point; palm: Point; elbow?: Point };

/** Une étape des mains jointes. `fingers` : leur part vers le haut, puis vers l’avant. */
type Reach = { up: number; ahead: number; fingers: readonly [up: number, ahead: number] };

export const SIDES = [1, -1] as const;
/** Dans l’os d’une main, les doigts suivent +Y ; la paume regarde ce côté, en miroir d’une main à l’autre. */
export const palmOf = (side: Side): Point => [0.7 * side, 0, 0.72];
/**
 * Une main fermée sur un manche : de combien plie chaque phalange, en radians. Sous cette distance du poignet, c’est le pouce.
 * `gather` : les doigts, écartés sur le modèle, se resserrent, en radians par mètre entre eux. `across` : le pouce passe devant la paume.
 */
const FIST_FOLD = { fingers: [1.35, 1.35, 0.8], thumb: [0.6, 0.6, 0.5], thumbUnder: 0.08, gather: 5, across: 0.75 };
/** Le fagot en travers du haut du dos : derrière l’épaule, un peu plus bas, et penché. En mètres et en radians. */
const BACK = { behind: 0.2, down: 0.15, tilt: 0.32 };
/** Un coude tombe, un peu en dehors et en arrière. */
const ELBOW: Point = [0.55, -1, -0.35];
/** Un bras tout à fait droit ne sait plus de quel côté plier. */
const STRETCH = 0.99;

/** Le panier contre le ventre, depuis le haut du dos, en mètres pour un corps d’1 m d’échelle. */
export const BASKET = { forward: 0.27, down: 0.3, width: 0.28 };
/** Une main sous chaque flanc du panier : `out` du milieu, `up` depuis le fond. */
const FLANK = { out: 0.125, up: 0.055, back: 0.075 };

/** Assis dans le froid : une boucle de neuf secondes. On souffle dans ses mains, on les frotte, on les repose, puis on frissonne. */
export const COLD_LOOP = 9;
/** Les mains se joignent, et ne se séparent qu’après avoir fini de frotter. */
const JOINED = { from: 0.2, to: 5, fade: 0.9 };
const BLOW = { from: 0.5, to: 2.1, fade: 0.6 };
const RUB = { from: 1.8, to: 3.9, fade: 0.45, rate: 1.5, travel: 0.04 };
const LOWERED = { from: 3.5, to: 6, fade: 0.9 };
/** Dans les épaules seulement : dans le dos, la tête tremblerait au bout. */
const SHIVER = { from: 5.1, to: 6.5, fade: 0.6, rate: 5 };
/** Les poignets, depuis le haut du dos, et le sens des doigts : devant la bouche, devant la poitrine, puis sur les genoux. */
const AT_MOUTH: Reach = { up: 0.08, ahead: 0.25, fingers: [0.95, 0.1] };
const AT_CHEST: Reach = { up: -0.1, ahead: 0.28, fingers: [0.72, 0.69] };
const AT_KNEES: Reach = { up: -0.25, ahead: 0.32, fingers: [0.15, 0.95] };
const BREATH_SECONDS = 3;
/** Une pierre glisse : le corps part de côté, puis se rattrape. En secondes, et en radians. */
const SLIP = { sudden: 0.22, recover: 1.1, roll: 0.24, lean: 0.16 };
/** Un bras montre le lointain, un peu sous l’horizon : la part du bras tendu, et vers où, dans le repère du corps. */
const POINT = { rise: 0.8, reach: 0.97, toward: [0.72, -0.02, 0.7] as Point };
/** Serrer le panier contre soi : il monte et se rapproche, les épaules l’entourent. En secondes, en mètres et en radians. */
const CLOSE = { takes: 0.9, up: 0.07, near: 0.035, lean: 0.13, shrug: 0.1, sighs: { from: 0.7, to: 2.1, fade: 0.6 } };
/** Une main qui se tend, puis soutient. `far` et `near` : en longueurs de bras, où elle attend et où elle tient. */
const HELP = { rise: 0.7, offered: 0.86, near: 1.02, far: 1.45, lean: 0.13 };

type ColdPlay = {
  lean: number;
  sway: number;
  shrug: number;
  /** La part des mains jointes, puis celle de chaque étape, de 0 à 1. */
  joined: number;
  blow: number;
  lowered: number;
  /** De combien une main glisse sur l’autre, en mètres. */
  slide: number;
};

/** Les réglages du corps à un instant de la boucle. Les angles sont en radians. */
export function coldPlay(time: number): ColdPlay {
  const t = time % COLD_LOOP;
  const blow = pulse(t, BLOW);
  const lowered = pulse(t, LOWERED);
  const shiver = pulse(t, SHIVER) * Math.sin(t * SHIVER.rate * Math.PI * 2);
  const breath = Math.sin((t / BREATH_SECONDS) * Math.PI * 2);
  return {
    lean: 0.06 * pulse(t, JOINED) + 0.09 * blow - 0.03 * breath,
    sway: 0.035 * Math.sin((t / COLD_LOOP) * Math.PI * 4),
    shrug: 0.05 * breath + 0.06 * blow + 0.13 * pulse(t, SHIVER) + 0.03 * shiver,
    joined: pulse(t, JOINED),
    blow,
    lowered,
    slide: RUB.travel * pulse(t, RUB) * Math.sin((t - RUB.from) * RUB.rate * Math.PI * 2),
  };
}

/** Le buste respire et se penche, les épaules frissonnent, les mains se réchauffent. Après le geste, avant le regard. */
export function sitInTheCold(world: World, entity: number, time: number, weight: number): void {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  if (!ik || weight <= 0) return;
  refreshLimb(world, entity);
  const { lean, sway, shrug, joined, blow, lowered, slide } = coldPlay(time);
  const chest = chestOf(world, ik);
  const spine = parentOf(world, chest);
  for (const bone of [spine, chest]) turnInBody(world, entity, bone, [weight * lean, 0, weight * sway]);
  for (const side of SIDES) turnInBody(world, entity, parentOf(world, armOf(ik, side)[0]), [0, 0, weight * side * shrug]);
  if (joined <= 0) return;
  const step = (read: (reach: Reach) => number): number => {
    const held = read(AT_CHEST) + blow * (read(AT_MOUTH) - read(AT_CHEST));
    return held + lowered * (read(AT_KNEES) - held);
  };
  const [up, ahead, fingersUp, fingersAhead] = [step((reach) => reach.up), step((reach) => reach.ahead), step((reach) => reach.fingers[0]), step((reach) => reach.fingers[1])];
  const [x, y, z] = inBody(world, entity, pointOf(world, chest));
  for (const side of SIDES) {
    // Chaque main glisse dans le sens de ses doigts, l’une monte quand l’autre descend.
    const wrist: Point = [x + side * 0.035, y + up + side * slide * fingersUp, z + ahead + side * slide * fingersAhead];
    holdHand(world, entity, side, { wrist, fingers: [-side * 0.12, fingersUp, fingersAhead], palm: [-side, 0, 0] }, joined * weight);
  }
}

/** L’écart du corps, de 0 à 1 : il part vite et revient en douceur. */
export function slipAt(time: number): number {
  if (time <= 0) return 0;
  if (time < SLIP.sudden) return Math.sin((time / SLIP.sudden) * (Math.PI / 2));
  const back = Math.min(1, (time - SLIP.sudden) / SLIP.recover);
  return (1 - back) ** 2 * Math.cos(back * Math.PI * 1.5);
}

/** Le pied glisse. Avant le panier : les mains le gardent. */
export function loseBalance(world: World, entity: number, time: number, weight: number): void {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  if (!ik || weight <= 0) return;
  refreshLimb(world, entity);
  const chest = chestOf(world, ik);
  const slip = weight * slipAt(time);
  for (const bone of [parentOf(world, chest), chest]) turnInBody(world, entity, bone, [slip * SLIP.lean, 0, slip * SLIP.roll]);
}

/** Tend la main vers l’autre, puis lui soutient l’avant-bras dès qu’il est à portée : il garde les deux siennes sur ce qu’il porte. */
export function lendHand(world: World, entity: number, partner: number, side: Side, time: number, weight: number): void {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  const other = world.getComponent(partner, InhabitantIkComponent);
  const share = weight * smooth(time / HELP.rise);
  if (!ik || !other || share <= 0) return;
  for (const body of [entity, partner]) refreshLimb(world, body);
  const chest = chestOf(world, ik);
  for (const bone of [parentOf(world, chest), chest]) turnInBody(world, entity, bone, [share * HELP.lean, 0, 0]);
  const [arm, foreArm, hand] = armOf(ik, side).map((bone) => pointOf(world, bone)) as [Point, Point, Point];
  const reach = vec3.distance(arm, foreArm) + vec3.distance(foreArm, hand);
  const held = SIDES.map((one) => {
    const [, elbow, wrist] = armOf(other, one);
    return vec3.lerp(vec3.create(), pointOf(world, elbow), pointOf(world, wrist), 0.35);
  }).reduce((a, b) => (vec3.distance(arm, a) <= vec3.distance(arm, b) ? a : b));
  const toward = vec3.fromValues(held[0] - arm[0], 0, held[2] - arm[2]);
  vec3.normalize(toward, toward);
  const offered = vec3.scaleAndAdd(vec3.create(), arm, toward, reach * HELP.offered);
  offered[1] -= reach * 0.32;
  // Sous l’avant-bras, un peu en deçà : les doigts passent dessous.
  const under = vec3.scaleAndAdd(vec3.create(), held, toward, -0.1);
  under[1] -= 0.065;
  const grip = 1 - smooth((vec3.distance(arm, held) / reach - HELP.near) / (HELP.far - HELP.near));
  const wrist = inBody(world, entity, [...vec3.lerp(vec3.create(), offered, under, grip)] as Point);
  const turn = quat.conjugate(quat.create(), rotationOf(world, entity));
  const [x, , z] = vec3.transformQuat(vec3.create(), toward, turn);
  holdHand(world, entity, side, { wrist, fingers: [x, 0.12, z], palm: [0, 1, 0] }, share);
}

/** Elle serre le panier contre elle, puis soupire. Rend où il est, dans le repère du corps. */
export function holdClose(world: World, entity: number, time: number, weight: number): Point | null {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  if (!ik || weight <= 0) return null;
  refreshLimb(world, entity);
  const held = weight * smooth(time / CLOSE.takes);
  const sigh = weight * pulse(time, CLOSE.sighs);
  const chest = chestOf(world, ik);
  for (const bone of [parentOf(world, chest), chest]) turnInBody(world, entity, bone, [(CLOSE.lean * held - 0.05 * sigh) / 2, 0, 0]);
  for (const side of SIDES) turnInBody(world, entity, parentOf(world, armOf(ik, side)[0]), [0, 0, side * CLOSE.shrug * (0.5 * held + 0.5 * sigh)]);
  refreshLimb(world, entity);
  const [x, y, z] = inBody(world, entity, pointOf(world, chest));
  return [x, y - BASKET.down + CLOSE.up * held, z + BASKET.forward - CLOSE.near * held];
}

/** Montre du doigt ce qu’il a devant lui. */
export function pointAhead(world: World, entity: number, side: Side, time: number, weight: number): void {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  const share = weight * smooth(time / POINT.rise);
  if (!ik || share <= 0) return;
  refreshLimb(world, entity);
  const [arm, foreArm, hand] = armOf(ik, side).map((bone) => pointOf(world, bone)) as [Point, Point, Point];
  const [x, y, z] = inBody(world, entity, arm);
  const unit = vec3.distance(inBody(world, entity, arm), inBody(world, entity, foreArm)) + vec3.distance(inBody(world, entity, foreArm), inBody(world, entity, hand));
  const [aside, up, ahead] = vec3.normalize(vec3.create(), [side * POINT.toward[0], POINT.toward[1], POINT.toward[2]]);
  const far = unit * POINT.reach;
  holdHand(world, entity, side, { wrist: [x + aside * far, y + up * far, z + ahead * far], fingers: [aside, up, ahead], palm: [0, -1, 0] }, share);
}

/** Les deux mains sous les flancs du panier. Rend où le poser : son fond, dans le monde. `rest` : où il repose déjà, dans le repère du corps. */
export function carryBasket(world: World, entity: number, rest?: Point): Point | null {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  if (!ik) return null;
  refreshLimb(world, entity);
  const [x, y, z] = inBody(world, entity, pointOf(world, chestOf(world, ik)));
  const [middle, bottom, front] = rest ?? [x, y - BASKET.down, z + BASKET.forward];
  for (const side of SIDES) {
    const wrist: Point = [middle + side * FLANK.out, bottom + FLANK.up, front - FLANK.back];
    holdHand(world, entity, side, { wrist, fingers: [-side * 0.3, 0.05, 1], palm: [-side, 0.45, 0] }, 1);
  }
  return fromBody(world, entity, [middle, bottom, front]);
}

/** Une prise doigt par doigt, de l’index au petit doigt : 0, tendu ; 1, serré sur un manche. */
export type Grip = { fingers: readonly [index: number, middle: number, ring: number, little: number]; thumb: number };

/** Referme les doigts sur ce que la main tient. `grip` : 1 pour un manche, moins pour un galet, ou chaque doigt à part. */
export function closeHand(world: World, entity: number, side: Side, grip: number | Grip = 1): void {
  const [, , hand] = armOf(world.getComponent(entity, InhabitantIkComponent)!, side);
  refreshLimb(world, hand);
  const [turn, wrist] = [rotationOf(world, hand), pointOf(world, hand)];
  const size = mat4.getScaling(vec3.create(), transformOf(world, hand).worldTransform)[0]!;
  // Plier, c’est amener les doigts vers la paume.
  const hinge = vec3.cross(vec3.create(), [0, 1, 0], palmOf(side));
  vec3.transformQuat(hinge, vec3.normalize(hinge, hinge), turn);
  const palm = vec3.transformQuat(vec3.create(), palmOf(side), turn);
  vec3.normalize(palm, palm);
  // Un outil est accroché à la main lui aussi, mais il n’a pas de phalanges.
  const chains = childrenOf(world, hand).map((first) => {
    const chain = [first];
    for (let next = childrenOf(world, first)[0]; next !== undefined; next = childrenOf(world, next)[0]) chain.push(next);
    return chain;
  }).filter((chain) => chain.length >= 3);
  const awayFrom = (point: Point) => ([first]: number[]): number => vec3.distance(pointOf(world, first!), point) / size;
  const thumb = chains.find((chain) => awayFrom(wrist)(chain) < FIST_FOLD.thumbUnder);
  // L’index est le voisin du pouce.
  const nextToThumb = awayFrom(thumb ? pointOf(world, thumb[0]!) : wrist);
  const fingers = chains.filter((chain) => chain !== thumb).sort((a, b) => nextToThumb(a) - nextToThumb(b));
  for (const chain of chains) {
    const first = chain[0]!;
    const isThumb = chain === thumb;
    const tight = typeof grip === 'number' ? grip : isThumb ? grip.thumb : grip.fingers[Math.min(3, fingers.indexOf(chain))]!;
    // Une main ouverte écarte les doigts.
    const together = typeof grip === 'number' ? 1 : Math.min(1, 0.35 + tight * 2);
    const folds = isThumb ? FIST_FOLD.thumb : FIST_FOLD.fingers;
    // `hinge` suit la main d’un bord à l’autre : on y lit de combien un doigt est loin du milieu.
    const aside = vec3.dot(vec3.subtract(vec3.create(), pointOf(world, first), wrist), hinge) / size;
    const gathered = quat.setAxisAngle(quat.create(), palm, isThumb ? -side * FIST_FOLD.across * tight : aside * FIST_FOLD.gather * together);
    rotateTo(world, first, quat.multiply(gathered, gathered, rotationOf(world, first)));
    refreshLimb(world, first);
    folds.forEach((fold, index) => {
      const bone = chain[index]!;
      rotateTo(world, bone, quat.multiply(quat.create(), quat.setAxisAngle(quat.create(), hinge, fold * tight), rotationOf(world, bone)));
    });
  }
}

/** Où pend un fagot porté sur le dos, et comment il est tourné. Il suit le buste quand il se penche. */
export function loadOnBack(world: World, entity: number): { at: Point; turn: quat } | null {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  if (!ik) return null;
  refreshLimb(world, entity);
  const chest = pointOf(world, chestOf(world, ik));
  const shoulders = vec3.lerp(vec3.create(), pointOf(world, ik.leftArm), pointOf(world, ik.rightArm), 0.5);
  const up = vec3.subtract(vec3.create(), shoulders, chest);
  const ahead = vec3.transformQuat(vec3.create(), [0, 0, 1], rotationOf(world, entity));
  const turn = basis([...up] as Point, [...ahead] as Point);
  const at = vec3.add(vec3.create(), shoulders, vec3.transformQuat(vec3.create(), [0, -BACK.down, -BACK.behind], turn));
  return { at: [...at] as Point, turn: quat.rotateZ(quat.create(), turn, BACK.tilt) };
}

export const elbowOf = (side: Side): Point => [side * ELBOW[0], ELBOW[1], ELBOW[2]];

/** Plie le bras jusqu’à la main voulue. `weight` : de 0, le geste joué, à 1. */
export function holdHand(world: World, entity: number, side: Side, hold: Hold, weight: number): void {
  const bones = armOf(world.getComponent(entity, InhabitantIkComponent)!, side);
  const [arm, foreArm, hand] = bones;
  const turns = bones.map((bone) => transformOf(world, bone));
  const played = turns.map(({ rotation }) => quat.clone(rotation));
  const body = rotationOf(world, entity);
  const root = pointOf(world, arm);
  const [upper, lower] = [vec3.distance(root, pointOf(world, foreArm)), vec3.distance(pointOf(world, foreArm), pointOf(world, hand))];
  const target = fromBody(world, entity, hold.wrist);
  const toward = vec3.subtract(vec3.create(), target, root);
  const reach = Math.min(vec3.length(toward), (upper + lower) * STRETCH);
  vec3.normalize(toward, toward);
  const pole = vec3.transformQuat(vec3.create(), hold.elbow ?? elbowOf(side), body);
  vec3.normalize(pole, pole);
  const along = (length: number, way: vec3): Point => [...vec3.scaleAndAdd(vec3.create(), root, way, length)] as Point;
  // Le calcul lit la longueur des os et le côté du coude dans la pose qu’on lui donne : un bras tendu vers ce côté dit les deux.
  const solved = solveTwoBoneIk(root, along(upper, pole), along(upper + lower, pole), along(reach, toward));
  rotateToward(world, arm, pointOf(world, foreArm), solved.mid);
  refreshLimb(world, arm);
  rotateToward(world, foreArm, pointOf(world, hand), solved.end);
  refreshLimb(world, foreArm);
  const turned = quat.multiply(quat.create(), body, handTurn(side, hold));
  rotateTo(world, hand, turned);
  // La moitié du tour dans l’avant-bras : tout au poignet, la peau s’essorerait.
  const { rotation } = turns[2]!;
  const twist = 2 * Math.atan2(rotation[1], rotation[3]);
  quat.rotateY(turns[1]!.rotation, turns[1]!.rotation, Math.atan2(Math.sin(twist), Math.cos(twist)) / 2);
  turns[1]!.updateLocalTransform();
  refreshLimb(world, foreArm);
  rotateTo(world, hand, turned);
  turns.forEach((transform, index) => {
    quat.slerp(transform.rotation, played[index]!, transform.rotation, weight);
    transform.updateLocalTransform();
  });
  refreshLimb(world, arm);
}

function handTurn(side: Side, { fingers, palm }: Hold): quat {
  const from = basis([0, 1, 0], palmOf(side));
  return quat.multiply(quat.create(), basis(fingers, palm), quat.conjugate(from, from));
}

/** Le repère dont Y suit `along`, et Z s’approche le plus de `toward`. */
function basis(along: Point, toward: Point): quat {
  const y = vec3.normalize(vec3.create(), along);
  const x = vec3.normalize(vec3.create(), vec3.cross(vec3.create(), y, toward));
  const z = vec3.cross(vec3.create(), x, y);
  const turn = quat.fromMat3(quat.create(), mat3.fromValues(...(x as Point), ...(y as Point), ...(z as Point)));
  return quat.normalize(turn, turn);
}

/** Monte puis redescend entre deux instants, en douceur. */
export function pulse(t: number, { from, to, fade }: { from: number; to: number; fade: number }): number {
  return smooth(Math.min(t - from, to - t) / fade);
}

export function smooth(share: number): number {
  const held = Math.min(1, Math.max(0, share));
  return held * held * (3 - 2 * held);
}

/** Tourne un os autour des axes du corps, quelle que soit son orientation au repos. */
export function turnInBody(world: World, entity: number, bone: number, [pitch, yaw, roll]: Point): void {
  const body = rotationOf(world, entity);
  const turn = quat.fromEuler(quat.create(), ...([pitch, yaw, roll].map((angle) => (angle * 180) / Math.PI) as Point));
  const inWorld = quat.multiply(quat.create(), quat.multiply(quat.create(), body, turn), quat.conjugate(quat.create(), body));
  rotateTo(world, bone, quat.multiply(inWorld, inWorld, rotationOf(world, bone)));
}

export function armOf(ik: InhabitantIkComponent, side: Side): Point {
  return side === 1 ? [ik.leftArm, ik.leftForeArm, ik.leftHand] : [ik.rightArm, ik.rightForeArm, ik.rightHand];
}

/** Bras, épaule, haut du dos. */
export function chestOf(world: World, ik: InhabitantIkComponent): number {
  return parentOf(world, parentOf(world, ik.leftArm));
}

function childrenOf(world: World, bone: number): readonly number[] {
  return world.getComponent(bone, HierarchyComponent)?.children ?? [];
}

export function parentOf(world: World, bone: number): number {
  return world.getComponent(bone, HierarchyComponent)!.parent!;
}

/** Une direction du monde, dans le repère du corps. */
export function wayInBody(world: World, entity: number, way: Point): Point {
  const turn = rotationOf(world, entity);
  return [...vec3.transformQuat(vec3.create(), way, quat.conjugate(turn, turn))] as Point;
}

function transformOf(world: World, entity: number): TransformComponent {
  return world.getComponent(entity, TransformComponent)!;
}

export function pointOf(world: World, entity: number): Point {
  return [...mat4.getTranslation(vec3.create(), transformOf(world, entity).worldTransform)] as Point;
}

export function rotationOf(world: World, entity: number): quat {
  const rotation = mat4.getRotation(quat.create(), transformOf(world, entity).worldTransform);
  return quat.normalize(rotation, rotation);
}

export function inBody(world: World, entity: number, point: Point): Point {
  return [...vec3.transformMat4(vec3.create(), point, mat4.invert(mat4.create(), transformOf(world, entity).worldTransform)!)] as Point;
}

export function fromBody(world: World, entity: number, point: Point): Point {
  return [...vec3.transformMat4(vec3.create(), point, transformOf(world, entity).worldTransform)] as Point;
}
