import { describe, expect, it } from 'vitest';
import {
  MAX_STRIDES_PER_SECOND,
  isStrideClip,
  strideClipShare,
  strideRate,
} from '../src/mocup/blockout/locomotionPlayback';
import { bonePosition } from '../src/mocup/blockout/sleepClip';
import type { SkinnedGlbClip } from '../src/mocup/blockout/skinnedGlb';
import { readBank, readBody } from './bodyFixtures';

const solo = (clip: string) => [{ clip, weight: 1 }];

describe('stride playback', () => {
  const bank = readBank('anim-banque');
  const body = readBody('corps-h-adulte');
  const filmed = [
    { nodes: body.nodes, clip: body.clips.find((clip) => clip.name === 'Walking')! },
    ...bank.clips.filter((clip) => isStrideClip(clip.name)).map((clip) => ({ nodes: bank.nodes, clip })),
  ];

  it.each(filmed.map((entry) => [entry.clip.name, entry] as const))(
    'puts the feet of %s side by side at the shared start of a stride, left foot moving ahead',
    (name, { nodes, clip }) => {
      const lead = (strides: number): number => {
        const pose = clipAt(clip, strideClipShare(name, strides));
        return bonePosition(nodes, pose, 'LeftFoot')[2]! - bonePosition(nodes, pose, 'RightFoot')[2]!;
      };
      expect(Math.abs(lead(0))).toBeLessThan(0.2);
      expect(lead(0.12)).toBeGreaterThan(lead(0) + 0.1);
      expect(lead(0.25)).toBeGreaterThan(0.15);
      expect(lead(0.75)).toBeLessThan(-0.15);
    }
  );

  it('covers the ground with the stride, longer legs needing fewer steps', () => {
    const rate = (clip: string, groundSpeed: number, bodyScale = 1) =>
      strideRate({ groundSpeed, layers: solo(clip), bodyScale, pace: 1 });

    expect(rate('Walking', 1.568)).toBeCloseTo(1, 5);
    expect(rate('Walking', 1.568, 0.5)).toBeCloseTo(2, 5);
    expect(rate('Walking', 0)).toBe(0);
    // Trotter vers son poste reste proche de la vitesse filmée (1,6 foulée par seconde).
    expect(rate('Running', 2.4)).toBeGreaterThan(1.2);
    expect(rate('Running', 2.4)).toBeLessThan(1.7);
  });

  it('caps the legs on screen when the game runs fast', () => {
    const rate = strideRate({ groundSpeed: 2.4, layers: solo('Running'), bodyScale: 1, pace: 4 });
    expect(rate * 4).toBeCloseTo(MAX_STRIDES_PER_SECOND, 5);
  });
});

function clipAt(clip: SkinnedGlbClip, share: number): SkinnedGlbClip {
  return {
    ...clip,
    samplers: clip.samplers.map((sampler, index) => {
      const width = clip.channels.find((channel) => channel.samplerIndex === index)?.path === 'rotation' ? 4 : 3;
      const time = share * sampler.input.at(-1)!;
      const key = Math.max(0, sampler.input.findIndex((at) => at >= time));
      return { ...sampler, input: new Float32Array([0]), output: sampler.output.slice(key * width, (key + 1) * width) };
    }),
  };
}
