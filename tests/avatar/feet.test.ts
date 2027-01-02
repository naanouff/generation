import { SceneNode, TransformComponent, World } from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { standAt, type FootHold } from '../../src/avatar/feet';
import { FeetComponent, holdFeet } from '../../src/avatar/stage/feet';
import { refreshLimb } from '../../src/mocup/blockout/inhabitantIk';
import { LegBonesComponent, type LegBones } from '../../src/mocup/blockout/legBones';

type Point = [number, number, number];
const flat = (): number => 0;

/** Un bassin à 86 cm et deux jambes un peu pliées, le pied à plat. Comme dans le jeu, l’os va selon son axe y. */
function person({ yaw = 0, ground = flat }: { yaw?: number; ground?: (x: number, z: number) => number } = {}) {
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
  const hips = bone(root, [0, 0.86, 0]);
  const leg = (side: number): LegBones => {
    const thigh = bone(hips, [side * 0.1, 0, 0], [170, 0, 0]);
    const shin = bone(thigh, [0, 0.39, 0], [20, 0, 0]);
    const foot = bone(shin, [0, 0.39, 0], [-100, 0, 0]);
    return [thigh, shin, foot, bone(foot, [0, 0.13, 0])].map((node) => node.entityId) as unknown as LegBones;
  };
  const [left, right] = [leg(1), leg(-1)];
  world.addComponent(root.entityId, new LegBonesComponent(hips.entityId, left, right));
  const feet = new FeetComponent(ground);
  world.addComponent(root.entityId, feet);
  refreshLimb(world, root.entityId);
  const matrix = (entity: number) => world.getComponent(entity, TransformComponent)!.worldTransform;
  const at = (entity: number): Point => [...mat4.getTranslation(vec3.create(), matrix(entity))] as Point;
  const around = (point: Point): Point => [...vec3.transformMat4(vec3.create(), point, matrix(root.entityId))] as Point;
  const inBody = (entity: number): Point => [...vec3.transformMat4(vec3.create(), at(entity), mat4.invert(mat4.create(), matrix(root.entityId))!)] as Point;
  const toes = (leg_: LegBones): Point => {
    const [foot, toe] = [inBody(leg_[2]), inBody(leg_[3])];
    return [toe[0] - foot[0], toe[1] - foot[1], toe[2] - foot[2]];
  };
  return { world, feet, hips: hips.entityId, left, right, at, around, inBody, toes };
}

const held = (at: Point, more: Partial<FootHold> = {}): FootHold => ({ ...standAt(at), ...more });

describe('feet held by a target', () => {
  beforeAll(() => {
    vi.stubGlobal('GPUBufferUsage', { UNIFORM: 1, COPY_DST: 2 });
  });

  it('brings the ankle onto its target, whatever the way the body faces', () => {
    for (const yaw of [0, 1.3, -2.4]) {
      for (const place of [[0.12, 0.3, 0.3], [0.3, 0.2, 0], [0.1, 0.35, -0.3]] as Point[]) {
        const { world, feet, left, at, around } = person({ yaw });
        feet.holds = { left: held(around(place)), right: null };
        holdFeet(world);
        expect(vec3.distance(at(left[2]), around(place)), `${yaw} ${place}`).toBeLessThan(0.002);
      }
    }
  });

  it('leaves the gesture alone without a target, at zero weight, or with a target on the ankle itself', () => {
    for (const weight of [null, 0, 1]) {
      const { world, feet, hips, left, right, at } = person();
      const bones = [hips, ...left, ...right];
      const before = bones.map(at);
      feet.holds = { left: weight === null ? null : held(at(left[2]), { weight }), right: null };
      holdFeet(world);
      bones.map(at).forEach((point, index) => expect(vec3.distance(point, before[index]!)).toBeLessThan(1e-3));
    }
  });

  it('goes from the gesture to the target without a jump', () => {
    let previous: Point[] | null = null;
    for (let weight = 0; weight <= 1.001; weight += 0.05) {
      const { world, feet, hips, left, at, around } = person();
      feet.holds = { left: held(around([0.45, 0.1, 0.5]), { weight }), right: null };
      holdFeet(world);
      const places = [hips, ...left].map(at);
      places.forEach((point, index) => previous && expect(vec3.distance(point, previous[index]!)).toBeLessThan(0.09));
      previous = places;
    }
  });

  it('bends the knee forward, and upward when the foot goes up in front', () => {
    const { world, feet, left, around, inBody } = person({ yaw: 0.7 });
    feet.holds = { left: held(around([0.1, 0.45, 0.35])), right: null };
    holdFeet(world);
    const [hip, knee, ankle] = left.map(inBody) as [Point, Point, Point];
    expect(knee[2]).toBeGreaterThan(0.2);
    expect(knee[1]).toBeGreaterThan((hip[1] + ankle[1]) / 2);
  });

  it('moves the knee out or in on demand, the same on both sides', () => {
    const knees = [-1, 0, 1].map((knee) => {
      const { world, feet, left, right, around, inBody } = person({ yaw: 0.7 });
      feet.holds = { left: held(around([0.1, 0.3, 0.2]), { knee }), right: held(around([-0.1, 0.3, 0.2]), { knee }) };
      holdFeet(world);
      const [mine, other] = [inBody(left[1]), inBody(right[1])];
      expect(mine[0]).toBeCloseTo(-other[0], 4);
      expect(mine[1]).toBeCloseTo(other[1], 4);
      return mine[0];
    });
    expect(knees[2]).toBeGreaterThan(knees[1]! + 0.08);
    expect(knees[0]).toBeLessThan(knees[1]! - 0.08);
  });

  it('lowers the hips when a foot steps far, and keeps the other foot where it stands', () => {
    const { world, feet, hips, left, right, at, around, toes } = person();
    const [standing, height, way] = [at(right[2]), at(hips)[1], toes(right)];
    feet.holds = { left: held(around([0.15, 0.1, 0.55])), right: null };
    holdFeet(world);
    expect(vec3.distance(at(left[2]), around([0.15, 0.1, 0.55]))).toBeLessThan(0.002);
    expect(at(hips)[1]).toBeLessThan(height - 0.05);
    expect(vec3.distance(at(right[2]), standing)).toBeLessThan(0.002);
    expect(vec3.distance(toes(right), way)).toBeLessThan(0.002);
  });

  it('never drops the hips to the ground for a target out of reach', () => {
    const { world, feet, hips, around, at } = person();
    feet.holds = { left: held(around([0.1, 0.1, 6])), right: null };
    holdFeet(world);
    expect(at(hips)[1]).toBeGreaterThan(0.45);
  });

  it('lays the foot on the slope, never under the ground', () => {
    const { world, feet, left, around, inBody, toes } = person({ ground: (_, z) => 0.3 * (z + 3) });
    feet.holds = { left: held(around([0.1, -0.5, 0.3])), right: null };
    holdFeet(world);
    const ankle = inBody(left[2]);
    expect(ankle[1]).toBeGreaterThan(0.09 + 0.05);
    expect(ankle[1]).toBeLessThan(0.09 + 0.14);
    const flatWay = person().toes(left);
    const slope = Math.atan2(toes(left)[1], toes(left)[2]) - Math.atan2(flatWay[1], flatWay[2]);
    expect(slope).toBeCloseTo(Math.atan(0.3), 2);
  });

  it('turns and points the foot in the air without moving the ankle, and rises on tiptoe on the ground', () => {
    const posed = (place: Point, more: Partial<FootHold>) => {
      const { world, feet, left, around, inBody, toes } = person();
      feet.holds = { left: held(around(place), more), right: null };
      holdFeet(world);
      return { ankle: inBody(left[2]), toes: toes(left) };
    };
    const air: Point = [0.1, 0.35, 0.2];
    const still = posed(air, {});
    expect(posed(air, { turn: 1 }).toes[0]).toBeGreaterThan(still.toes[0] + 0.05);
    expect(posed(air, { point: 1 }).toes[1]).toBeGreaterThan(still.toes[1] + 0.05);
    expect(posed(air, { point: -1 }).toes[1]).toBeLessThan(still.toes[1] - 0.05);
    for (const more of [{ turn: 1 }, { point: 1 }, { point: -1 }]) expect(vec3.distance(posed(air, more).ankle, still.ankle)).toBeLessThan(0.002);
    const floor: Point = [0.1, 0.09, 0.1];
    expect(posed(floor, { point: -1 }).ankle[1]).toBeGreaterThan(posed(floor, {}).ankle[1] + 0.05);
  });
});
