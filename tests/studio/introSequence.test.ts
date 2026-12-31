import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sequenceDuration } from '../../src/cinematic/evaluate';
import { parseSequence, type Sequence } from '../../src/cinematic/sequence';
import { cinematicSet } from '../../src/cinematic/sets';

function intro(): Sequence {
  const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.sequence;
}

describe('intro sequence', () => {
  it('follows the ten shots of the storyboard, fullscreen', () => {
    const sequence = intro();
    expect(sequence.format).toBe('fullscreen');
    expect(sequence.shots.map((shot) => shot.id)).toEqual(
      Array.from({ length: 10 }, (_, index) => `intro-${String(index + 1).padStart(2, '0')}`)
    );
    expect(sequenceDuration(sequence)).toBe(73);
  });

  it('only names sets the stage knows', () => {
    for (const shot of intro().shots) expect(cinematicSet(shot.set), shot.id).not.toBeNull();
  });

  it('gives every shot a camera', () => {
    for (const shot of intro().shots) expect(shot.camera.length, shot.id).toBeGreaterThan(0);
  });
});
