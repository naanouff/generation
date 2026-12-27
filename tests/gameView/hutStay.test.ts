import { describe, expect, it } from 'vitest';
import { CAMP } from '../../src/mocup/layout';
import { isCampWalkable, isOnCampNavMesh } from '../../src/mocup/blockout/valleyNavMesh';
import { hutDoorPoint, nightStay } from '../../src/gameView/hutStay';

describe('hut stay', () => {
  it('places each hut door on a walkable camp cell, outside the hut footprint', () => {
    for (const [index, shelter] of CAMP.shelters.entries()) {
      const doors = [0, 1, 2].map((slot) => hutDoorPoint(index, slot));
      for (const door of doors) {
        expect(isCampWalkable(door.x, door.z)).toBe(true);
        expect(isOnCampNavMesh(door.x, door.z)).toBe(true);
        expect(Math.hypot(door.x - shelter.x, door.z - shelter.z)).toBeGreaterThan(1.5);
      }
      expect(doors[0]).not.toEqual(doors[1]);
      expect(doors[1]).not.toEqual(doors[2]);
    }
  });

  it('hides a housed inhabitant once they reach their hut door at night', () => {
    const door = hutDoorPoint(0);
    const walking = nightStay({
      hour: 21,
      hutIndex: 0,
      x: door.x + 3,
      z: door.z,
      indoor: false,
    });
    expect(walking.visible).toBe(true);
    expect(walking.indoor).toBe(false);
    expect(walking.destination).toEqual(door);

    const arrived = nightStay({
      hour: 21,
      hutIndex: 0,
      x: door.x,
      z: door.z,
      indoor: false,
    });
    expect(arrived.visible).toBe(false);
    expect(arrived.indoor).toBe(true);

    const beside = nightStay({
      hour: 21,
      hutIndex: 0,
      x: door.x + 1.2,
      z: door.z,
      indoor: false,
    });
    expect(beside.visible).toBe(false);
    expect(beside.indoor).toBe(true);
  });

  it('puts a housed inhabitant back at the hut door when morning work starts', () => {
    const door = hutDoorPoint(1);
    const morning = nightStay({
      hour: 7,
      hutIndex: 1,
      x: CAMP.shelters[1]!.x,
      z: CAMP.shelters[1]!.z,
      indoor: true,
    });
    expect(morning.visible).toBe(true);
    expect(morning.indoor).toBe(false);
    expect(morning.emerge).toEqual(door);
  });

  it('keeps a housed inhabitant hidden at night even after they leave the door', () => {
    const stay = nightStay({
      hour: 22,
      hutIndex: 0,
      hutSlot: 1,
      x: 9,
      z: 8,
      indoor: true,
    });
    expect(stay.visible).toBe(false);
    expect(stay.indoor).toBe(true);
    expect(stay.emerge).toBeNull();
  });
});
