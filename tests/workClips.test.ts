import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseAnimBanque } from '../src/mocup/blockout/skinnedGlb';
import { LOOP_RETURN_SECONDS, loopWorkClip } from '../src/mocup/blockout/workClips';

const RUNTIME = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'models', 'anim-metiers.glb');

describe('trade clips', () => {
  const bytes = readFileSync(RUNTIME);
  const bank = parseAnimBanque(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  );

  it('ships the axe and the heavy swing', () => {
    expect(bank.clips.map((clip) => clip.name)).toEqual(['coupe_arbre_hache', 'Heavy_Hammer_Swing']);
  });

  it('returns every bone to its first pose, so the gesture loops without a jump', () => {
    for (const clip of bank.clips) {
      const looped = loopWorkClip(clip, bank.nodes);
      looped.channels.forEach((channel) => {
        const { input, output } = looped.samplers[channel.samplerIndex]!;
        const width = channel.path === 'rotation' ? 4 : 3;
        expect(output.length).toBe(input.length * width);
        expect(output.slice(-width)).toEqual(output.slice(0, width));
        expect(input[input.length - 1]! - input[input.length - 2]!).toBeCloseTo(LOOP_RETURN_SECONDS, 4);
      });
    }
  });

  it('keeps the body over its feet instead of drifting off the work spot', () => {
    const hips = bank.nodes.findIndex((node) => node.name === 'Hips');
    for (const clip of bank.clips) {
      const looped = loopWorkClip(clip, bank.nodes);
      const channel = looped.channels.find((entry) => entry.targetNodeIndex === hips && entry.path === 'translation')!;
      const { output } = looped.samplers[channel.samplerIndex]!;
      let sum = 0;
      for (let key = 2; key < output.length; key += 3) sum += output[key]!;
      expect(sum / (output.length / 3)).toBeCloseTo(bank.nodes[hips]!.translation[2], 3);
    }
  });
});
