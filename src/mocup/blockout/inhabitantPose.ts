import type { GltfAnimationPlayerComponent, TransformComponent } from '@naanouff/w3dts-core';
import type { AnimationMixer } from '@naanouff/w3dts-animation';
import {
  createLocomotionMachine,
  type LocomotionOutput,
} from './inhabitantLocomotion';
import { strideRate } from './locomotionPlayback';
import { wrapAngle } from './navPath';
import { PoseMixer } from './poseMixer';
import { NAV_ARRIVAL_RADIUS } from '../navPace';
import type { InhabitantDrive } from '../navRuntime';

const SPEED_SMOOTHING_SECONDS = 0.1;
const TURN_SMOOTHING_SECONDS = 0.06;
/** Plus vite, c’est un corps qu’on a replacé, pas quelqu’un qui court. */
const TELEPORT_SPEED = 6;

type Animator = {
  machine: ReturnType<typeof createLocomotionMachine>;
  mixer: PoseMixer;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  turnRate: number;
};

const animators = new WeakMap<GltfAnimationPlayerComponent, Animator>();

/** Anime le corps d’après ce qu’il fait vraiment au sol : vitesse et rotation mesurées d’une image à l’autre. */
export function applyInhabitantLocomotion(input: {
  entity: number;
  transform: TransformComponent;
  player: GltfAnimationPlayerComponent;
  drive: InhabitantDrive | undefined;
  /** Secondes de jeu : déjà multipliées par la vitesse de partie. */
  deltaTime: number;
  pace: number;
  bodyScale: number;
}): LocomotionOutput {
  const { transform, drive, deltaTime } = input;
  const animator = animatorFor(input);
  const [x, , z] = transform.position as unknown as [number, number, number];
  const yaw = yawFromRotation(transform.rotation);
  if (deltaTime > 0) {
    const speed = Math.hypot(x - animator.x, z - animator.z) / deltaTime;
    const measured = speed > TELEPORT_SPEED ? 0 : speed;
    animator.speed += (measured - animator.speed) * smoothing(deltaTime, SPEED_SMOOTHING_SECONDS);
    animator.turnRate +=
      (wrapAngle(yaw - animator.yaw) / deltaTime - animator.turnRate) *
      smoothing(deltaTime, TURN_SMOOTHING_SECONDS);
  }
  animator.x = x;
  animator.z = z;
  animator.yaw = yaw;

  const dest = drive?.destination;
  const pose = animator.machine.step(
    {
      speed: animator.speed / input.bodyScale,
      turnRate: animator.turnRate,
      arrived: Boolean(dest && Math.hypot(x - dest[0], z - dest[2]) <= NAV_ARRIVAL_RADIUS * 4),
      workClip: drive?.workClip ?? null,
      health: drive?.health ?? 100,
      clipEnded: animator.mixer.takeClipEnded(),
    },
    deltaTime
  );
  animator.mixer.setPose({
    ...pose,
    strideRate: strideRate({
      groundSpeed: animator.speed,
      layers: pose.layers,
      bodyScale: input.bodyScale,
      pace: input.pace,
    }),
  });
  return pose;
}

function animatorFor(input: {
  entity: number;
  transform: TransformComponent;
  player: GltfAnimationPlayerComponent;
  drive: InhabitantDrive | undefined;
}): Animator {
  const known = animators.get(input.player);
  if (known) return known;
  const mixer = new PoseMixer(input.player.clips);
  input.player.mixer = mixer as unknown as AnimationMixer;
  const animator: Animator = {
    machine: createLocomotionMachine({
      seed: input.entity + 1,
      body: input.drive?.body ?? 'corps-h-adulte',
    }),
    mixer,
    x: input.transform.position[0]!,
    z: input.transform.position[2]!,
    yaw: yawFromRotation(input.transform.rotation),
    speed: 0,
    turnRate: 0,
  };
  animators.set(input.player, animator);
  return animator;
}

function smoothing(deltaTime: number, seconds: number): number {
  return 1 - Math.exp(-deltaTime / seconds);
}

function yawFromRotation(rotation: ArrayLike<number>): number {
  const sine = 2 * (rotation[3]! * rotation[1]! + rotation[0]! * rotation[2]!);
  const cosine = 1 - 2 * (rotation[1]! * rotation[1]! + rotation[2]! * rotation[2]!);
  return Math.atan2(sine, cosine);
}
