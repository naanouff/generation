import { describe, expect, it } from 'vitest';
import { evaluateSequence, sequenceDuration } from '../../src/cinematic/evaluate';
import { loadIntro } from '../../src/cinematic/player/intro';
import { DAWN, dawnAt, DUSK, duskAt, glideView, withDusk } from '../../src/cinematic/player/nightfall';
import type { Vec3 } from '../../src/cinematic/sequence';
import { CAMERA, orbitEyePosition } from '../../src/mocup/camera';

const gameView = {
  eye: orbitEyePosition(CAMERA.focus, CAMERA.defaultDistance, CAMERA.defaultAzimuth, CAMERA.defaultPolar) as Vec3,
  target: [...CAMERA.focus] as unknown as Vec3,
  fov: 54,
};

describe('the night between the intro and the first morning', () => {
  it('starts at the hour and the view of the intro, without a veil', () => {
    expect(duskAt(0, 18.5)).toEqual({ hour: 18.5, dark: 0, glide: 0 });
  });

  it('changes scenes in full darkness, at the same point of the camera path', () => {
    const [end, start] = [duskAt(DUSK, 18.5), dawnAt(0, 7)];
    expect([end.dark, start.dark]).toEqual([1, 1]);
    expect(start.glide).toBe(end.glide);
  });

  it('ends on the hour and the view of the game', () => {
    expect(dawnAt(DAWN, 7)).toEqual({ hour: 7, dark: 0, glide: 1 });
  });

  it('never lets the camera go back or jump', () => {
    const steps = Array.from({ length: 200 }, (_, index) => (index / 199) * (DUSK + DAWN));
    const glides = steps.map((at) => (at < DUSK ? duskAt(at, 18.5) : dawnAt(at - DUSK, 7)).glide);
    for (const [index, glide] of glides.entries()) {
      if (index === 0) continue;
      expect(glide - glides[index - 1]!).toBeGreaterThanOrEqual(0);
      expect(glide - glides[index - 1]!).toBeLessThan(0.02);
    }
  });

  it('goes from the last image of the intro to the view of the game, above the ground', async () => {
    const intro = await loadIntro();
    const last = evaluateSequence(intro, sequenceDuration(intro)).camera!;
    const near = (a: Vec3, b: Vec3): void => a.forEach((value, axis) => expect(value).toBeCloseTo(b[axis]!, 4));
    near(glideView(last, gameView, 0).eye, last.eye);
    near(glideView(last, gameView, 1).eye, gameView.eye);
    for (const share of [0.25, 0.5, 0.75]) expect(glideView(last, gameView, share).eye[1]).toBeGreaterThan(12);
  });

  it('turns by the short way', () => {
    const from = { eye: [-1, 0, -10] as Vec3, target: [0, 0, 0] as Vec3, fov: 50 };
    const to = { ...from, eye: [1, 0, -10] as Vec3 };
    expect(glideView(from, to, 0.5).eye[2]).toBeLessThan(-9.9);
  });

  it('keeps Awa and Tor alive while the evening falls', async () => {
    const intro = await loadIntro();
    const longer = withDusk(intro);
    expect(sequenceDuration(longer)).toBe(sequenceDuration(intro) + DUSK);
    const [before, after] = [0, 2].map((more) => evaluateSequence(longer, sequenceDuration(intro) + more).actors.awa!.gestures.at(-1)!.time);
    expect(after! - before!).toBeCloseTo(2);
  });
});
