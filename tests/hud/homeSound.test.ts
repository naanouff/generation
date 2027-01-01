import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountHomeSound, readMuted, type Tune } from '../../src/hud/homeSound';

class FakeTune implements Tune {
  loop = false;
  volume = 1;
  muted = false;
  playing = false;
  onended: (() => void) | null = null;
  constructor(readonly file: string) {}
  play = async (): Promise<void> => void (this.playing = true);
  pause = (): void => void (this.playing = false);
}

function memory(): Pick<Storage, 'getItem' | 'setItem'> {
  const kept = new Map<string, string>();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value) };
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
    mountHomeSound(memory(), open);
    expect(opened).toEqual([]);
  });

  it('sings once, then leaves the fire and the wind', () => {
    const sound = mountHomeSound(memory(), open);
    sound.enter();
    expect(heard()).toEqual(['ecran-titre.opus']);
    opened[0]!.playing = false;
    opened[0]!.onended!();
    expect(heard()).toEqual(['banque-foyer.opus', 'banque-vent-doux.opus']);
  });

  it('falls silent when the player leaves, and does not sing again on the way back', () => {
    const sound = mountHomeSound(memory(), open);
    sound.enter();
    sound.leave();
    vi.runAllTimers();
    expect(heard()).toEqual([]);
    sound.enter();
    expect(heard()).toEqual(['banque-foyer.opus', 'banque-vent-doux.opus']);
  });

  it('keeps the choice of silence for the next visit', () => {
    const storage = memory();
    const sound = mountHomeSound(storage, open);
    sound.enter();
    sound.mute(true);
    expect(opened.every(({ muted }) => muted)).toBe(true);
    expect(readMuted(storage)).toBe(true);
  });

  it('pauses behind another tab, and goes on where it stopped', () => {
    const sound = mountHomeSound(memory(), open);
    sound.enter();
    sound.hide(true);
    expect(heard()).toEqual([]);
    sound.hide(false);
    expect(heard()).toEqual(['ecran-titre.opus']);
  });
});
