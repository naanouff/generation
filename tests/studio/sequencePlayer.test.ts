import { describe, expect, it } from 'vitest';
import { sequenceDuration } from '../../src/cinematic/evaluate';
import { elapsedFrame } from '../../src/cinematic/playback';
import { SequencePlayer, type PlayerParts } from '../../src/cinematic/player/sequencePlayer';
import { sequenceFixture } from './sequenceFixture';

/** Un écran dont on donne les images à la main. */
function fakeScreen(change: Partial<PlayerParts> = {}) {
  let asked: ((now: number) => void) | null = null;
  const shown: number[] = [];
  const heard: [number, boolean][] = [];
  const sound = { sounding: false };
  const player = new SequencePlayer({
    sequence: sequenceFixture(),
    show: (_frame, time) => void shown.push(time),
    sounds: {
      follow: (_spans, time, playing) => void heard.push([time, playing]),
      sounding: () => sound.sounding,
      hush: () => void heard.push([-1, false]),
    },
    nextFrame: (draw) => void (asked = draw),
    ...change,
  });
  const draw = (now: number): void => {
    const run = asked;
    asked = null;
    run?.(now);
  };
  return { player, draw, shown, heard, sound, waiting: () => asked !== null };
}

describe('elapsed time of a frame', () => {
  it('catches up with the sound after a stall, but never runs away in silence', () => {
    expect(elapsedFrame(1000, 1016, false)).toBeCloseTo(0.016);
    expect(elapsedFrame(1000, 1700, true)).toBeCloseTo(0.7);
    expect(elapsedFrame(1000, 1700, false)).toBe(0.1);
    expect(elapsedFrame(1000, 9000, true)).toBe(1);
  });
});

describe('sequence player', () => {
  it('starts on the first image, whatever the time already spent', () => {
    const { player, draw, shown } = fakeScreen();
    void player.play();
    draw(50_000);
    draw(50_016);
    expect(shown[0]).toBe(0);
    expect(shown[1]).toBeCloseTo(0.016);
  });

  it('shows the last image, then ends and goes quiet', async () => {
    const { player, draw, shown, heard, waiting } = fakeScreen();
    const end = player.play();
    for (let now = 0; waiting(); now += 90) draw(now);
    expect(await end).toBe('ended');
    expect(shown.at(-1)).toBe(sequenceDuration(sequenceFixture()));
    expect(heard.at(-1)).toEqual([-1, false]);
  });

  it('catches up with the sound after a stall', () => {
    const { player, draw, shown, sound } = fakeScreen();
    void player.play();
    draw(0);
    sound.sounding = true;
    draw(600);
    expect(shown.at(-1)).toBeCloseTo(0.6);
  });

  it('stops at once when skipped', async () => {
    const { player, draw, shown, waiting, heard } = fakeScreen();
    const end = player.play();
    draw(0);
    player.skip();
    expect(await end).toBe('skipped');
    draw(16);
    expect(waiting()).toBe(false);
    expect(shown).toHaveLength(1);
    expect(heard.at(-1)).toEqual([-1, false]);
  });

  it('stands still while the page is hidden, then goes on from the same image', () => {
    const { player, draw, shown, heard, sound } = fakeScreen();
    void player.play();
    draw(0);
    draw(50);
    sound.sounding = true;
    player.pause(true);
    expect(heard.at(-1)).toEqual([-1, false]);
    draw(5000);
    expect(shown.at(-1)).toBeCloseTo(0.05);
    expect(heard.at(-1)![1]).toBe(false);
    player.pause(false);
    draw(60_000);
    expect(shown.at(-1)).toBeCloseTo(0.05);
    draw(60_016);
    expect(shown.at(-1)).toBeCloseTo(0.066);
  });

  it('gives up instead of blocking the game when an image cannot be shown', async () => {
    const { player, draw, waiting } = fakeScreen({
      show: () => {
        throw new Error('carte perdue');
      },
    });
    const end = player.play();
    draw(0);
    expect(await end).toBe('failed');
    expect(waiting()).toBe(false);
  });
});
