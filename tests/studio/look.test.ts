import { describe, expect, it } from 'vitest';
import { setFocus, setShotLook, shareLook } from '../../src/cinematic/edit';
import { focusOnPoint, frameSubject } from '../../src/cinematic/framing';
import { colourFront, LOOK_PRESETS, lookOf, NEUTRAL_LOOK, presetLook, toneShift } from '../../src/cinematic/look';
import { parseSequence, serializeSequence } from '../../src/cinematic/sequence';
import { airParams, emberParams, gradeParams } from '../../src/cinematic/stage/picture';
import { sequenceFixture } from './sequenceFixture';

describe('look of a shot', () => {
  it('is neutral until the shot sets it, and leaves the file alone', () => {
    const source = sequenceFixture();
    expect(lookOf(source.shots[0]!)).toEqual(NEUTRAL_LOOK);
    expect(serializeSequence(setShotLook(source, 0, NEUTRAL_LOOK))).toBe(serializeSequence(source));
  });

  it('saves only what changes the image, and reads it back', () => {
    const graded = setShotLook(sequenceFixture(), 1, { ...NEUTRAL_LOOK, contrast: 0.2, shadows: '#604020', bars: '2.39' });
    expect(graded.shots[1]!.look).toEqual({ contrast: 0.2, shadows: '#604020', bars: '2.39' });
    expect(graded.shots[0]).not.toHaveProperty('look');
    expect(parseSequence(JSON.parse(serializeSequence(graded)))).toEqual({ ok: true, sequence: graded });
  });

  it('refuses a value out of range or a wrong colour', () => {
    for (const look of [{ exposure: 9 }, { shadows: 'blue' }, { bars: '4' }, { focusOn: 'dog' }]) {
      const source = sequenceFixture();
      const raw = { ...source, shots: [{ ...source.shots[0], look }] };
      expect(parseSequence(raw).ok, JSON.stringify(look)).toBe(false);
    }
  });

  it('gives one look to every shot', () => {
    const shared = shareLook(setShotLook(sequenceFixture(), 0, { glow: 1 }), { grain: 0.5 });
    expect(shared.shots.map(({ look }) => look)).toEqual([{ grain: 0.5 }, { grain: 0.5 }]);
  });

  it('starts the colours over with a preset, but keeps depth and bars', () => {
    const night = LOOK_PRESETS.find(({ label }) => label === 'Nuit')!.look;
    const look = presetLook({ blur: 0.5, bars: '1.85', glow: 1 }, night);
    expect(look).toMatchObject({ blur: 0.5, bars: '1.85', glow: 0, exposure: -0.6 });
  });

  it('tints without changing the light', () => {
    expect(toneShift('#808080')).toEqual([0, 0, 0]);
    expect(toneShift('#ff8000').reduce((sum, part) => sum + part, 0)).toBeCloseTo(0);
  });

  it('keeps lens effects out of the free view', () => {
    const look = { ...NEUTRAL_LOOK, contrast: 0.3, vignette: 1, grain: 1, aberration: 1, bars: '2.39' as const };
    expect(gradeParams(look, 'shot', 1, [0, 1, 0])).toEqual([0.3, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 2.39, 24, 0, 1, 0, 0]);
    expect(gradeParams(look, 'free', 1, [0, 1, 0])).toEqual([0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24, 0, 1, 0, 0]);
  });
});

describe('colour of the tison', () => {
  const look = { ...NEUTRAL_LOOK, saturation: -1, ember: 1.2, spread: 6 };

  it('leaves the ember with the shot, then stays past the sky', () => {
    expect(colourFront({ ...look, spread: 0 }, 8)).toBe(0);
    expect(colourFront(look, 0)).toBe(0);
    expect(colourFront(look, 4)).toBeGreaterThan(colourFront(look, 3));
    // Le ciel est à 400 m au plus dans le shader, et le bord du front fait 30 % de son rayon.
    expect(colourFront(look, 6) * 0.7).toBeGreaterThan(400);
    expect(colourFront(look, 8)).toBe(colourFront(look, 6));
  });

  it('tells the shader which embers are there', () => {
    expect(emberParams([{ at: [1, 2, 3], width: 0.4 }], look, 5, 1)).toEqual([1, 2, 3, 0.4, 0, 0, 0, 0, 1.2, 5, 1, 0]);
  });
});

describe('air of a set', () => {
  const look = { ...NEUTRAL_LOOK, mist: 0.6, heat: 0.5 };

  it('tells the shader where the fire and the daylight are', () => {
    const places = { floor: 0.1, fire: { at: [1, 2, 3] as const, size: 0.4 }, beam: { from: [4, 5, 6] as const, to: [7, 8, 9] as const, radius: 0.5 } };
    expect(airParams(places, look, 1)).toEqual([1, 2, 3, 0.4, 4, 5, 6, 0.5, 7, 8, 9, 0.6, 0.5, 0.1, 0, 0]);
  });

  it('cools down with the fire, and keeps its layout without fire nor daylight', () => {
    expect(airParams({ floor: 0 }, look, 0)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0, 0, 0, 0]);
  });
});

describe('focus', () => {
  it('is measured along the axis of the camera', () => {
    expect(focusOnPoint({ eye: [0, 2, 10], target: [0, 2, 0] }, [5, 1, 4])).toBeCloseTo(6);
  });

  it('changes the key under the playhead, or the whole shot between two keys', () => {
    const focuses = (local: number): number[] => setFocus(sequenceFixture(), 0, local, 3).shots[0]!.camera.map(({ focus }) => focus);
    expect(focuses(4)).toEqual([10, 3]);
    expect(focuses(2)).toEqual([3, 3]);
  });
});

describe('frame a subject', () => {
  const pose = { eye: [0, 1, 10] as const, target: [0, 1, 0] as const, fov: 40, focus: 10 };
  const subject = { feet: [3, 0, -2] as const, height: 1.8 };
  const base = { aspect: 16 / 9, ground: () => 0 };

  it('fills the image with the part of the body asked for, on the same axis', () => {
    const framed = frameSubject(pose, subject, { ...base, size: 'chest', place: 'centre' });
    const seen = 2 * framed.focus * Math.tan((40 * Math.PI) / 360);
    expect(seen).toBeCloseTo((1.08 - 0.62) * 1.8);
    expect(framed.eye[0]).toBeCloseTo(3);
    expect(framed.eye[1]).toBeCloseTo(framed.target[1]);
    expect(framed.eye[2]).toBeCloseTo(-2 + framed.focus);
  });

  it('puts the subject on a third', () => {
    const framed = frameSubject(pose, subject, { ...base, size: 'full', place: 'left' });
    const halfWidth = framed.focus * Math.tan((40 * Math.PI) / 360) * base.aspect;
    expect((subject.feet[0] - framed.eye[0]) / halfWidth).toBeCloseTo(-1 / 3);
  });

  it('never puts the camera in the ground', () => {
    const low = { ...pose, eye: [0, -3, 10] as const };
    expect(frameSubject(low, subject, { ...base, size: 'full', place: 'centre' }).eye[1]).toBe(0.25);
  });
});
