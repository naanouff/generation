import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAudioStore, type AudioStore } from '../../src/audioSettings';
import { mountHomeSound, type Tune } from '../../src/hud/homeSound';

class FakeTune implements Tune {
  loop = false;
  volume = 1;
  playing = false;
  onended: (() => void) | null = null;
  constructor(readonly file: string) {}
  play = async (): Promise<void> => void (this.playing = true);
  pause = (): void => void (this.playing = false);
}

function settings(): AudioStore {
  return createAudioStore({ getItem: () => null, setItem: () => undefined });
}

describe('home sound', () => {
  let opened: FakeTune[];
  const open = (file: string): FakeTune => {
    opened.push(new FakeTune(file));
    return opened.at(-1)!;
  };
  const heard = (): string[] => opened.filter(({ playing }) => playing).map(({ file }) => file);
  beforeEach(() => {
    opened = [];
    vi.useFakeTimers();
  });
  afterEach(() => void vi.useRealTimers());

  it('waits for a gesture before any sound', () => {
    mountHomeSound(settings(), open);
    expect(opened).toEqual([]);
  });

  it('sings once, then leaves the fire and the wind', () => {
    const sound = mountHomeSound(settings(), open);
    sound.enter();
    expect(heard()).toEqual(['ecran-titre.opus']);
    opened[0]!.playing = false;
    opened[0]!.onended!();
    expect(heard()).toEqual(['banque-foyer.opus', 'banque-vent-doux.opus']);
  });

  it('falls silent when the player leaves, and does not sing again on the way back', () => {
    const sound = mountHomeSound(settings(), open);
    sound.enter();
    sound.leave();
    vi.runAllTimers();
    expect(heard()).toEqual([]);
    sound.enter();
    expect(heard()).toEqual(['banque-foyer.opus', 'banque-vent-doux.opus']);
  });

  it('follows the volumes while it plays: the song is music, the fire is a noise', () => {
    const audio = settings();
    const sound = mountHomeSound(audio, open);
    sound.enter();
    const song = opened[0]!;
    audio.change({ master: 0.5, music: 0.5 });
    expect(song.volume).toBeCloseTo(0.2);
    audio.change({ noise: 0 });
    expect(song.volume).toBeCloseTo(0.2);
    song.onended!();
    expect(opened.slice(1).map(({ volume }) => volume)).toEqual([0, 0]);
  });

  it('falls silent at once when the player mutes it, and comes back', () => {
    const audio = settings();
    mountHomeSound(audio, open).enter();
    audio.change({ muted: true });
    expect(opened[0]!.volume).toBe(0);
    audio.change({ muted: false });
    expect(opened[0]!.volume).toBeCloseTo(0.8);
  });

  it('pauses behind another tab, and goes on where it stopped', () => {
    const sound = mountHomeSound(settings(), open);
    sound.enter();
    sound.hide(true);
    expect(heard()).toEqual([]);
    sound.hide(false);
    expect(heard()).toEqual(['ecran-titre.opus']);
  });
});
