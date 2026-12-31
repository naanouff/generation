import { SceneNode, TransformComponent, World } from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { EYE_YAW_MAX } from '../../src/avatar/face';
import { aimGazes, GazeComponent, splitGaze } from '../../src/avatar/stage/gaze';
import { AvatarFaceComponent } from '../../src/mocup/blockout/avatarFace';
import { refreshLimb } from '../../src/mocup/blockout/inhabitantIk';
import { InhabitantLookComponent } from '../../src/mocup/blockout/inhabitantLook';

/** Un corps réduit au cou, à la tête et aux yeux, dont les os sont tournés comme ceux du jeu. */
function person(world: World, x: number, z: number, yaw: number) {
  const bone = (parent: SceneNode | null, position: [number, number, number], rotation = quat.create()) => {
    const node = new SceneNode('bone', world);
    parent?.add(node);
    const transform = world.getComponent(node.entityId, TransformComponent)!;
    vec3.copy(transform.position, position);
    quat.copy(transform.rotation, rotation);
    transform.updateLocalTransform();
    return node;
  };
  const tilt = quat.fromEuler(quat.create(), 20, 0, 0);
  const nod = quat.fromEuler(quat.create(), -5, 4, 3);
  const root = bone(null, [x, 0, z], quat.fromEuler(quat.create(), 0, (yaw * 180) / Math.PI, 0));
  const neck = bone(root, [0, 1.4, 0], tilt);
  const head = bone(neck, [0, 0.1, 0], nod);
  const rest = quat.invert(quat.create(), quat.multiply(quat.create(), tilt, nod))!;
  const eyes = [0.04, -0.04].map((side) => ({ entity: bone(head, [side, 0.1, 0.08], rest).entityId, rest }));
  world.addComponent(root.entityId, new AvatarFaceComponent(root.entityId, eyes));
  world.addComponent(root.entityId, new InhabitantLookComponent(neck.entityId, head.entityId));
  const gaze = new GazeComponent();
  world.addComponent(root.entityId, gaze);
  return { root: root.entityId, eyes, gaze };
}

/** L’angle entre là où va l’œil et sa cible, en radians. */
function miss(world: World, { root, eyes }: ReturnType<typeof person>, target: vec3): number {
  refreshLimb(world, root);
  const eye = world.getComponent(eyes[0]!.entity, TransformComponent)!.worldTransform;
  const forward = vec3.transformQuat(vec3.create(), [0, 0, 1], mat4.getRotation(quat.create(), eye));
  return vec3.angle(forward, vec3.subtract(vec3.create(), target, mat4.getTranslation(vec3.create(), eye)));
}

/** De combien la tête tourne d’une image à l’autre, au plus, quand on marche vers un point du sol puis au-delà. */
function sharpest(target: vec3): number {
  let [most, before] = [0, null as quat | null];
  for (let z = 0; z < 3; z += 1.6 / 60) {
    const world = new World();
    const one = person(world, 0, z, 0);
    one.gaze.aims = [{ at: [target[0], target[1], target[2]], weight: 1 }];
    aimGazes(world);
    const head = world.getComponent(one.root, InhabitantLookComponent)!.headEntity;
    const now = mat4.getRotation(quat.create(), world.getComponent(head, TransformComponent)!.worldTransform);
    if (before) most = Math.max(most, 2 * Math.acos(Math.min(1, Math.abs(quat.dot(before, now)))));
    before = now;
  }
  return most;
}

describe('the gaze of an actor', () => {
  it('lets go of a point one walks over, without a jerk of the head', () => {
    for (const x of [0, 0.03, 0.15]) expect(sharpest([x, 0.4, 1.5]), `${x}`).toBeLessThan(0.09);
  });

  beforeAll(() => {
    vi.stubGlobal('GPUBufferUsage', { UNIFORM: 1, COPY_DST: 2 });
  });

  it('brings the eyes onto a point, whatever the way the body faces', () => {
    for (const yaw of [0, 1.2, -2.5]) {
      const world = new World();
      const awa = person(world, 3, -2, yaw);
      const target: [number, number, number] = [3 + 3 * Math.sin(yaw + 0.8), 0.9, -2 + 3 * Math.cos(yaw + 0.8)];
      awa.gaze.aims = [{ at: target, weight: 1 }];
      expect(miss(world, awa, target)).toBeGreaterThan(0.6);
      aimGazes(world);
      expect(miss(world, awa, target)).toBeLessThan(0.06);
    }
  });

  it('makes two people look at each other', () => {
    const world = new World();
    const awa = person(world, 0, 0, 0.5);
    const tor = person(world, 0, 2, Math.PI - 0.6);
    awa.gaze.aims = [{ at: { face: tor.root }, weight: 1 }];
    tor.gaze.aims = [{ at: { face: awa.root }, weight: 1 }];
    aimGazes(world);
    expect(miss(world, awa, [0, 1.6, 2])).toBeLessThan(0.12);
    expect(miss(world, tor, [0, 1.6, 0])).toBeLessThan(0.12);
  });

  it('leaves the head to its gesture without a target', () => {
    const world = new World();
    const awa = person(world, 0, 0, 0);
    awa.gaze.aims = [{ at: null, weight: 1 }];
    aimGazes(world);
    expect(miss(world, awa, [0.04, 1.6, 50])).toBeLessThan(0.05);
  });

  it('shares the way between head and eyes, and never twists a neck', () => {
    const small = splitGaze({ yaw: 0.4, pitch: 0.1 }, true);
    expect(small.head.yaw + small.eyes.yaw).toBeCloseTo(0.4);
    expect(small.eyes.yaw).toBeGreaterThan(0.1);
    expect(splitGaze({ yaw: 0.4, pitch: 0 }, false).head.yaw).toBeCloseTo(0.36);
    const behind = splitGaze({ yaw: 3, pitch: 1.5 }, true);
    expect(behind.head.yaw).toBeLessThanOrEqual(1.05);
    expect(behind.eyes.yaw).toBeLessThanOrEqual(EYE_YAW_MAX);
  });
});
