import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createColony, type Colony } from '../src/game/colony';
import { structureDef } from '../src/game/model/structures';
import { VALLEY } from '../src/game/model/valley';
import { giveWorkshops } from '../src/game/systems/gifts';
import { placementTerrain, setPlacementTerrain, validateStructurePlacement } from '../src/game/systems/placement';
import { fisherSpot } from '../src/gameView/fisherStance';
import { RIVER } from '../src/mocup/layout';
import { sampleRiverHit, sampleRiverWaterHeight } from '../src/mocup/blockout/valleyElevation';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import { bindValleyPlacementTerrain } from '../src/mocup/scene/valleyPlacement';

const before = placementTerrain();
const field = bakeValley();
beforeAll(() => bindValleyPlacementTerrain(field));
afterAll(() => setPlacementTerrain(before));

const knowing = (): Colony => {
  const colony = createColony(1);
  return { ...colony, knowledge: { ...colony.knowledge, opened: { ...colony.knowledge.opened, fishing: 1 } } };
};
const standOf = (colony: Colony) => colony.structures.find(({ kind }) => kind === 'fishing_stand')!;
const wet = ({ x, z }: { x: number; z: number }) => sampleRiverHit(x, z).dist < RIVER.waterHalfWidth;

describe('the fishing stand in the river', () => {
  it('rises with its feet in the water, on the camp side, away from the ford', () => {
    const { position } = standOf(giveWorkshops(knowing()));
    expect(wet(position)).toBe(true);
    expect(position.x).toBeGreaterThan(sampleRiverHit(position.x, position.z).x);
    expect(sampleValleyHeight(field, position.x, position.z)).toBeLessThan(sampleRiverWaterHeight(position.x, position.z));
    expect(Math.hypot(position.x - VALLEY.ford.x, position.z - VALLEY.ford.z)).toBeGreaterThan(8);
  });

  it('leaves the fishers their places on the bank', () => {
    const { position } = standOf(giveWorkshops(knowing()));
    const reach = structureDef('fishing_stand')!.constructible!.footprintRadius;
    const post = VALLEY.camp.posts.fishing;
    for (const slot of [0, 1, 2, 3]) {
      const spot = fisherSpot(post.x, post.z, slot);
      expect(wet(spot)).toBe(false);
      expect(Math.hypot(spot.x - position.x, spot.z - position.z)).toBeGreaterThan(reach + 0.49);
    }
  });

  it('moves the stand of an older game from the grass to the water, once and without a new gift', () => {
    const base = knowing();
    const old: Colony = {
      ...base,
      structures: [
        ...base.structures,
        { id: 'fishing_stand:0', kind: 'fishing_stand', position: { x: -5.6, z: 12 }, yaw: 0, state: 'standing' },
      ],
    };
    const events: unknown[] = [];
    const moved = giveWorkshops(old, (event) => events.push(event));
    expect(wet(standOf(moved).position)).toBe(true);
    expect(moved.structures).toHaveLength(old.structures.length);
    expect(events).toHaveLength(0);
    expect(giveWorkshops(moved)).toBe(moved);
  });

  it('keeps every other building out of the river', () => {
    const { position, yaw } = standOf(giveWorkshops(knowing()));
    for (const kind of ['hut', 'dryer', 'polisher']) {
      expect(validateStructurePlacement(knowing(), placementTerrain(), kind, { ...position, yaw: yaw ?? 0 })).toMatchObject({ ok: false });
    }
  });
});
