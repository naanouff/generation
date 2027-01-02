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

  it('takes a housed inhabitant through the door, and hides them only once inside', () => {
    const door = hutDoorPoint(0, 1);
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
    const hut = CAMP.shelters[0]!;
    expect(arrived.visible).toBe(true);
    expect(arrived.crossing).toBe(true);
    expect(arrived.destination).toEqual({ x: hut.x, z: hut.z });

    const inside = nightStay({ hour: 21, hutIndex: 0, x: hut.x + 1, z: hut.z, indoor: false });
    expect(inside.visible).toBe(false);
    expect(inside.indoor).toBe(true);

    const beside = nightStay({
      hour: 21,
      hutIndex: 0,
      x: door.x + 1.2,
      z: door.z,
      indoor: false,
    });
    expect(beside.visible).toBe(true);
    expect(beside.crossing).toBe(false);
  });

  it('has every housed inhabitant in bed after midnight, however far they still are', () => {
    const late = { hutIndex: 0, x: -18, z: 17, indoor: false };

    expect(nightStay({ ...late, hour: 23.9 }).visible).toBe(true);
    for (const hour of [0, 1.17, 6.9]) {
      expect(nightStay({ ...late, hour })).toMatchObject({ visible: false, indoor: true });
    }
    expect(nightStay({ ...late, hour: 1, hutIndex: null }).visible).toBe(true);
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
