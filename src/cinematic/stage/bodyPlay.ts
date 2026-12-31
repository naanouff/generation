import { solveTwoBoneIk } from '@naanouff/w3dts-animation';
import { HierarchyComponent, TransformComponent, type World } from '@naanouff/w3dts-core';
import { mat3, mat4, quat, vec3 } from 'gl-matrix';
import { rotateTo } from '../../avatar/stage/gaze';
import { InhabitantIkComponent, refreshLimb, rotateToward } from '../../mocup/blockout/inhabitantIk';

type Point = [number, number, number];
/** À gauche du corps : 1. À droite : −1. */
type Side = 1 | -1;
/** Où va une main, dans le repère du corps : le poignet, les doigts, et le côté de la paume. */
type Hold = { wrist: Point; fingers: Point; palm: Point };

const SIDES = [1, -1] as const;
/** Dans l’os d’une main, les doigts suivent +Y ; la paume regarde ce côté, en miroir d’une main à l’autre. */
const palmOf = (side: Side): Point => [-0.78, 0, -0.62 * side];
/** Un coude tombe, un peu en dehors et en arrière. */
const ELBOW: Point = [0.55, -1, -0.35];
/** Un bras tout à fait droit ne sait plus de quel côté plier. */
const STRETCH = 0.99;

/** Le panier contre le ventre, depuis le haut du dos, en mètres pour un corps d’1 m d’échelle. */
export const BASKET = { forward: 0.27, down: 0.3, width: 0.28 };
/** Une main sous chaque flanc du panier : `out` du milieu, `up` depuis le fond. */
const FLANK = { out: 0.135, up: 0.055, back: 0.075 };

/** Assis dans le froid : une boucle de neuf secondes, où l’on se frotte les mains puis où l’on frissonne. */
export const COLD_LOOP = 9;
const RUB = { from: 0.4, to: 3.9, fade: 0.8, rate: 2.1, travel: 0.045 };
const SHIVER = { from: 4.9, to: 6.1, fade: 0.35, rate: 8.5 };
const BREATH_SECONDS = 3;

/** Les réglages du corps à un instant de la boucle, en radians, et la part du frottement, de 0 à 1. */
export function coldPlay(time: number): { lean: number; sway: number; shrug: number; rub: number; slide: number } {
  const t = time % COLD_LOOP;
  const rub = pulse(t, RUB);
  const shiver = pulse(t, SHIVER) * Math.sin(t * SHIVER.rate * Math.PI * 2);
  const breath = Math.sin((t / BREATH_SECONDS) * Math.PI * 2);
  return {
    lean: 0.1 * rub - 0.03 * breath + 0.012 * shiver,
    sway: 0.035 * Math.sin((t / COLD_LOOP) * Math.PI * 4) + 0.015 * shiver,
    shrug: 0.05 * breath + 0.14 * pulse(t, SHIVER) + 0.02 * shiver,
    rub,
    slide: RUB.travel * Math.sin(t * RUB.rate * Math.PI * 2),
  };
}

/** Le buste respire, frissonne et se penche ; les mains se frottent devant lui. Après le geste, avant le regard. */
export function sitInTheCold(world: World, entity: number, time: number, weight: number): void {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  if (!ik || weight <= 0) return;
  refreshLimb(world, entity);
  const { lean, sway, shrug, rub, slide } = coldPlay(time);
  const chest = chestOf(world, ik);
  const spine = parentOf(world, chest);
  for (const bone of [spine, chest]) turnInBody(world, entity, bone, [weight * lean, 0, weight * sway]);
  for (const side of SIDES) turnInBody(world, entity, parentOf(world, armOf(ik, side)[0]), [0, 0, weight * side * shrug]);
  if (rub <= 0) return;
  const [x, y, z] = inBody(world, entity, pointOf(world, chest));
  for (const side of SIDES) {
    const wrist: Point = [x + side * 0.035, y - 0.13 + side * slide, z + 0.3 + side * slide * 0.5];
    holdHand(world, entity, side, { wrist, fingers: [-side * 0.12, 0.75, 0.65], palm: [-side, 0, 0] }, rub * weight);
  }
}

/** Les deux mains sous les flancs du panier. Rend où le poser : son fond, dans le monde. */
export function carryBasket(world: World, entity: number): Point | null {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  if (!ik) return null;
  refreshLimb(world, entity);
  const [x, y, z] = inBody(world, entity, pointOf(world, chestOf(world, ik)));
  const [middle, bottom, front] = [x, y - BASKET.down, z + BASKET.forward];
  for (const side of SIDES) {
    const wrist: Point = [middle + side * FLANK.out, bottom + FLANK.up, front - FLANK.back];
    holdHand(world, entity, side, { wrist, fingers: [-side * 0.3, 0.05, 1], palm: [-side, 0.45, 0] }, 1);
  }
  return fromBody(world, entity, [middle, bottom, front]);
}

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
  const pole = vec3.transformQuat(vec3.create(), [side * ELBOW[0], ELBOW[1], ELBOW[2]], body);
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
function pulse(t: number, { from, to, fade }: { from: number; to: number; fade: number }): number {
  const rise = Math.min(1, Math.max(0, Math.min(t - from, to - t) / fade));
  return rise * rise * (3 - 2 * rise);
}

/** Tourne un os autour des axes du corps, quelle que soit son orientation au repos. */
function turnInBody(world: World, entity: number, bone: number, [pitch, yaw, roll]: Point): void {
  const body = rotationOf(world, entity);
  const turn = quat.fromEuler(quat.create(), ...([pitch, yaw, roll].map((angle) => (angle * 180) / Math.PI) as Point));
  const inWorld = quat.multiply(quat.create(), quat.multiply(quat.create(), body, turn), quat.conjugate(quat.create(), body));
  rotateTo(world, bone, quat.multiply(inWorld, inWorld, rotationOf(world, bone)));
}

function armOf(ik: InhabitantIkComponent, side: Side): Point {
  return side === 1 ? [ik.leftArm, ik.leftForeArm, ik.leftHand] : [ik.rightArm, ik.rightForeArm, ik.rightHand];
}

/** Bras, épaule, haut du dos. */
function chestOf(world: World, ik: InhabitantIkComponent): number {
  return parentOf(world, parentOf(world, ik.leftArm));
}

function parentOf(world: World, bone: number): number {
  return world.getComponent(bone, HierarchyComponent)!.parent!;
}

function transformOf(world: World, entity: number): TransformComponent {
  return world.getComponent(entity, TransformComponent)!;
}

function pointOf(world: World, entity: number): Point {
  return [...mat4.getTranslation(vec3.create(), transformOf(world, entity).worldTransform)] as Point;
}

function rotationOf(world: World, entity: number): quat {
  const rotation = mat4.getRotation(quat.create(), transformOf(world, entity).worldTransform);
  return quat.normalize(rotation, rotation);
}

function inBody(world: World, entity: number, point: Point): Point {
  return [...vec3.transformMat4(vec3.create(), point, mat4.invert(mat4.create(), transformOf(world, entity).worldTransform)!)] as Point;
}

function fromBody(world: World, entity: number, point: Point): Point {
  return [...vec3.transformMat4(vec3.create(), point, transformOf(world, entity).worldTransform)] as Point;
}
