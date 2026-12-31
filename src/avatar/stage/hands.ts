import { ENGINE_SYSTEMS, TransformComponent, type Scheduler, type World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { InhabitantIkComponent, refreshLimb, rotateToward } from '../../mocup/blockout/inhabitantIk';
import { FREE_HANDS, type HandHold, type Hands } from '../hands';
import { SIDES, type Side } from '../sides';
import { pointOf, reach, rotationOf, swing, type Joints, type Point } from './limb';

/** Ce qui tient les mains d’un personnage. Sans cible, elles suivent son geste. */
export class HandsComponent {
  public static readonly componentName = 'HandsComponent';

  public holds: Hands = FREE_HANDS;
}

/** L’angle du coude le plus fermé, en radians. */
const ELBOW_FOLD = 0.6;
/** Vers où tombe un coude au repos, depuis le corps : en bas, un peu en arrière et en dehors. */
const ELBOW_REST = { out: 0.35, down: -1, back: -0.4 };
/** Au bout de chaque réglage, en radians. */
const REACH = { elbow: 1.3, bend: 1.2, tilt: 0.5, twist: 1.5 };
/** Les axes du poignet gauche dans son os, tel que le squelette le pose. Le droit en est le miroir. */
const WRIST = { bend: [0.62, 0, -0.78], tilt: [0.78, 0, 0.62] } as const;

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
    for (const side of SIDES) if (holds[side] && holds[side].weight > 0) holdHand(world, entity, armOf(ik, side), side, holds[side]);
  }
}

/** Où est le poignet en ce moment. */
export function wristOf(world: World, entity: number, side: Side): Point | null {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  return ik ? pointOf(world, armOf(ik, side)[2]) : null;
}

function armOf(ik: InhabitantIkComponent, side: Side): Point {
  return side === 'left' ? [ik.leftArm, ik.leftForeArm, ik.leftHand] : [ik.rightArm, ik.rightForeArm, ik.rightHand];
}

function holdHand(world: World, entity: number, bones: Point, side: Side, hold: HandHold): void {
  const [arm, foreArm, hand] = bones;
  const turns = bones.map((bone) => world.getComponent(bone, TransformComponent)!);
  const played = turns.map(({ rotation }) => quat.clone(rotation));
  const mirror = side === 'left' ? 1 : -1;
  const from = bones.map((bone) => pointOf(world, bone)) as unknown as Joints;
  const rest = elbowWay(world, entity, mirror);
  // Écarter le coude, c’est le faire tourner autour de la ligne qui va de l’épaule au poignet.
  const pole = (toward: vec3): vec3 => vec3.transformQuat(vec3.create(), rest, quat.setAxisAngle(quat.create(), toward, mirror * hold.elbow * REACH.elbow));
  const { mid, end } = reach(from, hold.at, { pole, fold: ELBOW_FOLD });
  swing(world, arm, from, [from[0], mid, end]);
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

function elbowWay(world: World, entity: number, mirror: number): vec3 {
  const way = vec3.fromValues(mirror * ELBOW_REST.out, ELBOW_REST.down, ELBOW_REST.back);
  vec3.transformQuat(way, way, rotationOf(world, entity));
  return vec3.normalize(way, way);
}

function wristTurn([x, y, z]: readonly [number, number, number], mirror: number, angle: number): quat {
  return quat.setAxisAngle(quat.create(), vec3.normalize(vec3.create(), [x, y, mirror * z]), angle);
}
