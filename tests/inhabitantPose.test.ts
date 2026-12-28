import { describe, expect, it } from 'vitest';
import type { GltfAnimationClip } from '@naanouff/w3dts-animation';
import {
  LocomotionMixer,
  locomotionBlendClipNames,
} from '../src/mocup/blockout/inhabitantPose';

describe('inhabitant pose mixer', () => {
  it('signals a wait clip end once per loop, instead of staying ended after the first cycle', () => {
    const mixer = new LocomotionMixer([timedClip('Idle_3', 1)]);
    mixer.setPose('Idle_3', { idle: 1, walk: 0, run: 0 }, 1, false);

    mixer.advance(1.01);
    expect(mixer.clipEnded()).toBe(true);
    mixer.consumeClipEnded();
    mixer.advance(0.016);
    expect(mixer.clipEnded()).toBe(false);
  });

  it('keeps the trip walk clip, and plays the trip run clip at full run blend', () => {
    expect(locomotionBlendClipNames('Casual_Walk')).toEqual({
      idle: 'Short_Breathe_and_Look_Around',
      walk: 'Casual_Walk',
      run: 'Running',
    });
    expect(locomotionBlendClipNames('Run_02')).toEqual({
      idle: 'Short_Breathe_and_Look_Around',
      walk: 'Walking',
      run: 'Run_02',
    });
    expect(locomotionBlendClipNames('Injured_Walk')).toEqual({
      idle: 'Short_Breathe_and_Look_Around',
      walk: 'Injured_Walk',
      run: 'Running',
    });
  });
});

function timedClip(name: string, duration: number): GltfAnimationClip {
  return {
    name,
    channels: [{ samplerIndex: 0, targetNodeIndex: 0, path: 'rotation' }],
    samplers: [
      {
        interpolation: 'LINEAR',
        input: new Float32Array([0, duration]),
        output: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1]),
      },
    ],
  };
}
