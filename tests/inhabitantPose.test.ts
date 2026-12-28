import { describe, expect, it } from 'vitest';
import type { GltfAnimationClip } from '@naanouff/w3dts-animation';
import {
  LocomotionMixer,
  locomotionBlendClipNames,
} from '../src/mocup/blockout/inhabitantPose';
import { locomotionPlaybackRate } from '../src/mocup/blockout/locomotionPlayback';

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

  it('advances a locomotion clip at the ground-matched playback rate instead of sliding at rate 1', () => {
    const mixer = new LocomotionMixer([
      timedTranslationClip('Short_Breathe_and_Look_Around', 1),
      timedTranslationClip('Walking', 1),
      timedTranslationClip('Running', 1),
    ]);
    const rate = locomotionPlaybackRate({ groundSpeed: 1.3, clip: 'Walking', bodyScale: 1 });
    mixer.setPose('Walking', { idle: 0, walk: 1, run: 0 }, 1, true);
    mixer.setRates({ idle: 1, walk: rate, run: 1 });
    mixer.advance(0.25);

    let z = 0;
    mixer.apply({
      setTranslation: (_node, value) => {
        z = value[2] ?? 0;
      },
      setRotation: () => undefined,
      setScale: () => undefined,
    });
    expect(z).toBeCloseTo(0.25 * rate, 5);
    expect(z).not.toBeCloseTo(0.25, 5);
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

function timedTranslationClip(name: string, duration: number): GltfAnimationClip {
  return {
    name,
    channels: [{ samplerIndex: 0, targetNodeIndex: 0, path: 'translation' }],
    samplers: [
      {
        interpolation: 'LINEAR',
        input: new Float32Array([0, duration]),
        output: new Float32Array([0, 0, 0, 0, 0, duration]),
      },
    ],
  };
}
