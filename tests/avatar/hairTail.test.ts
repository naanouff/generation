import { SceneNode, TransformComponent, World } from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { attachHairTail, HairTailComponent, swingHairTails } from '../../src/mocup/blockout/hairTail';
import { refreshLimb } from '../../src/mocup/blockout/inhabitantIk';
import { InhabitantOutfitComponent } from '../../src/mocup/blockout/inhabitantOutfit';
import type { SkinnedGlbMesh } from '../../src/mocup/blockout/skinnedGlb';

const FRAME = 1 / 60;
/** Du bassin à la pointe : une queue de 24 cm, derrière la nuque. */
const BONES: [string, [number, number, number]][] = [
  ['Spine02', [0, 1.3, 0]],
  ['neck', [0, 0.2, 0]],
  ['Head', [0, 0.1, 0]],
  ['Tail1', [0, 0.03, -0.12]],
  ['Tail2', [0, -0.08, -0.02]],
  ['Tail3', [0, -0.08, -0.02]],
  ['Tail4', [0, -0.08, -0.01]],
];

function person(names = BONES) {
  const world = new World();
  const root = new SceneNode('root', world);
  let above = root;
  const nodes = names.map(([name, position]) => {
    const node = new SceneNode(name, world);
    above.add(node);
    above = node;
    const transform = world.getComponent(node.entityId, TransformComponent)!;
    vec3.copy(transform.position, position);
    transform.updateLocalTransform();
    return node;
  });
  const parsed = names.map(([name]) => ({ name, rotation: quat.create() })) as unknown as SkinnedGlbMesh['nodes'];
  attachHairTail(world, root.entityId, parsed, nodes);
  const place = (entity: number) => mat4.getTranslation(vec3.create(), world.getComponent(entity, TransformComponent)!.worldTransform);
  const tip = () => place(nodes.at(-1)!.entityId);
  const run = (seconds: number, move: (time: number) => void = () => {}) => {
    for (let time = FRAME; time <= seconds + 1e-6; time += FRAME) {
      move(time);
      swingHairTails(world, FRAME, 0);
    }
  };
  const walk = (z: number) => {
    const transform = world.getComponent(root.entityId, TransformComponent)!;
    transform.position[2] = z;
    transform.updateLocalTransform();
  };
  const turnHead = (degrees: [number, number, number]) => {
    const head = world.getComponent(nodes[2]!.entityId, TransformComponent)!;
    quat.fromEuler(head.rotation, ...degrees);
    head.updateLocalTransform();
  };
  refreshLimb(world, root.entityId);
  return { world, root: root.entityId, nodes, tip, run, walk, turnHead, place };
}

describe('a ponytail', () => {
  it('stays as the hairdresser left it on a still head', () => {
    const awa = person();
    const rest = awa.tip();
    awa.run(3);
    expect(vec3.distance(awa.tip(), rest)).toBeLessThan(0.03);
  });

  it('trails behind someone who walks, then comes back', () => {
    const awa = person();
    const rest = awa.tip();
    awa.run(1.5, (time) => awa.walk(time * 1.5));
    const trailing = awa.tip()[2]! - 1.5 * 1.5;
    expect(trailing).toBeLessThan(rest[2]! - 0.03);
    awa.run(3);
    expect(Math.abs(awa.tip()[2]! - 2.25 - rest[2]!)).toBeLessThan(0.03);
  });

  it('follows a turning head late, and never stretches', () => {
    const awa = person();
    awa.run(0.5);
    awa.turnHead([0, 60, 0]);
    awa.run(FRAME);
    const early = awa.tip();
    awa.run(2);
    expect(vec3.distance(early, awa.tip())).toBeGreaterThan(0.03);
    const points = awa.nodes.slice(3).map(({ entityId }) => awa.place(entityId));
    points.slice(1).forEach((at, index) => expect(vec3.distance(at, points[index]!)).toBeCloseTo(vec3.length(BONES[index + 4]![1]), 4));
  });

  it('hangs down when the head tilts, and stays out of the back', () => {
    const awa = person();
    awa.turnHead([0, 0, 40]);
    awa.run(3);
    const rigid = vec3.transformQuat(vec3.create(), [0, -0.21, -0.17], quat.fromEuler(quat.create(), 0, 0, 40));
    expect(awa.tip()[0]!).toBeLessThan(rigid[0]!);
    awa.turnHead([-50, 0, 0]);
    awa.run(3);
    expect(awa.tip()[2]!).toBeLessThan(-0.1);
  });

  it('lies over the hood of a winter coat', () => {
    const [bare, dressed] = ['everyday', 'winter'].map((worn) => {
      const awa = person();
      const outfit = new InhabitantOutfitComponent(awa.root, {} as InhabitantOutfitComponent['looks']);
      outfit.worn = worn as 'everyday' | 'winter';
      awa.world.addComponent(awa.root, outfit);
      awa.run(3);
      return awa.tip();
    });
    expect(dressed![2]!).toBeLessThan(bare![2]! - 0.015);
  });

  it('does not sweep the scene when the actor changes place', () => {
    const awa = person();
    const rest = awa.tip();
    awa.run(0.5);
    awa.walk(20);
    awa.run(FRAME);
    expect(vec3.distance(awa.tip(), [rest[0]!, rest[1]!, rest[2]! + 20])).toBeLessThan(0.01);
  });

  it('moves the same at 30 and 120 frames a second', () => {
    const tips = [30, 120].map((rate) => {
      const awa = person();
      swingHairTails(awa.world, 1 / rate, 0);
      for (let frame = 1; frame <= rate / 5; frame += 1) {
        awa.turnHead([0, (40 * frame) / (rate / 5), 0]);
        swingHairTails(awa.world, 1 / rate, 0);
      }
      return awa.tip();
    });
    expect(vec3.distance(tips[0]!, tips[1]!)).toBeLessThan(0.01);
  });

  it('leaves alone a body without a tail', () => {
    const tor = person(BONES.slice(0, 3));
    expect(tor.world.getComponent(tor.root, HairTailComponent)).toBeUndefined();
  });
});
