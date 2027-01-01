import { mat4, vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { FACE_SHAPES } from '../../src/avatar/face';
import { canRehearse, rehearsalFace } from '../../src/avatar/stage/rehearsalFace';
import { readBody } from '../bodyFixtures';

describe.each(['corps-f-nu', 'corps-h-nu', 'corps-awa', 'corps-tor', 'corps-f-ancienne', 'corps-h-ancien'])('the rehearsal face of %s', (name) => {
  const body = readBody(name);
  const face = rehearsalFace(name, body);

  it('has the eight shapes of the contract, and each one moves something', () => {
    expect([...face.morphs.keys()].sort()).toEqual([...FACE_SHAPES].sort());
    for (const [shape, deltas] of face.morphs) expect(deltas.some((value) => Math.abs(value) > 0.002), shape).toBe(true);
  });

  it('only moves the front of the head, by a few centimetres at most', () => {
    for (const deltas of face.morphs.values()) {
      for (let vertex = 0; vertex < body.vertexCount; vertex += 1) {
        const move = Math.hypot(...deltas.subarray(vertex * 3, vertex * 3 + 3));
        expect(move).toBeLessThan(0.045);
        if (body.vertices[vertex * 20 + 1]! < 1.45) expect(move).toBe(0);
      }
    }
  });

  it('hangs each eye on its own bone, without moving it at rest', () => {
    const joints = face.jointIndices.map((node) => face.nodes[node]!.name);
    expect(joints.slice(-2).sort()).toEqual(['LeftEye', 'RightEye']);
    const head = joints.indexOf('Head');
    for (const joint of [joints.length - 1, joints.length - 2]) {
      const node = face.nodes[face.jointIndices[joint]!]!;
      expect(face.nodes[face.jointIndices[head]!]!.children).toContain(face.jointIndices[joint]);
      const bind = (index: number) => face.inverseBindMatrices.slice(index * 16, index * 16 + 16);
      const headWorld = mat4.invert(mat4.create(), bind(head))!;
      const local = mat4.fromRotationTranslationScale(mat4.create(), node.rotation, node.translation, node.scale);
      const world = mat4.multiply(mat4.create(), headWorld, local);
      const point = vec3.transformMat4(vec3.create(), [0.05, 1.69, 0.13], mat4.multiply(mat4.create(), world, bind(joint)));
      expect(vec3.distance(point, [0.05, 1.69, 0.13])).toBeLessThan(1e-4);
      expect(Math.sign(-bind(joint)[12]!)).toBe(node.name === 'LeftEye' ? 1 : -1);
    }
  });
});

describe('a head without landmarks', () => {
  it('stays as painted', () => {
    const child = readBody('corps-h-enfant');
    expect(canRehearse('corps-h-enfant')).toBe(false);
    expect(rehearsalFace('corps-h-enfant', child)).toBe(child);
  });
});
