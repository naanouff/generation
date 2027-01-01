import { MorphWeightsComponent, TransformComponent, World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { FACE_CONTROLS, FACE_SHAPES, GAZE_AHEAD } from '../../src/avatar/face';
import { AvatarFaceComponent, attachFace, packFaceShapes, showFace, showFaceShapes } from '../../src/mocup/blockout/avatarFace';
import { parseSkinnedGlb } from '../../src/mocup/blockout/skinnedGlb';
import { readBody, withFaceShapes } from '../bodyFixtures';

const node = (name: string) => ({
  name,
  children: [],
  translation: [0, 0, 0] as [number, number, number],
  rotation: [0, 0, 0, 1] as [number, number, number, number],
  scale: [1, 1, 1] as [number, number, number],
});

describe('a face that acts', () => {
  beforeAll(() => {
    vi.stubGlobal('GPUBufferUsage', { UNIFORM: 1, COPY_DST: 2 });
  });

  it('reads the named shapes of a model, and none on the bodies of today', () => {
    expect(readBody('corps-f-adulte').morphs.size).toBe(0);
    const { morphs, vertexCount } = parseSkinnedGlb(withFaceShapes('corps-f-adulte', ['smile', 'blink']));
    expect([...morphs.keys()]).toEqual(['smile', 'blink']);
    expect(morphs.get('smile')).toHaveLength(vertexCount * 3);
  });

  it('packs the shapes in the order of the contract, whatever the order of the file', () => {
    const packed = packFaceShapes(new Map([['smile', Float32Array.of(0, 0, 0, 1, 2, 3)], ['blink', Float32Array.of(4, 5, 6, 0, 0, 0)]]), 2);
    const at = (vertex: number, shape: (typeof FACE_SHAPES)[number]) => {
      const start = (vertex * FACE_SHAPES.length + FACE_SHAPES.indexOf(shape)) * 4;
      return [...packed.subarray(start, start + 3)];
    };
    expect(at(1, 'smile')).toEqual([1, 2, 3]);
    expect(at(0, 'blink')).toEqual([4, 5, 6]);
    expect(at(0, 'frown')).toEqual([0, 0, 0]);
  });

  it('shows an expression, and turns the eyes to their left and up', () => {
    const world = new World();
    const [root, mesh, left, right] = [0, 0, 0, 0].map(() => world.createEntity()) as [number, number, number, number];
    const device = { createBuffer: () => ({}) } as unknown as GPUDevice;
    world.addComponent(mesh, new MorphWeightsComponent(device, 8, 8));
    for (const eye of [left, right]) world.addComponent(eye, new TransformComponent());
    const parsed = { morphs: new Map([['smile', new Float32Array(3)]]), nodes: [node('LeftEye'), node('RightEye')] };
    attachFace(world, root, mesh, parsed, [{ entityId: left }, { entityId: right }]);
    const beard = world.createEntity();
    world.addComponent(beard, new MorphWeightsComponent(device, 8, 8));
    world.getComponent(root, AvatarFaceComponent)!.followers.push(beard);

    showFace(world, root, { mood: { happy: 1 }, gaze: { yaw: 0.3, pitch: 0.2 }, blink: 0 });
    expect(world.getComponent(mesh, MorphWeightsComponent)!.weights[FACE_SHAPES.indexOf('smile')]).toBeCloseTo(0.9);
    expect(world.getComponent(beard, MorphWeightsComponent)!.weights[FACE_SHAPES.indexOf('smile')]).toBeCloseTo(0.9);
    const look = vec3.transformQuat(vec3.create(), [0, 0, 1], world.getComponent(right, TransformComponent)!.rotation);
    expect(look[0]).toBeGreaterThan(0.2);
    expect(look[1]).toBeGreaterThan(0.1);

    showFace(world, root, { mood: {}, gaze: GAZE_AHEAD, blink: 0 });
    expect(quat.equals(world.getComponent(left, TransformComponent)!.rotation, quat.create())).toBe(true);
  });

  it('lowers the front of the jaw when the mouth opens, and raises the tip of the tongue', () => {
    const world = new World();
    const [root, mesh, ...bones] = Array.from({ length: 6 }, () => world.createEntity()) as [number, number, ...number[]];
    for (const bone of bones) world.addComponent(bone, new TransformComponent());
    const parsed = { morphs: new Map([['smile', new Float32Array(3)]]), nodes: ['LeftEye', 'RightEye', 'Jaw', 'Tongue'].map(node) };
    attachFace(world, root, mesh, parsed, bones.map((entityId) => ({ entityId })));
    showFaceShapes(world, root, FACE_CONTROLS.map((control) => (control === 'jawOpen' || control === 'tongueUp' ? 1 : 0)), GAZE_AHEAD);
    const front = (bone: number) => vec3.transformQuat(vec3.create(), [0, 0, 1], world.getComponent(bone, TransformComponent)!.rotation);
    expect(front(bones[2]!)[1]).toBeLessThan(-0.2);
    expect(front(bones[3]!)[1]).toBeGreaterThan(0.2);
  });

  it('refuses a face without its eye bones', () => {
    const parsed = { morphs: new Map([['smile', new Float32Array(3)]]), nodes: [node('LeftEye')] };
    expect(() => attachFace(new World(), 0, 0, parsed, [{ entityId: 1 }])).toThrow('RightEye');
  });
});
