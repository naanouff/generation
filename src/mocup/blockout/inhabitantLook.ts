import {
  ENGINE_SYSTEMS,
  GltfAnimationPlayerComponent,
  TransformComponent,
  type Scheduler,
  type World,
} from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { quat } from 'gl-matrix';
import { lookAheadPoint, wrapAngle } from './navPath';
import { yawToward } from './inhabitantWander';
import { applyInhabitantIk } from './inhabitantIk';
import { steadyStaffs } from './travelLoads';
import { PoseMixer } from './poseMixer';

export const NECK_YAW_MAX = 0.55;
export const HEAD_YAW_MAX = 0.7;
export const BODY_TURN_RATE = 2.4;
export const LOOK_AHEAD_DISTANCE = 1.4;

export class InhabitantLookComponent {
  public static readonly componentName = 'InhabitantLookComponent';

  public constructor(
    public neckEntity: number,
    public headEntity: number,
    /** Angle du regard à l’écran, qui rejoint sa cible en douceur. */
    public yaw = 0
  ) {}
}

export type LookSplit = {
  neck: number;
  head: number;
};

export function splitLookYaw(delta: number): LookSplit {
  const clamped = clamp(delta, -(NECK_YAW_MAX + HEAD_YAW_MAX), NECK_YAW_MAX + HEAD_YAW_MAX);
  const neck = clamp(clamped * 0.4, -NECK_YAW_MAX, NECK_YAW_MAX);
  const head = clamp(clamped - neck, -HEAD_YAW_MAX, HEAD_YAW_MAX);
  return { neck, head };
}

export function turnToward(current: number, target: number, maxStep: number): number {
  const delta = wrapAngle(target - current);
  if (Math.abs(delta) <= maxStep) return wrapAngle(target);
  return wrapAngle(current + Math.sign(delta) * maxStep);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function installInhabitantLook(
  scheduler: Scheduler,
  isPaused: () => boolean = () => false,
  pace: () => number = () => 1,
  /** Une cut scene se joue : la partie est en pause, mais ses acteurs bougent, et leur regard ne vient que d’elle. */
  staged: () => boolean = () => false
): void {
  scheduler.wrapSystem(ENGINE_SYSTEMS.animation, (animation) => (world, deltaTime, totalTime) => {
    if (staged()) return animation(world, deltaTime, totalTime);
    const paused = isPaused();
    if (paused && !someoneAwaitsFirstPose(world)) return;
    const animDelta = paused ? 0 : deltaTime * Math.max(1, pace());
    animation(world, animDelta, totalTime);
    applyInhabitantLook(world, animDelta);
    applyInhabitantIk(world);
    steadyStaffs(world);
  });
}

/** Une partie reprise s’ouvre en pause : chacun y prend sa première pose, sans que le temps avance. */
function someoneAwaitsFirstPose(world: World): boolean {
  const players = world.query<[GltfAnimationPlayerComponent]>([GltfAnimationPlayerComponent]);
  for (const [, [player]] of players.iter()) {
    if (player.source instanceof PoseMixer && player.source.awaitsFirstPose) return true;
  }
  return false;
}

const LOOK_SMOOTHING_SECONDS = 0.18;

export function applyInhabitantLook(world: World, deltaTime: number): void {
  const agents = world.query<[TransformComponent, NavAgentComponent, InhabitantLookComponent]>([
    TransformComponent,
    NavAgentComponent,
    InhabitantLookComponent,
  ]);
  const share = 1 - Math.exp(-deltaTime / LOOK_SMOOTHING_SECONDS);
  for (const [, [transform, agent, look]] of agents.iter()) {
    look.yaw += (pathLookYaw(transform, agent) - look.yaw) * share;
    const split = splitLookYaw(look.yaw);
    applyLocalYaw(world, look.neckEntity, split.neck);
    applyLocalYaw(world, look.headEntity, split.head);
  }
}

function pathLookYaw(transform: TransformComponent, agent: NavAgentComponent): number {
  if (agent.destination === null || agent.pathIndex >= agent.path.length) return 0;
  const target = lookAheadPoint(
    [transform.position[0], transform.position[1], transform.position[2]],
    agent.path,
    agent.pathIndex,
    LOOK_AHEAD_DISTANCE
  );
  if (!target) return 0;
  const lookYaw = yawToward(target[0] - transform.position[0], target[2] - transform.position[2]);
  const reach = NECK_YAW_MAX + HEAD_YAW_MAX;
  return clamp(wrapAngle(lookYaw - yawFromRotation(transform.rotation)), -reach, reach);
}

function applyLocalYaw(world: World, entity: number, yaw: number): void {
  if (Math.abs(yaw) < 1e-4) return;
  const transform = world.getComponent(entity, TransformComponent);
  if (!transform) return;
  const delta = quat.create();
  quat.fromEuler(delta, 0, (yaw * 180) / Math.PI, 0);
  quat.multiply(transform.rotation, transform.rotation, delta);
  transform.updateLocalTransform();
}

function yawFromRotation(rotation: ArrayLike<number>): number {
  const sine = 2 * (rotation[3]! * rotation[1]! + rotation[0]! * rotation[2]!);
  const cosine = 1 - 2 * (rotation[1]! * rotation[1]! + rotation[2]! * rotation[2]!);
  return Math.atan2(sine, cosine);
}
