import type { ActorPose } from './evaluate';
import { stridesOver } from '../mocup/blockout/locomotionPlayback';

/** Un pied qui vient de se poser. `age` : depuis combien de secondes. */
export type Strike = { x: number; z: number; age: number };

/** La part de la foulée où le talon gauche touche le sol ; le droit, une demi-foulée plus tard. */
const LEFT_LANDS = 0.27;
/** Où il se pose, depuis le corps, en mètres. */
const LANDS = { ahead: 0.36, aside: 0.11 };

/** Le dernier pas d’un acteur qui marche, lu dans sa pose : en pause ou en reculant, il reste juste. */
export function lastStrike(pose: Pick<ActorPose, 'x' | 'z' | 'yaw' | 'walking' | 'speed' | 'distance'>, clip: string): Strike | null {
  const strides = stridesOver(clip, pose.distance);
  const half = Math.floor((strides - LEFT_LANDS) * 2);
  if (!pose.walking || half < 0) return null;
  const since = pose.distance * (1 - (LEFT_LANDS + half / 2) / strides);
  const [ahead, aside] = [LANDS.ahead - since, half % 2 === 0 ? LANDS.aside : -LANDS.aside];
  return {
    x: pose.x + Math.sin(pose.yaw) * ahead + Math.cos(pose.yaw) * aside,
    z: pose.z + Math.cos(pose.yaw) * ahead - Math.sin(pose.yaw) * aside,
    age: since / pose.speed,
  };
}
