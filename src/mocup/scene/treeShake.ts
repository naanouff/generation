import { mat4, vec3 } from 'gl-matrix';
import { MEADOW_SCATTER_STRIDE, packMeadowScatterInstances, type PackedInstancePose } from '../blockout/meadowScatter';
import type { Falling } from './departingNodes';
import type { ResourceNodeSceneHandle } from './resourceNodeScene';

const SHAKE_SECONDS = 0.6;
/** À la cime d’un arbre adulte, environ huit centimètres. */
const LEAN = 0.026;
const SWINGS_PER_SECOND = 5.5;

type Place = { x: number; z: number };
type Shake = { at: Place; away: Place; strength: number; age: number };

export type TreeShakes = {
  strike: (at: Place, away: Place, strength: number) => void;
  step: (device: GPUDevice, nodes: ResourceNodeSceneHandle, seconds: number) => void;
};

/** L’inclinaison d’un arbre, tant de secondes après le coup : vive, puis éteinte. */
export function leanAt(age: number, strength: number): number {
  if (age <= 0 || age >= SHAKE_SECONDS) return 0;
  return LEAN * strength * Math.sin(age * SWINGS_PER_SECOND * 2 * Math.PI) * (1 - age / SHAKE_SECONDS) ** 2;
}

/** L’arbre frappé ou abattu, penché autour de son pied, et enfoncé de `drop` mètres. */
export function leaningInstance(pose: PackedInstancePose, away: Place, lean: number, drop = 0): Float32Array {
  const packed = packMeadowScatterInstances([pose]);
  if (lean === 0 && drop === 0) return packed;
  const foot = vec3.fromValues(pose.x, pose.y, pose.z);
  const tilt = mat4.fromTranslation(mat4.create(), [pose.x, pose.y - drop, pose.z]);
  mat4.rotate(tilt, tilt, lean, vec3.fromValues(away.z, 0, -away.x));
  mat4.translate(tilt, tilt, vec3.negate(vec3.create(), foot));
  const model = mat4.multiply(mat4.create(), tilt, packed.subarray(0, 16) as unknown as mat4);
  packed.set(model, 0);
  packed.set(mat4.transpose(mat4.create(), mat4.invert(mat4.create(), model)!), 16);
  return packed;
}

/** Un arbre à demi dépouillé est dessiné deux fois : ses deux modèles penchent ensemble. Sa souche, elle, ne bouge pas. */
export function writeLeaning(device: GPUDevice, nodes: ResourceNodeSceneHandle, { at, away, lean, drop }: Falling): void {
  for (const { buffer, poses, spec } of nodes.batches.values()) {
    if (!spec.foliage) continue;
    const index = poses.findIndex(({ x, z }) => x === at.x && z === at.z);
    if (index < 0) continue;
    const packed = leaningInstance(poses[index]!, away, lean, drop);
    device.queue.writeBuffer(buffer, index * MEADOW_SCATTER_STRIDE * 4, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
  }
}

export function createTreeShakes(): TreeShakes {
  const shakes = new Map<string, Shake>();
  return {
    strike(at, away, strength) {
      shakes.set(`${at.x},${at.z}`, { at, away, strength, age: 0 });
    },
    step(device, nodes, seconds) {
      for (const [key, shake] of shakes) {
        shake.age += seconds;
        const lean = leanAt(shake.age, shake.strength);
        if (shake.age >= SHAKE_SECONDS) shakes.delete(key);
        writeLeaning(device, nodes, { at: shake.at, away: shake.away, lean, drop: 0 });
      }
    },
  };
}
