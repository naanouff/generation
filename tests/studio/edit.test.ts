import { describe, expect, it } from 'vitest';
import {
  actorKeyAt,
  keyIndexAfter,
  removeActorKey,
  removeCameraKey,
  setShotAmbiance,
  setShotDuration,
  setShotOutfit,
  updateCameraKey,
  upsertActorKey,
  upsertCameraKey,
} from '../../src/cinematic/edit';
import { parseSequence, serializeSequence } from '../../src/cinematic/sequence';
import { cameraKey, sequenceFixture } from './sequenceFixture';

describe('edit sequence', () => {
  it('chooses an outfit for one actor in one shot, and forgets it', () => {
    const dressed = setShotOutfit(setShotOutfit(sequenceFixture(), 0, 'tor', 'travel'), 0, 'awa', 'winter');
    expect(dressed.shots[0]!.outfits).toEqual({ tor: 'travel', awa: 'winter' });
    expect(dressed.shots[1]!.outfits).toBeUndefined();
    expect(parseSequence(JSON.parse(serializeSequence(dressed)))).toEqual({ ok: true, sequence: dressed });
    expect(setShotOutfit(setShotOutfit(dressed, 0, 'tor', null), 0, 'awa', null)).toEqual(sequenceFixture());
  });

  it('inserts a camera key in time order', () => {
    const next = upsertCameraKey(sequenceFixture(), 0, cameraKey(2, 5));
    expect(next.shots[0]!.camera.map((key) => key.t)).toEqual([0, 2, 4]);
  });

  it('replaces the camera key already at that time', () => {
    const next = upsertCameraKey(sequenceFixture(), 0, cameraKey(4, 50));
    expect(next.shots[0]!.camera).toHaveLength(2);
    expect(next.shots[0]!.camera[1]!.eye[0]).toBe(50);
  });

  it('leaves the source sequence untouched', () => {
    const source = sequenceFixture();
    upsertCameraKey(source, 0, cameraKey(2, 5));
    expect(source.shots[0]!.camera).toHaveLength(2);
  });

  it('clamps a key time into its shot', () => {
    const next = upsertCameraKey(sequenceFixture(), 0, cameraKey(9, 5));
    expect(next.shots[0]!.camera.at(-1)!.t).toBe(4);
  });

  it('keeps keys sorted when a time is edited', () => {
    const next = updateCameraKey(sequenceFixture(), 0, 0, { t: 4.5 });
    expect(next.shots[0]!.camera.map((key) => key.t)).toEqual([4, 4]);
    const moved = updateCameraKey(sequenceFixture(), 0, 1, { t: -1 });
    expect(moved.shots[0]!.camera.map((key) => key.eye[0])).toEqual([0, 8]);
  });

  it('removes a camera key', () => {
    expect(removeCameraKey(sequenceFixture(), 0, 0).shots[0]!.camera).toHaveLength(1);
  });

  it('places and removes an actor key', () => {
    const key = { t: 1, x: 3, z: 3, yaw: 0, clip: 'Idle', carry: 'none' as const, ease: 'linear' as const };
    const placed = upsertActorKey(sequenceFixture(), 0, 'tor', key);
    expect(placed.shots[0]!.actors.tor).toEqual([key]);
    expect(removeActorKey(placed, 0, 'tor', 0).shots[0]!.actors.tor).toEqual([]);
  });

  it('keeps the clip and carry of the actor when placing a new key', () => {
    const keys = sequenceFixture().shots[1]!.actors.awa;
    const key = actorKeyAt(keys, 1, { x: 9, z: 9 }, 'Idle');
    expect(key).toMatchObject({ t: 1, x: 9, z: 9, clip: 'Idle', carry: 'basket' });
  });

  it('gives a first actor key the fallback clip and empty hands', () => {
    expect(actorKeyAt([], 2, { x: 1, z: 2 }, 'Breathe')).toEqual({
      t: 2,
      x: 1,
      z: 2,
      yaw: 0,
      clip: 'Breathe',
      carry: 'none',
      ease: 'linear',
    });
  });

  it('changes only the weather of one shot, keeping its hour and season', () => {
    const before = sequenceFixture();
    const next = setShotAmbiance(before, 0, { weather: 'snowstorm' });
    expect(next.shots[0]!.ambiance).toEqual({ ...before.shots[0]!.ambiance, weather: 'snowstorm' });
    expect(next.shots[1]).toBe(before.shots[1]);
  });

  it('pulls keys back inside a shortened shot', () => {
    const next = setShotDuration(sequenceFixture(), 0, 2);
    expect(next.shots[0]!.duration).toBe(2);
    expect(next.shots[0]!.camera.map((key) => key.t)).toEqual([0, 2]);
  });

  it('follows a key whose new time moves it past its neighbours', () => {
    const keys = [{ t: 0 }, { t: 4 }, { t: 5 }];
    expect(keyIndexAfter(keys, 0, 4.5, 6)).toBe(1);
    expect(keyIndexAfter(keys, 0, 99, 6)).toBe(2);
    expect(keyIndexAfter(keys, 1, 4.2, 6)).toBe(1);
  });
});
