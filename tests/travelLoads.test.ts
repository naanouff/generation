import { readFileSync } from 'node:fs';
import { createTransformSystem, Scene, SceneNode, TransformComponent, World } from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { parseSkinnedGlb } from '../src/mocup/blockout/skinnedGlb';
import { bindPlace, carryTravelLoad, steadyStaffs, TravelLoadComponent } from '../src/mocup/blockout/travelLoads';

function skeletonOf(body: string) {
  const bytes = readFileSync(`public/models/${body}.glb`);
  return parseSkinnedGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
}

function traveller() {
  const world = new World();
  const scene = new Scene(world);
  const node = (name: string, parent?: SceneNode): SceneNode => {
    const made = new SceneNode(name, world);
    scene.add(made);
    parent?.add(made);
    return made;
  };
  const root = node('root');
  const hand = node('RightHand', root);
  const basket = node('basket', root);
  const staff = node('staff', hand);
  const load = new TravelLoadComponent(
    { entity: basket.entityId, scale: vec3.fromValues(1, 1, 1) },
    { entity: staff.entityId, hand: hand.entityId }
  );
  world.addComponent(root.entityId, load);
  const transformOf = (entry: SceneNode) => world.getComponent(entry.entityId, TransformComponent)!;
  return { world, root, hand, basket, staff, transformOf };
}

describe('travel loads', () => {
  it('lays a load back where it was modelled when the body is at rest', () => {
    for (const [body, bone] of [['corps-h-adulte', 'Spine'], ['corps-f-adulte', 'Spine01']] as const) {
      const skeleton = skeletonOf(body);
      const place = bindPlace(skeleton, bone);
      const joint = skeleton.jointIndices.findIndex((index) => skeleton.nodes[index]?.name === bone);
      const bind = skeleton.inverseBindMatrices.slice(joint * 16, joint * 16 + 16);
      const rebuilt = mat4.fromRotationTranslationScale(mat4.create(), place.rotation, place.position, place.scale);
      for (let cell = 0; cell < 16; cell += 1) expect(rebuilt[cell]).toBeCloseTo(bind[cell]!, 4);
    }
  });

  it('shows the load only while it is carried', () => {
    const { world, root, basket, staff, transformOf } = traveller();
    carryTravelLoad(world, root.entityId, true);
    expect([transformOf(basket).scale[0], transformOf(staff).scale[0]]).toEqual([1, 1]);
    carryTravelLoad(world, root.entityId, false);
    expect([transformOf(basket).scale[0], transformOf(staff).scale[0]]).toEqual([0, 0]);
  });

  it('keeps the staff upright, its foot on the ground, while the hand swings', () => {
    const { world, root, hand, staff, transformOf } = traveller();
    carryTravelLoad(world, root.entityId, true);
    vec3.set(transformOf(root).position, 4, 2, -3);
    quat.setAxisAngle(transformOf(root).rotation, [0, 1, 0], 0.8);
    vec3.set(transformOf(hand).position, 0.3, 0.8, 0.1);
    quat.fromEuler(transformOf(hand).rotation, 150, 20, 35);
    for (const node of [root, hand]) transformOf(node).updateLocalTransform();

    steadyStaffs(world);
    createTransformSystem()(world);

    const place = transformOf(staff).worldTransform;
    expect(place[13]).toBeCloseTo(2, 4);
    expect([place[4], place[5], place[6]].map((value) => Math.round(value! * 1e4) / 1e4 + 0)).toEqual([0, 1, 0]);
  });
});
