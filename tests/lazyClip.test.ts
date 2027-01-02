import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lazyClip } from '../src/mocup/blockout/lazyClip';
import { PoseMixer } from '../src/mocup/blockout/poseMixer';
import { retargetClip } from '../src/mocup/blockout/retargetIdleClip';
import { parseAnimBanque, parseSkinnedGlb, type SkinnedGlbClip } from '../src/mocup/blockout/skinnedGlb';
import { bonePosition } from '../src/mocup/blockout/sleepClip';

const still = (name: string): SkinnedGlbClip => ({
  name,
  channels: [{ samplerIndex: 0, targetNodeIndex: 0, path: 'translation' }],
  samplers: [{ interpolation: 'LINEAR', input: new Float32Array([0, 1]), output: new Float32Array(6) }],
});

describe('clips fitted to a body', () => {
  it('retargets a clip once, on first use', () => {
    let made = 0;
    const walk = lazyClip('walk', () => {
      made += 1;
      return still('walk');
    });
    const mixer = new PoseMixer([still('idle'), walk]);
    expect(made).toBe(0);
    mixer.setPose({ poseId: 1, layers: [{ clip: 'walk', weight: 1 }], rate: 1, strideRate: 1, transition: 0 });
    mixer.advance(0.1);
    mixer.advance(0.1);
    mixer.apply({ setTranslation() {}, setRotation() {}, setScale() {} } as never);
    expect(made).toBe(1);
  });

  it.each([
    ['friendly-3d-character-animate', 'anim-banque', 'Walking_Woman'],
    ['friendly-3d-character-animate', 'anim-banque', 'Pull_Radish'],
    ['caveman_adult_male', 'anim-metiers', 'coupe_arbre_hache'],
  ])('keeps the hand and foot contacts after trimming the clip bank: %s, %s, %s', (source, bank, name) => {
    const body = parseSkinnedGlb(read('public/models/corps-awa.glb')).nodes;
    const fitted = [`documentation/mocup/models/${source}.glb`, `public/models/${bank}.glb`].map((path) => {
      const { nodes, clips } = parseAnimBanque(read(path));
      return retargetClip(nodes, clips.find((clip) => clip.name === name)!, body);
    });
    const frames = fitted[0]!.samplers[0]!.input.length;
    for (let frame = 0; frame < frames; frame += 7) {
      for (const bone of ['LeftHand', 'RightHand', 'LeftToeBase', 'RightToeBase']) {
        expect(bonePosition(body, fitted[1]!, bone, frame)).toEqual(bonePosition(body, fitted[0]!, bone, frame));
      }
    }
  });
});

function read(path: string): ArrayBuffer {
  return new Uint8Array(readFileSync(path)).buffer;
}
