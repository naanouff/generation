import { ENGINE_SYSTEMS, HierarchyComponent, TransformComponent, type Scheduler, type World } from '@naanouff/w3dts-core';
import { mat3, mat4, quat, vec3 } from 'gl-matrix';
import { smoothstep } from '../../cinematic/sets/kit';
import { refreshLimb, rotateToward } from '../../mocup/blockout/inhabitantIk';
import { LegBonesComponent, type LegBones } from '../../mocup/blockout/legBones';
import { FREE_FEET, type Feet, type FootHold } from '../feet';
import { SIDES, type Side } from '../sides';
import { rotateTo } from './gaze';
import { pointOf, reach, rotationOf, STRETCH, swing, type Joints, type Point } from './limb';

type Ground = (x: number, z: number) => number;

/** Ce qui tient les pieds d’un personnage, et le sol où ils se posent. Sans cible, ils suivent son geste. */
export class FeetComponent {
  public static readonly componentName = 'FeetComponent';

  public holds: Feet = FREE_FEET;

  public constructor(public readonly ground: Ground) {}
}

/** L’angle du genou le plus fermé, en radians. */
const KNEE_FOLD = 0.6;
/** Au bout de chaque réglage, en radians. */
const REACH = { knee: 0.9, point: 0.7, turn: 0.8 };
/** Le bassin ne descend pas plus bas, en part de la jambe : au-delà, la cible est hors de portée. */
const HIPS_DROP = 0.45;
/** La cheville au-dessus du sol, pied à plat, puis ce qui la sépare des orteils et du talon, en mètres. */
const SOLE = 0.085;
const TOES = 0.13;
const HEEL = 0.05;
/** À cette hauteur, le pied ne suit plus la pente ; et l’écart entre deux points du sol pour la lire. */
const SLOPE = { fades: 0.12, step: 0.08 };
/** Une jambe droite plie quand même vers l’avant : son genou est vu un rien devant, en mètres. */
const AHEAD = 0.01;
const UP: vec3 = [0, 1, 0];

/** Une jambe telle que le geste la pose, et où doit aller son pied. */
type Leg = { bones: LegBones; played: Joints; foot: quat; hold: FootHold | null; goal: Point; turn: quat; mirror: number };

/** Passe après les gestes et avant les mains : quand le bassin descend, les bras descendent avec lui. */
export function installFeet(scheduler: Scheduler): void {
  scheduler.wrapSystem(ENGINE_SYSTEMS.animation, (animation) => (world, deltaTime, totalTime) => {
    animation(world, deltaTime, totalTime);
    holdFeet(world);
  });
}

export function holdFeet(world: World): void {
  const holding: [number, FeetComponent][] = [];
  // Le moteur réutilise le tableau qu’il rend à chaque tour : on en sort le composant tout de suite.
  for (const [entity, [feet]] of world.query<[FeetComponent]>([FeetComponent]).iter()) {
    if (SIDES.some((side) => (feet.holds[side]?.weight ?? 0) > 0)) holding.push([entity, feet]);
  }
  for (const [entity, { holds, ground }] of holding) {
    const bones = world.getComponent(entity, LegBonesComponent);
    if (!bones) continue;
    refreshLimb(world, entity);
    const legs = SIDES.map((side) => legOf(world, bones[side], side, holds[side], ground));
    const dropped = lowerHips(world, bones.hips, legs);
    const facing = vec3.transformQuat(vec3.create(), [0, 0, 1], rotationOf(world, entity));
    for (const leg of legs) if (leg.hold || dropped) placeLeg(world, leg, facing);
  }
}

/** Où est la cheville en ce moment. */
export function ankleOf(world: World, entity: number, side: Side): Point | null {
  const bones = world.getComponent(entity, LegBonesComponent);
  return bones ? pointOf(world, bones[side][2]) : null;
}

function legOf(world: World, bones: LegBones, side: Side, asked: FootHold | null, ground: Ground): Leg {
  const [thigh, shin, foot, toes] = bones;
  const played: Joints = [pointOf(world, thigh), pointOf(world, shin), pointOf(world, foot)];
  const ankle = played[2];
  const mirror = side === 'left' ? 1 : -1;
  const leg = { bones, played, foot: rotationOf(world, foot), mirror };
  const hold = asked && asked.weight > 0 ? asked : null;
  if (!hold) return { ...leg, hold, goal: ankle, turn: quat.create() };
  const size = mat4.getScaling(vec3.create(), world.getComponent(foot, TransformComponent)!.worldTransform)[1]!;
  const [x, y, z] = hold.at;
  const angle = hold.point * REACH.point;
  // Un geste peut enfoncer un peu la semelle : le pied tenu ne remonte pas pour autant.
  const flat = Math.min(SOLE * size, Math.max(0, ankle[1] - ground(ankle[0], ankle[2])));
  const lift = Math.max(TOES * Math.sin(-angle), HEEL * Math.sin(angle), 0) * size;
  const lowest = ground(x, z) + flat + lift;
  const goal: Point = [x, Math.max(y, lowest), z];
  const near = 1 - smoothstep(0, SLOPE.fades, goal[1] - lowest);
  const turn = footTurn(vec3.subtract(vec3.create(), pointOf(world, toes), ankle), hold, angle, mirror);
  const slope = quat.slerp(quat.create(), quat.create(), quat.rotationTo(quat.create(), UP, slopeAt(ground, x, z)), near);
  quat.multiply(turn, slope, turn);
  return { ...leg, hold, goal: [...vec3.lerp(vec3.create(), ankle, goal, hold.weight)] as Point, turn: quat.slerp(turn, quat.create(), turn, hold.weight) };
}

/** Le pied tourne sur la cheville, puis sa pointe se lève ou se baisse. */
function footTurn(toes: vec3, { turn }: FootHold, angle: number, mirror: number): quat {
  const side = vec3.normalize(vec3.create(), vec3.cross(vec3.create(), toes, UP));
  const pointed = quat.setAxisAngle(quat.create(), side, angle);
  return quat.multiply(quat.create(), quat.setAxisAngle(quat.create(), UP, mirror * turn * REACH.turn), pointed);
}

function slopeAt(ground: Ground, x: number, z: number): vec3 {
  const { step } = SLOPE;
  const normal = vec3.fromValues(ground(x - step, z) - ground(x + step, z), 2 * step, ground(x, z - step) - ground(x, z + step));
  return vec3.normalize(normal, normal);
}

/** Une jambe trop courte pour sa cible fait descendre le bassin. Vrai s’il a bougé. */
function lowerHips(world: World, hips: number, legs: readonly Leg[]): boolean {
  const missing = legs.map(({ played, goal }) => {
    const flat = Math.hypot(goal[0] - played[0][0], goal[2] - played[0][2]);
    const longest = longestOf(played);
    const needed = played[0][1] - goal[1] - Math.sqrt(Math.max(0, longest ** 2 - flat ** 2));
    return Math.min(needed, longest * HIPS_DROP);
  });
  const drop = Math.max(...missing);
  if (drop < 1e-5) return false;
  const transform = world.getComponent(hips, TransformComponent)!;
  const above = world.getComponent(world.getComponent(hips, HierarchyComponent)?.parent ?? -1, TransformComponent);
  const move = vec3.fromValues(0, -drop, 0);
  if (above) vec3.transformMat3(move, move, mat3.invert(mat3.create(), mat3.fromMat4(mat3.create(), above.worldTransform))!);
  vec3.add(transform.position, transform.position, move);
  transform.updateLocalTransform();
  refreshLimb(world, hips);
  return true;
}

/** Une jambe que le geste tend déjà tout à fait garde sa longueur. */
function longestOf([hip, knee, ankle]: Joints): number {
  return Math.max((vec3.distance(hip, knee) + vec3.distance(knee, ankle)) * STRETCH, vec3.distance(hip, ankle));
}

function placeLeg(world: World, { bones, played, foot, hold, goal, turn, mirror }: Leg, facing: vec3): void {
  const [thigh, shin, ankle] = bones;
  const from = [pointOf(world, thigh), pointOf(world, shin), pointOf(world, ankle)] as const;
  const spread = mirror * (hold ? hold.knee * hold.weight : 0) * REACH.knee;
  const { mid, end } = reach(from, goal, { pole: (toward) => kneeWay(played, facing, toward, spread), fold: KNEE_FOLD, longest: longestOf(played) });
  swing(world, thigh, from, [from[0], mid, end]);
  rotateToward(world, shin, pointOf(world, ankle), end);
  refreshLimb(world, shin);
  // Le pied garde le sens que lui donne le geste, quoi que fasse la jambe.
  rotateTo(world, ankle, quat.multiply(quat.create(), turn, foot));
}

/** Le genou garde le côté que lui donne le geste, et tourne avec la jambe : pied levé devant, il monte. */
function kneeWay([hip, knee, ankle]: Joints, facing: vec3, toward: vec3, spread: number): vec3 {
  const line = vec3.normalize(vec3.create(), vec3.subtract(vec3.create(), ankle, hip));
  const way = vec3.scaleAndAdd(vec3.create(), vec3.subtract(vec3.create(), knee, hip), facing, AHEAD);
  vec3.scaleAndAdd(way, way, line, -vec3.dot(way, line));
  vec3.normalize(way, way);
  vec3.transformQuat(way, way, quat.rotationTo(quat.create(), line, toward));
  return vec3.transformQuat(way, way, quat.setAxisAngle(quat.create(), toward, -spread));
}
