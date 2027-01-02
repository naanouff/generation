import { quat } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import type { GltfAnimationClip } from '@naanouff/w3dts-animation';
import { PoseMixer, type MixerPose } from '../src/mocup/blockout/poseMixer';

const FRAME = 1 / 60;

describe('pose mixer', () => {
  it('signals a clip end once per loop', () => {
    const mixer = new PoseMixer([slide('Idle_3', 0, 0)]);
    mixer.setPose(pose('Idle_3', 1));
    mixer.advance(1.01);
    expect(mixer.takeClipEnded()).toBe(true);
    expect(mixer.takeClipEnded()).toBe(false);
    mixer.advance(FRAME);
    expect(mixer.takeClipEnded()).toBe(false);
  });

  it('moves from one pose to the next without a jump, whatever the frame rate', () => {
    const halfway = [30, 60, 120].map((fps) => {
      const mixer = new PoseMixer([slide('A', 0, 0), slide('B', 1, 1)]);
      mixer.setPose(pose('A', 1));
      read(mixer);
      mixer.setPose(pose('B', 2));
      let last = read(mixer).z;
      expect(last).toBeCloseTo(0, 5);
      let middle = 0;
      for (let frame = 1; frame <= fps * 0.5; frame += 1) {
        mixer.advance(1 / fps);
        const { z } = read(mixer);
        expect(Math.abs(z - last)).toBeLessThan(8 / fps);
        last = z;
        if (frame === fps * 0.2) middle = z;
      }
      expect(last).toBeCloseTo(1, 5);
      return middle;
    });
    expect(halfway[0]).toBeCloseTo(0.5, 2);
    expect(halfway[2]).toBeCloseTo(halfway[0]!, 4);
  });

  it('holds a clip at a given time, whatever was played before', () => {
    const mixer = new PoseMixer([slide('A', 0, 0), slide('B', 0, 1)]);
    mixer.setPose(pose('A', 1));
    read(mixer);
    const held = [{ clip: 'B', weight: 1, time: 0.25, strides: 0 }];
    mixer.hold(held);
    expect(read(mixer).z).toBeCloseTo(0.25, 5);
    mixer.advance(0.5);
    mixer.hold([{ ...held[0]!, time: 0.75 }]);
    read(mixer);
    mixer.hold(held);
    expect(read(mixer).z).toBeCloseTo(0.25, 5);
  });

  it('stays continuous when a transition is cut short by another', () => {
    const mixer = new PoseMixer([slide('A', 0, 0), slide('B', 1, 1)]);
    mixer.setPose(pose('A', 1));
    read(mixer);
    mixer.setPose(pose('B', 2));
    read(mixer);
    for (let frame = 0; frame < 12; frame += 1) mixer.advance(FRAME);
    const cut = read(mixer);
    mixer.setPose(pose('A', 3));
    expect(read(mixer).z).toBeCloseTo(cut.z, 5);
    expect(read(mixer).turn).toBeCloseTo(cut.turn, 5);
  });

  it('keeps walk and run on the same stride while they mix', () => {
    const mixer = new PoseMixer([slide('Walking', 0, 1, 1), slide('Running', 0, 1, 0.6)]);
    const layers = [
      { clip: 'Walking', weight: 0.5 },
      { clip: 'Running', weight: 0.5 },
    ];
    mixer.setPose({ poseId: 1, transition: 0.4, layers, rate: 1, strideRate: 2 });
    mixer.advance(0.1);
    // 0,2 foulée : 0,01 + 0,2 pour la marche, 0,95 + 0,2 - 1 pour la course.
    expect(read(mixer).z).toBeCloseTo((0.21 + 0.15) / 2, 4);
  });

  it('returns a bone to rest when the next clip does not move it', () => {
    const still: GltfAnimationClip = { name: 'Still', channels: [], samplers: [] };
    const mixer = new PoseMixer([slide('Rest', 0, 0), slide('B', 1, 1), still]);
    mixer.setPose(pose('B', 1));
    expect(read(mixer).z).toBeCloseTo(1, 5);
    mixer.setPose(pose('Still', 2));
    read(mixer);
    mixer.advance(0.5);
    expect(read(mixer).z).toBeCloseTo(0, 5);
  });

  it('refuses a clip the body does not have', () => {
    const mixer = new PoseMixer([slide('A', 0, 0)]);
    mixer.setPose(pose('Missing', 1));
    expect(() => read(mixer)).toThrow('Missing');
  });
});

function pose(clip: string, poseId: number): MixerPose {
  return { poseId, transition: 0.4, layers: [{ clip, weight: 1 }], rate: 1, strideRate: 0 };
}

function read(mixer: PoseMixer): { z: number; turn: number } {
  let z = 0;
  let turn = 0;
  mixer.apply({
    setTranslation: (_node, value) => {
      z = value[2]!;
    },
    setRotation: (_node, value) => {
      turn = value[1]!;
    },
    setScale: () => undefined,
  });
  return { z, turn };
}

/** Un os qui glisse de `from` à `to` et garde un quart de tour proportionnel à `to`. */
function slide(name: string, from: number, to: number, seconds = 1): GltfAnimationClip {
  const turned = quat.setAxisAngle(quat.create(), [0, 1, 0], (to * Math.PI) / 2);
  return {
    name,
    channels: [
      { samplerIndex: 0, targetNodeIndex: 0, path: 'translation' },
      { samplerIndex: 1, targetNodeIndex: 0, path: 'rotation' },
    ],
    samplers: [
      {
        interpolation: 'LINEAR',
        input: new Float32Array([0, seconds]),
        output: new Float32Array([0, 0, from, 0, 0, to]),
      },
      {
        interpolation: 'LINEAR',
        input: new Float32Array([0, seconds]),
        output: new Float32Array([...turned, ...turned]),
      },
    ],
  };
}
