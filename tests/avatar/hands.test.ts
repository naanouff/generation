import { SceneNode, TransformComponent, World } from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { holdAt, type HandHold } from '../../src/avatar/hands';
import { HandsComponent, holdHands } from '../../src/avatar/stage/hands';
import { InhabitantIkComponent, refreshLimb } from '../../src/mocup/blockout/inhabitantIk';
import type { ToolName } from '../../src/mocup/blockout/toolModels';

type Point = [number, number, number];

/** Un tronc et deux bras de 60 cm, un peu pliés, le long du corps. Comme dans le jeu, l’os va selon son axe y. */
function person(yaw = 0) {
  const world = new World();
  const bone = (parent: SceneNode | null, position: Point, turn: Point = [0, 0, 0]) => {
    const node = new SceneNode('bone', world);
    parent?.add(node);
    const transform = world.getComponent(node.entityId, TransformComponent)!;
    vec3.copy(transform.position, position);
    quat.fromEuler(transform.rotation, ...turn);
    transform.updateLocalTransform();
    return node;
  };
  const root = bone(null, [2, 0, -3], [0, (yaw * 180) / Math.PI, 0]);
  const arm = (side: number) => {
    const upper = bone(root, [side * 0.2, 1.4, 0], [170, 0, side * -8]);
    const fore = bone(upper, [0, 0.3, 0], [15, 0, 0]);
    return [upper, fore, bone(fore, [0, 0.3, 0])].map((node) => node.entityId) as Point;
  };
  const [left, right] = [arm(1), arm(-1)];
  world.addComponent(root.entityId, new InhabitantIkComponent(...left, ...right, {} as Record<ToolName, number>, null));
  const hands = new HandsComponent();
  world.addComponent(root.entityId, hands);
  refreshLimb(world, root.entityId);
  const at = (entity: number): Point => [...mat4.getTranslation(vec3.create(), world.getComponent(entity, TransformComponent)!.worldTransform)] as Point;
  /** Un point donné depuis le corps, dans le monde. */
  const around = (point: Point): Point => [...vec3.transformMat4(vec3.create(), point, world.getComponent(root.entityId, TransformComponent)!.worldTransform)] as Point;
  const inBody = (entity: number): Point => {
    const back = mat4.invert(mat4.create(), world.getComponent(root.entityId, TransformComponent)!.worldTransform)!;
    return [...vec3.transformMat4(vec3.create(), at(entity), back)] as Point;
  };
  return { world, hands, left, right, at, around, inBody };
}

const held = (at: Point, more: Partial<HandHold> = {}): HandHold => ({ ...holdAt(at), ...more });

describe('hands held by a target', () => {
  beforeAll(() => {
    vi.stubGlobal('GPUBufferUsage', { UNIFORM: 1, COPY_DST: 2 });
  });

  it('brings the wrist onto its target, whatever the way the body faces', () => {
    for (const yaw of [0, 1.3, -2.4]) {
      for (const place of [[0.1, 1.2, 0.35], [0.35, 1.75, 0.2], [-0.15, 1.35, 0.3]] as Point[]) {
        const { world, hands, left, at, around } = person(yaw);
        hands.holds = { left: held(around(place)), right: null };
        holdHands(world);
        expect(vec3.distance(at(left[2]), around(place)), `${yaw} ${place}`).toBeLessThan(0.002);
      }
    }
  });

  it('leaves the gesture alone without a target or at zero weight', () => {
    const { world, hands, left, right, at, around } = person();
    const before = [...left, ...right].map(at);
    hands.holds = { left: held(around([0.1, 1.2, 0.35]), { weight: 0, twist: 1, bend: 1 }), right: null };
    holdHands(world);
    [...left, ...right].map(at).forEach((point, index) => expect(vec3.distance(point, before[index]!)).toBeLessThan(1e-5));
  });

  it('goes from the gesture to the target without a jump', () => {
    let previous: Point | null = null;
    for (let weight = 0; weight <= 1.001; weight += 0.05) {
      const { world, hands, left, at, around } = person();
      hands.holds = { left: held(around([0.1, 1.5, 0.35]), { weight }), right: null };
      holdHands(world);
      const wrist = at(left[2]);
      if (previous) expect(vec3.distance(wrist, previous)).toBeLessThan(0.09);
      previous = wrist;
    }
  });

  it('stretches toward a target too far, and never folds the arm flat on a target too near', () => {
    const { world, hands, left, right, at, around, inBody } = person();
    hands.holds = { left: held(around([0.2, 1.4, 5])), right: held(around([-0.2, 1.4, 0.01])) };
    holdHands(world);
    const [shoulder, , wrist] = left.map(inBody) as [Point, Point, Point];
    expect(wrist[2]).toBeGreaterThan(0.58);
    expect(vec3.distance(shoulder, wrist)).toBeLessThan(0.6);
    expect(vec3.distance(at(right[0]), at(right[2]))).toBeGreaterThan(0.12);
  });

  it('bends the elbow down, and moves it out or in on demand, the same on both sides', () => {
    const elbows = [-1, 0, 1].map((elbow) => {
      const { world, hands, left, right, around, inBody } = person(0.7);
      hands.holds = { left: held(around([0.2, 1.3, 0.35]), { elbow }), right: held(around([-0.2, 1.3, 0.35]), { elbow }) };
      holdHands(world);
      const [mine, other] = [inBody(left[1]), inBody(right[1])];
      expect(mine[0]).toBeCloseTo(-other[0], 4);
      expect(mine[1]).toBeCloseTo(other[1], 4);
      return mine;
    });
    expect(elbows[1]![1]).toBeLessThan(1.3);
    expect(elbows[2]![0]).toBeGreaterThan(elbows[1]![0] + 0.08);
    expect(elbows[0]![0]).toBeLessThan(elbows[1]![0] - 0.08);
  });

  it('turns the hand without moving the wrist, and shares the twist with the forearm', () => {
    const turned = (more: Partial<HandHold>) => {
      const { world, hands, left, at, around } = person();
      hands.holds = { left: held(around([0.15, 1.3, 0.35]), more), right: null };
      holdHands(world);
      const rotation = (entity: number) => mat4.getRotation(quat.create(), world.getComponent(entity, TransformComponent)!.worldTransform);
      return { wrist: at(left[2]), fore: rotation(left[1]), hand: rotation(left[2]) };
    };
    const still = turned({});
    for (const more of [{ bend: 1 }, { tilt: -1 }, { twist: 1 }]) {
      const { wrist, hand } = turned(more);
      expect(vec3.distance(wrist, still.wrist)).toBeLessThan(0.002);
      expect(quat.getAngle(hand, still.hand)).toBeGreaterThan(0.3);
    }
    const twisted = turned({ twist: 1 });
    expect(quat.getAngle(twisted.fore, still.fore)).toBeCloseTo(quat.getAngle(twisted.hand, still.hand) / 2, 2);
  });
});
