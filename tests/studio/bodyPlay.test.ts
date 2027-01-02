import { SceneNode, TransformComponent, World } from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { BASKET, carryBasket, COLD_LOOP, coldPlay, lendHand, loadOnBack, loseBalance, palmOf, sitInTheCold, slipAt } from '../../src/cinematic/stage/bodyPlay';
import { InhabitantIkComponent, refreshLimb } from '../../src/mocup/blockout/inhabitantIk';
import type { ToolName } from '../../src/mocup/blockout/toolModels';

type Point = [number, number, number];

/** Un dos, deux épaules et deux bras de 60 cm le long du corps. */
function person(yaw = 0, world = new World(), place: Point = [2, 0, -3]) {
  const bone = (parent: SceneNode | null, position: Point, turn: Point = [0, 0, 0]) => {
    const node = new SceneNode('bone', world);
    parent?.add(node);
    const transform = world.getComponent(node.entityId, TransformComponent)!;
    vec3.copy(transform.position, position);
    quat.fromEuler(transform.rotation, ...turn);
    transform.updateLocalTransform();
    return node;
  };
  const root = bone(null, place, [0, (yaw * 180) / Math.PI, 0]);
  const chest = bone(bone(root, [0, 1.1, 0]), [0, 0.15, 0]);
  const arm = (side: number) => {
    const upper = bone(bone(chest, [side * 0.05, 0.15, 0]), [side * 0.13, 0, 0], [170, 0, side * -8]);
    const fore = bone(upper, [0, 0.3, 0], [15, 0, 0]);
    return [upper, fore, bone(fore, [0, 0.3, 0])].map((node) => node.entityId) as Point;
  };
  const [left, right] = [arm(1), arm(-1)];
  world.addComponent(root.entityId, new InhabitantIkComponent(...left, ...right, {} as Record<ToolName, number>, null));
  refreshLimb(world, root.entityId);
  const inBody = (point: vec3 | Point): Point => {
    const back = mat4.invert(mat4.create(), world.getComponent(root.entityId, TransformComponent)!.worldTransform)!;
    return [...vec3.transformMat4(vec3.create(), point, back)] as Point;
  };
  const at = (entity: number): Point => inBody(mat4.getTranslation(vec3.create(), world.getComponent(entity, TransformComponent)!.worldTransform));
  const inWorld = (entity: number): Point => [...mat4.getTranslation(vec3.create(), world.getComponent(entity, TransformComponent)!.worldTransform)] as Point;
  return { world, body: root.entityId, left, right, at, inBody, inWorld };
}

/** Où sont les deux poignets, assis dans le froid à cet instant. */
function wrists(time: number, weight = 1): [Point, Point] {
  const { world, body, left, right, at } = person();
  sitInTheCold(world, body, time, weight);
  return [at(left[2]), at(right[2])];
}

describe('what a body does on top of its gesture', () => {
  beforeAll(() => {
    vi.stubGlobal('GPUBufferUsage', { UNIFORM: 1, COPY_DST: 2 });
  });

  it('holds the ember basket with both hands, whatever the way the body faces', () => {
    for (const yaw of [0, 1.3, -2.4]) {
      const { world, body, left, right, at, inBody } = person(yaw);
      const [x, y, z] = inBody(carryBasket(world, body)!);
      expect(x).toBeCloseTo(0, 4);
      expect(z).toBeGreaterThan(0.2);
      const [one, other] = [at(left[2]), at(right[2])];
      expect(one[0]).toBeCloseTo(-other[0], 3);
      for (const wrist of [one, other]) {
        expect(Math.abs(wrist[0])).toBeLessThan(BASKET.width / 2 + 0.02);
        expect(Math.abs(wrist[1] - y)).toBeLessThan(0.1);
        expect(Math.abs(wrist[2] - z)).toBeLessThan(0.1);
      }
    }
  });

  it('turns both palms toward the basket', () => {
    const { world, body, left, right } = person();
    carryBasket(world, body);
    for (const [side, hand] of [[1, left[2]], [-1, right[2]]] as const) {
      const turn = mat4.getRotation(quat.create(), world.getComponent(hand, TransformComponent)!.worldTransform);
      // Le pouce est à droite de la paume gauche, doigts en l’air : dans l’os, il est du côté de −x à gauche, de +x à droite.
      const thumb = vec3.transformQuat(vec3.create(), [-0.7 * side, 0, 0.7], turn);
      expect(vec3.transformQuat(vec3.create(), palmOf(side), turn)[0] * side).toBeLessThan(-0.7);
      expect(thumb[1]).toBeGreaterThan(0.7);
    }
  });

  it('carries a load behind the shoulders, whatever the way the body faces', () => {
    for (const yaw of [0, 2.1]) {
      const { world, body, inBody } = person(yaw);
      const [x, y, z] = inBody(loadOnBack(world, body)!.at);
      expect(x).toBeCloseTo(0, 4);
      expect(y).toBeGreaterThan(1.1);
      expect(z).toBeLessThan(-0.15);
    }
  });

  it('rubs the hands together in front of the chest, then lets them go back', () => {
    const [left, right] = wrists(2);
    expect(vec3.distance(left, right)).toBeLessThan(0.18);
    expect(left[2]).toBeGreaterThan(0.2);
    const played = person();
    expect(vec3.distance(wrists(7)[0], played.at(played.left[2]))).toBeLessThan(0.05);
  });

  it('moves enough to be seen, without a jump, even where the loop starts again', () => {
    let [previous] = wrists(0);
    let farthest = 0;
    const [start] = wrists(0);
    for (let time = 1 / 60; time <= COLD_LOOP + 0.1; time += 1 / 60) {
      const [wrist] = wrists(time);
      expect(vec3.distance(wrist, previous), `${time}`).toBeLessThan(0.05);
      farthest = Math.max(farthest, vec3.distance(wrist, start));
      previous = wrist;
    }
    expect(farthest).toBeGreaterThan(0.2);
  });

  it('keeps the head still while the shoulders shiver, and rubs only with joined hands', () => {
    for (let time = 0; time < COLD_LOOP; time += 1 / 60) {
      const [before, now, after] = [time, time + 1 / 60, time + 2 / 60].map(coldPlay) as [ReturnType<typeof coldPlay>, ReturnType<typeof coldPlay>, ReturnType<typeof coldPlay>];
      // Un tremblement, c’est une vitesse qui change d’un coup.
      for (const move of ['lean', 'sway'] as const) expect(Math.abs(after[move] - 2 * now[move] + before[move]), `${move} ${time}`).toBeLessThan(0.001);
      if (Math.abs(now.slide) > 1e-6) expect(now.joined, `${time}`).toBe(1);
    }
  });

  it('slips fast, recovers, and keeps the basket in both hands', () => {
    expect([slipAt(0), slipAt(3)].map(Math.abs)).toEqual([0, 0]);
    expect(slipAt(0.22)).toBeCloseTo(1, 5);
    const { world, body, left, right, inWorld } = person();
    loseBalance(world, body, 0.22, 1);
    const basket = carryBasket(world, body)!;
    for (const hand of [left[2], right[2]]) expect(vec3.distance(inWorld(hand), basket)).toBeLessThan(0.2);
  });

  it('holds out a hand to someone far, and supports the forearm of someone near', () => {
    const gap = (away: number): number => {
      const helper = person(0);
      const other = person(Math.PI, helper.world, [1.85, 0, -3 + away]);
      carryBasket(helper.world, other.body);
      lendHand(helper.world, helper.body, other.body, 1, 5, 1);
      const hand = helper.inWorld(helper.left[2]);
      return Math.min(...[other.left, other.right].map(([, elbow, wrist]) => vec3.distance(hand, vec3.lerp(vec3.create(), other.inWorld(elbow), other.inWorld(wrist), 0.35))));
    };
    expect(gap(0.65)).toBeLessThan(0.13);
    expect(gap(2)).toBeGreaterThan(0.5);
  });

  it('gives the same pose for the same instant, and none at zero weight', () => {
    expect(wrists(2.3)).toEqual(wrists(2.3));
    expect(coldPlay(2.5 + COLD_LOOP).slide).toBeCloseTo(coldPlay(2.5).slide, 6);
    const still = person();
    expect(wrists(2.3, 0)).toEqual([still.at(still.left[2]), still.at(still.right[2])]);
  });
});
