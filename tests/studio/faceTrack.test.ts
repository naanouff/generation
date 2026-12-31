import { describe, expect, it } from 'vitest';
import { faceWeights } from '../../src/avatar/face';
import { removeFaceKey, setFace, setShotDuration } from '../../src/cinematic/edit';
import { evaluateSequence } from '../../src/cinematic/evaluate';
import { evaluateFace } from '../../src/cinematic/faceTrack';
import { parseSequence, serializeSequence, type FaceKey } from '../../src/cinematic/sequence';
import { sequenceFixture } from './sequenceFixture';

const key = (t: number, expression: FaceKey['expression'], more: Partial<FaceKey> = {}): FaceKey => ({
  t,
  expression,
  strength: 1,
  gaze: 'ahead',
  fade: 1,
  ...more,
});

describe('the face track', () => {
  it('holds an expression, then crosses over so the next one is there at its key', () => {
    const keys = [key(0, 'sad'), key(2, 'happy', { strength: 0.5 })];
    expect(evaluateFace(keys, 1).mood).toEqual({ sad: 1 });
    expect(evaluateFace(keys, 1.5).mood).toEqual({ sad: 0.5, happy: 0.25 });
    expect(evaluateFace(keys, 2).mood).toEqual({ happy: 0.5 });
  });

  it('never jumps, even when a crossing is longer than the gap between two keys', () => {
    const keys = [key(0, 'sad'), key(1, 'happy', { fade: 2 }), key(1.5, 'angry', { fade: 2 })];
    let before = faceWeights(evaluateFace(keys, 0));
    for (let t = 0.01; t < 4; t += 0.01) {
      const now = faceWeights({ ...evaluateFace(keys, t), blink: 0 });
      now.forEach((weight, index) => expect(Math.abs(weight - before[index]!)).toBeLessThan(0.05));
      before = now;
    }
  });

  it('shares the gaze between two targets while it moves', () => {
    const looks = evaluateFace([key(0, 'neutral', { gaze: 'partner' }), key(1, 'neutral', { gaze: 'point', point: [1, 2, 3] })], 0.5).looks;
    expect(looks).toEqual([
      { gaze: 'partner', weight: 0.5 },
      { gaze: 'point', point: [1, 2, 3], weight: 0.5 },
    ]);
  });

  it('leaves a face without keys neutral, but alive', () => {
    expect(evaluateFace([], 0)).toMatchObject({ mood: {}, looks: [] });
    const blinks = Array.from({ length: 800 }, (_, index) => [evaluateFace([], index / 100, 0).blink, evaluateFace([], index / 100, 1).blink]);
    expect(blinks.some(([one]) => one! > 0.5)).toBe(true);
    expect(blinks.every(([one, other]) => one! < 0.5 || other! < 0.5)).toBe(true);
  });

  it('places a key at the playhead that goes on from the face of that moment', () => {
    let sequence = setFace(sequenceFixture(), 1, 'awa', 0, { expression: 'worried', gaze: 'partner' });
    sequence = setFace(sequence, 1, 'awa', 3, { strength: 0.4 });
    expect(sequence.shots[1]!.faces.awa).toEqual([
      { t: 0, expression: 'worried', strength: 1, gaze: 'partner', fade: 0.5 },
      { t: 3, expression: 'worried', strength: 0.4, gaze: 'partner', fade: 0.5 },
    ]);
    sequence = setFace(sequence, 1, 'awa', 3, { expression: 'relieved' });
    expect(sequence.shots[1]!.faces.awa).toHaveLength(2);
    expect(evaluateSequence(sequence, 4 + 3).faces.awa.mood).toEqual({ relieved: 0.4 });
    expect(removeFaceKey(sequence, 1, 'awa', 0).shots[1]!.faces.awa).toHaveLength(1);
    expect(setShotDuration(sequence, 1, 2).shots[1]!.faces.awa.at(-1)!.t).toBe(2);
  });

  it('forgets the point once the actor looks elsewhere', () => {
    const aimed = setFace(sequenceFixture(), 0, 'tor', 1, { gaze: 'point', point: [1, 2, 3] });
    expect(setFace(aimed, 0, 'tor', 1, { gaze: 'camera' }).shots[0]!.faces.tor[0]).not.toHaveProperty('point');
  });

  it('is written only for the shots that use it, and read back whole', () => {
    expect(serializeSequence(sequenceFixture())).not.toContain('faces');
    const sequence = setFace(sequenceFixture(), 0, 'tor', 1, { gaze: 'point', point: [1, 2, 3] });
    expect(parseSequence(JSON.parse(serializeSequence(sequence)))).toEqual({ ok: true, sequence });
  });

  it('refuses a face the stage could not play', () => {
    const refused = (patch: object): boolean => {
      const raw = JSON.parse(serializeSequence(setFace(sequenceFixture(), 0, 'tor', 1, {})));
      Object.assign(raw.shots[0].faces.tor[0], patch);
      return !parseSequence(raw).ok;
    };
    expect(refused({})).toBe(false);
    for (const patch of [{ expression: 'bored' }, { strength: 2 }, { gaze: 'point' }, { gaze: 'moon' }, { fade: -1 }, { t: 99 }]) expect(refused(patch), JSON.stringify(patch)).toBe(true);
  });
});
