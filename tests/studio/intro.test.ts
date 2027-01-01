import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadIntro, loadSounds, orSkipped } from '../../src/cinematic/player/intro';
import { SoundPlayer } from '../../src/cinematic/player/soundPlayer';
import { addSound } from '../../src/cinematic/sounds';
import { sequenceFixture } from './sequenceFixture';

afterEach(() => vi.unstubAllGlobals());

describe('the intro carried by the game', () => {
  it('is the sequence written by the studio, without its dev server', async () => {
    const sequence = await loadIntro();
    expect(sequence.id).toBe('intro');
    expect(sequence.shots).toHaveLength(10);
  });

  it('plays on without a sound that is missing', async () => {
    const buffer = { duration: 1, sampleRate: 1000, numberOfChannels: 1, getChannelData: () => new Float32Array(1000) };
    vi.stubGlobal('OfflineAudioContext', class { decodeAudioData = async () => buffer; });
    const read = vi.fn(async (file: string) => {
      if (file === 'absent.opus') throw new Error('absent');
      return new ArrayBuffer(0);
    });
    const first = addSound(sequenceFixture(), { file: 'absent.opus', duration: 1, at: 1 }).sequence;
    const both = addSound(first, { file: 'hache.wav', duration: 1, at: 2 }).sequence;
    expect(await loadSounds(new SoundPlayer(read), both)).toEqual(['absent.opus']);
    expect(read).toHaveBeenCalledTimes(2);
  });
});

describe('an intro the player gives up on', () => {
  it('lets the game open at once, even while a download never answers', async () => {
    const skip = new AbortController();
    const never = orSkipped(new Promise<string>(() => undefined), skip.signal);
    skip.abort();
    expect(await never).toBe('skipped');
    expect(await orSkipped(new Promise<string>(() => undefined), skip.signal)).toBe('skipped');
  });

  it('goes on when nobody skips it', async () => {
    expect(await orSkipped(Promise.resolve('prêt'), new AbortController().signal)).toBe('prêt');
  });
});
