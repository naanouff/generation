import { describe, expect, it } from 'vitest';
import { advancePlayhead } from '../../src/cinematic/playback';
import { sequenceFixture } from './sequenceFixture';

describe('playhead', () => {
  it('moves forward with the elapsed time', () => {
    expect(advancePlayhead(sequenceFixture(), 1, 0.5, false)).toEqual({ time: 1.5, playing: true });
  });

  it('stops at the end of the sequence', () => {
    expect(advancePlayhead(sequenceFixture(), 9.8, 0.5, false)).toEqual({ time: 10, playing: false });
  });

  it('loops on the current shot without entering the next one', () => {
    const next = advancePlayhead(sequenceFixture(), 3.8, 0.5, true);
    expect(next.playing).toBe(true);
    expect(next.time).toBeCloseTo(0.3);
  });

  it('loops the last shot back to its own start', () => {
    const next = advancePlayhead(sequenceFixture(), 9.9, 0.5, true);
    expect(next.time).toBeCloseTo(4.4);
  });
});
