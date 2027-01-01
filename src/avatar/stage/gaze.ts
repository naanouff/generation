import { ENGINE_SYSTEMS, HierarchyComponent, TransformComponent, type Scheduler, type World } from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { AvatarFaceComponent, turnEyes } from '../../mocup/blockout/avatarFace';
import { refreshLimb } from '../../mocup/blockout/inhabitantIk';
import { InhabitantLookComponent } from '../../mocup/blockout/inhabitantLook';
import { eyeGaze, type Gaze } from '../face';

type Point = readonly [number, number, number];

/** Une cible et sa part : un point du monde, le visage d’un autre, ou rien, c’est-à-dire droit devant. */
export type GazeAim = { at: Point | { face: number } | null; weight: number };

/** Ce que regarde un personnage. Sans cible, sa tête suit son geste. */
export class GazeComponent {
  public static readonly componentName = 'GazeComponent';

  public aims: readonly GazeAim[] = [];
  /** Faux si ses yeux sont peints : la tête fait alors presque tout. */
  public eyesPlay = true;
}

const HEAD_YAW_MAX = 1.05;
const HEAD_PITCH_MAX = 0.5;
/** La part de la tête dans un regard, puis celle du cou dans le mouvement de la tête. */
const HEAD_SHARE = 0.55;
const PAINTED_HEAD_SHARE = 0.9;
const NECK_SHARE = 0.4;

/** Une cible se perd entre ces deux angles, en radians, et entre ces deux distances au sol, en mètres. */
const LOST = { from: 1.7, to: 2.6, near: 0.15, far: 0.7 };

/** La part gardée d’une cible : passée dans le dos ou sous les pieds, elle ferait sauter la tête d’une épaule à l’autre. */
export function inSight(yaw: number, away: number): number {
  const eased = (from: number, to: number, value: number): number => {
    const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
    return share * share * (3 - 2 * share);
  };
  return eased(LOST.near, LOST.far, away) * (1 - eased(LOST.from, LOST.to, Math.abs(yaw)));
}

/** La tête fait une partie du chemin, les yeux le reste, dans la limite de chacun. */
export function splitGaze({ yaw, pitch }: Gaze, eyesPlay: boolean): { head: Gaze; eyes: Gaze } {
  const share = eyesPlay ? HEAD_SHARE : PAINTED_HEAD_SHARE;
  // Au-delà de ce que l’œil peut faire, la tête prend plus que sa part.
  const reach = eyeGaze({ yaw: yaw * (1 - share), pitch: pitch * (1 - share) });
  const head = { yaw: within(yaw - reach.yaw, HEAD_YAW_MAX), pitch: within(pitch - reach.pitch, HEAD_PITCH_MAX) };
  return { head, eyes: eyeGaze({ yaw: yaw - head.yaw, pitch: pitch - head.pitch }) };
}

/** Passe après les gestes : la tête tourne par-dessus ce que joue le corps. */
export function installGaze(scheduler: Scheduler): () => void {
  return scheduler.wrapSystem(ENGINE_SYSTEMS.animation, (animation) => (world, deltaTime, totalTime) => {
    animation(world, deltaTime, totalTime);
    aimGazes(world);
  });
}

export function aimGazes(world: World): void {
  const looking: [number, GazeComponent][] = [];
  // Le moteur réutilise le tableau qu’il rend à chaque tour : on en sort le composant tout de suite.
  for (const [entity, [gaze]] of world.query<[GazeComponent]>([GazeComponent]).iter()) if (gaze.aims.length > 0) looking.push([entity, gaze]);
  // Tous les corps d’abord : deux personnes qui se regardent visent la même image.
  const placed = new Set(looking.flatMap(([entity, gaze]) => [entity, ...gaze.aims.flatMap(({ at }) => (at && 'face' in at ? [at.face] : []))]));
  for (const entity of placed) refreshLimb(world, entity);
  const eyes = new Map([...placed].map((entity) => [entity, eyesOf(world, entity)]));
  for (const [entity, gaze] of looking) {
    const from = eyes.get(entity);
    if (!from) continue;
    let yaw = 0;
    let pitch = 0;
    for (const { at, weight } of gaze.aims) {
      const target = at && 'face' in at ? eyes.get(at.face)?.middle : at;
      if (!target) continue;
      const toward = vec3.subtract(vec3.create(), target as vec3, from.middle);
      vec3.transformQuat(toward, toward, quat.conjugate(quat.create(), from.facing));
      const aside = Math.atan2(toward[0], toward[2]);
      const away = Math.hypot(toward[0], toward[2]);
      const kept = weight * inSight(aside, away);
      yaw += kept * aside;
      pitch += kept * Math.atan2(toward[1], away);
    }
    const { head, eyes: left } = splitGaze({ yaw, pitch }, gaze.eyesPlay);
    turnHead(world, entity, from.facing, head);
    turnEyes(world, entity, left);
  }
}

/** Le milieu des yeux, et vers où le visage est tourné. L’os d’un œil, au repos, regarde droit devant. */
function eyesOf(world: World, entity: number): { middle: vec3; facing: quat } | null {
  const face = world.getComponent(entity, AvatarFaceComponent);
  const head = transformOf(world, world.getComponent(entity, InhabitantLookComponent)?.headEntity);
  if (!face || !head) return null;
  const middle = vec3.create();
  for (const { entity: eye } of face.eyes) {
    vec3.scaleAndAdd(middle, middle, mat4.getTranslation(vec3.create(), transformOf(world, eye)!.worldTransform), 1 / face.eyes.length);
  }
  const facing = quat.multiply(quat.create(), rotationOf(head), face.eyes[0]!.rest);
  return { middle, facing: quat.normalize(facing, facing) };
}

function turnHead(world: World, entity: number, facing: quat, { yaw, pitch }: Gaze): void {
  const look = world.getComponent(entity, InhabitantLookComponent)!;
  const turned = (share: number): quat => {
    const local = quat.fromEuler(quat.create(), (-pitch * share * 180) / Math.PI, (yaw * share * 180) / Math.PI, 0);
    const world = quat.multiply(quat.create(), facing, local);
    return quat.multiply(world, world, quat.conjugate(quat.create(), facing));
  };
  const headBefore = rotationOf(transformOf(world, look.headEntity)!);
  rotateTo(world, look.neckEntity, quat.multiply(quat.create(), turned(NECK_SHARE), rotationOf(transformOf(world, look.neckEntity)!)));
  rotateTo(world, look.headEntity, quat.multiply(quat.create(), turned(1), headBefore));
}

/** Donne à un os cette orientation dans le monde. */
export function rotateTo(world: World, bone: number, rotation: quat): void {
  const transform = transformOf(world, bone)!;
  const above = transformOf(world, world.getComponent(bone, HierarchyComponent)?.parent);
  const parent = above ? rotationOf(above) : quat.create();
  quat.multiply(transform.rotation, quat.invert(parent, parent)!, rotation);
  transform.updateLocalTransform();
  refreshLimb(world, bone);
}

function transformOf(world: World, entity: number | null | undefined): TransformComponent | undefined {
  return entity === null || entity === undefined ? undefined : world.getComponent(entity, TransformComponent);
}

function rotationOf(transform: TransformComponent): quat {
  const rotation = mat4.getRotation(quat.create(), transform.worldTransform);
  return quat.normalize(rotation, rotation);
}

function within(value: number, limit: number): number {
  return Math.min(limit, Math.max(-limit, value));
}
