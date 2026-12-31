import { solveTwoBoneIk } from '@naanouff/w3dts-animation';
import { ENGINE_SYSTEMS, TransformComponent, type Scheduler, type World } from '@naanouff/w3dts-core';
import { mat3, mat4, quat, vec3 } from 'gl-matrix';
import { InhabitantIkComponent, refreshLimb, rotateToward } from '../../mocup/blockout/inhabitantIk';
import { FREE_HANDS, HAND_SIDES, type HandHold, type Hands, type HandSide } from '../hands';
import { rotateTo } from './gaze';

type Point = [number, number, number];

/** Ce qui tient les mains d’un personnage. Sans cible, elles suivent son geste. */
export class HandsComponent {
  public static readonly componentName = 'HandsComponent';

  public holds: Hands = FREE_HANDS;
}

/** Bras presque tendu, jamais tout à fait : un coude droit ne sait plus de quel côté plier. */
const STRETCH = 0.995;
/** L’angle du coude le plus fermé, en radians. */
const ELBOW_FOLD = 0.6;
/** Vers où tombe un coude au repos, depuis le corps : en bas, un peu en arrière et en dehors. */
const ELBOW_REST = { out: 0.35, down: -1, back: -0.4 };
/** Au bout de chaque réglage, en radians. */
const REACH = { elbow: 1.3, bend: 1.2, tilt: 0.5, twist: 1.5 };
/** Les axes du poignet gauche dans son os, tel que le squelette le pose. Le droit en est le miroir. */
const WRIST = { bend: [0.62, 0, -0.78], tilt: [0.78, 0, 0.62] } as const;
/** Sous cette part, un bras est trop droit pour montrer de quel côté il plie. */
const STRAIGHT = 0.05;

/** Passe après les gestes : les mains rejoignent leur cible par-dessus ce que joue le corps. */
export function installHands(scheduler: Scheduler): void {
  scheduler.wrapSystem(ENGINE_SYSTEMS.animation, (animation) => (world, deltaTime, totalTime) => {
    animation(world, deltaTime, totalTime);
    holdHands(world);
  });
}

export function holdHands(world: World): void {
  const holding: [number, Hands][] = [];
  // Le moteur réutilise le tableau qu’il rend à chaque tour : on en sort le composant tout de suite.
  for (const [entity, [{ holds }]] of world.query<[HandsComponent]>([HandsComponent]).iter()) if (holds.left || holds.right) holding.push([entity, holds]);
  for (const [entity, holds] of holding) {
    const ik = world.getComponent(entity, InhabitantIkComponent);
    if (!ik) continue;
    refreshLimb(world, entity);
    for (const side of HAND_SIDES) if (holds[side] && holds[side].weight > 0) holdHand(world, entity, armOf(ik, side), side, holds[side]);
  }
}

/** Où est le poignet en ce moment. */
export function wristOf(world: World, entity: number, side: HandSide): Point | null {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  return ik ? pointOf(world, armOf(ik, side)[2]) : null;
}

function armOf(ik: InhabitantIkComponent, side: HandSide): Point {
  return side === 'left' ? [ik.leftArm, ik.leftForeArm, ik.leftHand] : [ik.rightArm, ik.rightForeArm, ik.rightHand];
}

function holdHand(world: World, entity: number, bones: Point, side: HandSide, hold: HandHold): void {
  const [arm, foreArm, hand] = bones;
  const turns = bones.map((bone) => world.getComponent(bone, TransformComponent)!);
  const played = turns.map(({ rotation }) => quat.clone(rotation));
  const mirror = side === 'left' ? 1 : -1;
  const from = bones.map((bone) => pointOf(world, bone)) as [Point, Point, Point];
  const { mid, end } = reach(from, hold, elbowWay(world, entity, mirror), mirror);
  swingArm(world, arm, from, [from[0], mid, end]);
  rotateToward(world, foreArm, pointOf(world, hand), end);
  // La moitié du tour dans l’avant-bras : tout au poignet, la peau s’essorerait.
  const half = quat.setAxisAngle(quat.create(), [0, 1, 0], (-mirror * hold.twist * REACH.twist) / 2);
  const wrist = quat.multiply(quat.create(), wristTurn(WRIST.bend, mirror, hold.bend * REACH.bend), wristTurn(WRIST.tilt, mirror, hold.tilt * REACH.tilt));
  quat.multiply(turns[1]!.rotation, turns[1]!.rotation, half);
  quat.multiply(turns[2]!.rotation, quat.multiply(quat.create(), half, turns[2]!.rotation), wrist);
  turns.forEach((transform, index) => {
    quat.slerp(transform.rotation, played[index]!, transform.rotation, hold.weight);
    transform.updateLocalTransform();
  });
  refreshLimb(world, arm);
}

/** Le coude et le poignet qui mènent à la cible, à une distance que le bras peut faire. */
function reach([root, mid, end]: readonly [Point, Point, Point], { at, elbow }: HandHold, rest: vec3, mirror: number): { mid: Point; end: Point } {
  const [upper, lower] = [vec3.distance(root, mid), vec3.distance(mid, end)];
  const toward = vec3.subtract(vec3.create(), at as vec3, root);
  const nearest = Math.sqrt(upper ** 2 + lower ** 2 - 2 * upper * lower * Math.cos(ELBOW_FOLD));
  const distance = Math.min((upper + lower) * STRETCH, Math.max(nearest, vec3.length(toward)));
  if (vec3.length(toward) < 1e-4) vec3.copy(toward, rest);
  vec3.normalize(toward, toward);
  // Écarter le coude, c’est le faire tourner autour de la ligne qui va de l’épaule au poignet.
  const pole = vec3.transformQuat(vec3.create(), rest, quat.setAxisAngle(quat.create(), toward, mirror * elbow * REACH.elbow));
  const along = (length: number, way: vec3): Point => [...vec3.scaleAndAdd(vec3.create(), root, way, length)] as Point;
  // Le calcul lit la longueur des os et le côté du coude dans la pose qu’on lui donne : un bras tendu vers ce côté dit les deux.
  return solveTwoBoneIk(root, along(upper, pole), along(upper + lower, pole), along(distance, toward));
}

function elbowWay(world: World, entity: number, mirror: number): vec3 {
  const way = vec3.fromValues(mirror * ELBOW_REST.out, ELBOW_REST.down, ELBOW_REST.back);
  vec3.transformQuat(way, way, rotationOf(world, entity));
  return vec3.normalize(way, way);
}

/** Tourne le bras vers son nouveau coude, et garde le pli de la peau du côté où le coude plie. */
function swingArm(world: World, arm: number, before: readonly [Point, Point, Point], after: readonly [Point, Point, Point]): void {
  const [old, next] = [foldOf(before), foldOf(after)];
  if (!old || !next) rotateToward(world, arm, before[1], after[1]);
  else rotateTo(world, arm, quat.multiply(quat.create(), quat.multiply(quat.create(), next, quat.conjugate(quat.create(), old)), rotationOf(world, arm)));
  refreshLimb(world, arm);
}

/** L’orientation d’un bras : son os, et la charnière du coude. Rien si le bras est trop droit. */
function foldOf([root, mid, end]: readonly [Point, Point, Point]): quat | null {
  const bone = vec3.normalize(vec3.create(), vec3.subtract(vec3.create(), mid, root));
  const next = vec3.normalize(vec3.create(), vec3.subtract(vec3.create(), end, mid));
  const hinge = vec3.cross(vec3.create(), bone, next);
  if (vec3.length(hinge) < STRAIGHT) return null;
  vec3.normalize(hinge, hinge);
  const third = vec3.cross(vec3.create(), hinge, bone);
  const turn = quat.fromMat3(quat.create(), mat3.fromValues(...(hinge as Point), ...(bone as Point), ...(third as Point)));
  return quat.normalize(turn, turn);
}

function wristTurn([x, y, z]: readonly [number, number, number], mirror: number, angle: number): quat {
  return quat.setAxisAngle(quat.create(), vec3.normalize(vec3.create(), [x, y, mirror * z]), angle);
}

function pointOf(world: World, entity: number): Point {
  return [...mat4.getTranslation(vec3.create(), world.getComponent(entity, TransformComponent)!.worldTransform)] as Point;
}

function rotationOf(world: World, entity: number): quat {
  const rotation = mat4.getRotation(quat.create(), world.getComponent(entity, TransformComponent)!.worldTransform);
  return quat.normalize(rotation, rotation);
}
