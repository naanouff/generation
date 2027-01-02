import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearGroundWear,
  GROUND_WEAR_DISK,
  GROUND_WEAR_GRASS_RETURN,
  GROUND_WEAR_GRASS_THRESHOLD,
  GROUND_WEAR_TEXTURE_SIZE,
  GROUND_WEAR_UPLOAD_INTERVAL,
  consumeGroundWearUpload,
  groundWearBlocksGrass,
  groundWearDirty,
  groundWearText,
  restoreGroundWear,
  packGroundWearTexture,
  resetGroundWear,
  setGrassFreeSpots,
  sampleGroundWear,
  stampGroundWearSegment,
  stepGroundWear,
  takeDirtyGrassChunks,
} from '../src/mocup/blockout/groundWear';
import { ANIMAL_BODIES } from '../src/mocup/blockout/animalMotion';
import { CAMP_NAV_RADIUS } from '../src/mocup/blockout/valleyNavMesh';

const RUN = { deltaTime: 1, paused: false, pace: 1 };
const PAUSED = { ...RUN, paused: true };

describe('valley ground wear', () => {
  beforeEach(() => {
    resetGroundWear();
  });

  it('finds its paths again after a reload, bare of grass', () => {
    for (let pass = 0; pass < 14; pass += 1) stampGroundWearSegment(10, 8, 14, 8, RUN);
    const worn = sampleGroundWear(12, 8);
    const text = groundWearText();
    expect(text.length).toBeLessThan(25_000);
    resetGroundWear();
    restoreGroundWear(text);
    expect(sampleGroundWear(12, 8)).toBeCloseTo(worn, 2);
    expect(sampleGroundWear(-12, -8)).toBe(0);
    expect(groundWearBlocksGrass(12, 8)).toBe(true);
    expect(groundWearDirty()).toBe(true);
    expect(takeDirtyGrassChunks().length).toBeGreaterThan(0);
  });

  it('leaves the ground fresh when the stored paths cannot be read', () => {
    for (const text of ['', 'AAA=', '§']) restoreGroundWear(text);
    expect(sampleGroundWear(12, 8)).toBe(0);
  });

  it('forgets every path at once when a new game starts', () => {
    for (let pass = 0; pass < 14; pass += 1) stampGroundWearSegment(10, 8, 14, 8, { deltaTime: 1 / 60, paused: false, pace: 1 });
    takeDirtyGrassChunks();
    clearGroundWear();
    expect(sampleGroundWear(12, 8)).toBe(0);
    expect(groundWearBlocksGrass(12, 8)).toBe(false);
    expect(groundWearDirty()).toBe(true);
    expect(takeDirtyGrassChunks().length).toBeGreaterThan(0);
  });

  it('deposits wear along a travelled segment and saturates at 1', () => {
    for (let pass = 0; pass < 8; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }

    const worn = sampleGroundWear(12, 8);
    expect(worn).toBeGreaterThan(0.35);
    expect(worn).toBeLessThanOrEqual(1);
    expect(sampleGroundWear(12, 10.6)).toBe(0);

    for (let pass = 0; pass < 24; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    expect(sampleGroundWear(12, 8)).toBe(1);
  });

  it('keeps grass out of a well, replanting only the plots it touches', () => {
    const well = { x: 5, z: 8, radius: 0.6 };
    setGrassFreeSpots([well]);
    expect(groundWearBlocksGrass(5.4, 8)).toBe(true);
    expect(groundWearBlocksGrass(5.7, 8)).toBe(false);
    expect(takeDirtyGrassChunks()).toHaveLength(1);

    setGrassFreeSpots([{ ...well }]);
    expect(takeDirtyGrassChunks()).toHaveLength(0);

    setGrassFreeSpots([]);
    expect(groundWearBlocksGrass(5.4, 8)).toBe(false);
    expect(takeDirtyGrassChunks()).toHaveLength(1);
  });

  it('covers the same disk as the camp navmesh', () => {
    expect(GROUND_WEAR_DISK).toBe(CAMP_NAV_RADIUS);
  });

  it('leaves wear at zero outside the 30 m nav disk', () => {
    for (let pass = 0; pass < 12; pass += 1) {
      stampGroundWearSegment(28.4, 0, 32.2, 0, RUN);
    }

    expect(sampleGroundWear(29.1, 0)).toBeGreaterThan(0.2);
    expect(sampleGroundWear(31.2, 0)).toBe(0);
  });

  it('lets unused wear recede over game time', () => {
    for (let pass = 0; pass < 10; pass += 1) {
      stampGroundWearSegment(11, 9, 13, 9, RUN);
    }
    const worn = sampleGroundWear(12, 9);

    stepGroundWear(RUN);
    stepGroundWear(RUN);
    stepGroundWear(RUN);

    expect(sampleGroundWear(12, 9)).toBeLessThan(worn);
    expect(sampleGroundWear(12, 9)).toBeGreaterThan(0);
  });

  it('keeps a well-worn path for weeks, and lets a faint trace go within two days', () => {
    const day = 60;
    const liveFor = (passes: number, days: number) => {
      resetGroundWear();
      for (let pass = 0; pass < passes; pass += 1) stampGroundWearSegment(10, 8, 14, 8, RUN);
      for (let second = 0; second < days * day; second += 1) {
        stepGroundWear({ deltaTime: 1, paused: false, pace: 1 });
      }
      return sampleGroundWear(12, 8);
    };

    expect(liveFor(40, 10)).toBeGreaterThan(0.6);
    expect(liveFor(40, 30)).toBe(0);
    expect(liveFor(1, 0)).toBeGreaterThan(0);
    expect(liveFor(1, 2)).toBe(0);
  });

  it('freezes deposit and decay while paused', () => {
    stampGroundWearSegment(10, 7, 14, 7, PAUSED);
    expect(sampleGroundWear(12, 7)).toBe(0);

    for (let pass = 0; pass < 8; pass += 1) {
      stampGroundWearSegment(10, 7, 14, 7, RUN);
    }
    const worn = sampleGroundWear(12, 7);

    stepGroundWear(PAUSED);
    stepGroundWear(PAUSED);

    expect(sampleGroundWear(12, 7)).toBe(worn);
  });

  it('scales decay with x2 and x4 pace', () => {
    for (let pass = 0; pass < 10; pass += 1) {
      stampGroundWearSegment(8, 11, 12, 11, RUN);
    }
    const start = sampleGroundWear(10, 11);

    stepGroundWear({ deltaTime: 1, paused: false, pace: 1 });
    const afterX1 = sampleGroundWear(10, 11);

    resetGroundWear();
    for (let pass = 0; pass < 10; pass += 1) {
      stampGroundWearSegment(8, 11, 12, 11, RUN);
    }
    stepGroundWear({ deltaTime: 1, paused: false, pace: 2 });
    const afterX2 = sampleGroundWear(10, 11);

    resetGroundWear();
    for (let pass = 0; pass < 10; pass += 1) {
      stampGroundWearSegment(8, 11, 12, 11, RUN);
    }
    stepGroundWear({ deltaTime: 1, paused: false, pace: 4 });
    const afterX4 = sampleGroundWear(10, 11);

    expect(start - afterX2).toBeCloseTo((start - afterX1) * 2, 5);
    expect(start - afterX4).toBeCloseTo((start - afterX1) * 4, 5);
  });

  it('samples wear with bilinear filtering between cells', () => {
    for (let pass = 0; pass < 8; pass += 1) {
      stampGroundWearSegment(12, 8, 12, 8.01, RUN);
    }

    const center = sampleGroundWear(12, 8);
    const mid = sampleGroundWear(12.25, 8);
    const neighbor = sampleGroundWear(12.5, 8);

    expect(center).toBeGreaterThan(neighbor);
    expect(mid).toBeGreaterThan(neighbor);
    expect(mid).toBeLessThan(center);
  });

  it('packs a linear rgba8 wear map for the nav disk', () => {
    for (let pass = 0; pass < 8; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    const packed = packGroundWearTexture();
    const size = GROUND_WEAR_TEXTURE_SIZE;

    expect(packed).toHaveLength(size * size * 4);
    expect(packed[3]).toBe(255);
    const worn = sampleGroundWear(12, 8);
    expect(Math.max(...packed.filter((_, index) => index % 4 === 0))).toBeGreaterThan(worn * 200);
  });

  it('keeps grass blocked until wear falls below the return threshold', () => {
    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    expect(sampleGroundWear(12, 8)).toBeGreaterThan(GROUND_WEAR_GRASS_THRESHOLD);
    expect(groundWearBlocksGrass(12, 8)).toBe(true);
    takeDirtyGrassChunks();

    while (sampleGroundWear(12, 8) > GROUND_WEAR_GRASS_RETURN + 0.01) {
      stepGroundWear(RUN);
      if (sampleGroundWear(12, 8) <= GROUND_WEAR_GRASS_THRESHOLD) break;
    }

    const worn = sampleGroundWear(12, 8);
    expect(worn).toBeLessThanOrEqual(GROUND_WEAR_GRASS_THRESHOLD);
    expect(worn).toBeGreaterThan(GROUND_WEAR_GRASS_RETURN);
    expect(groundWearBlocksGrass(12, 8)).toBe(true);

    takeDirtyGrassChunks();
    stepGroundWear(RUN);
    expect(sampleGroundWear(12, 8)).toBeGreaterThan(GROUND_WEAR_GRASS_RETURN);
    expect(groundWearBlocksGrass(12, 8)).toBe(true);
    expect(takeDirtyGrassChunks()).toEqual([]);
  });

  it('coalesces wear texture uploads instead of sending the map every decay step', () => {
    for (let pass = 0; pass < 8; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    expect(consumeGroundWearUpload(0)).toBe(true);

    stepGroundWear({ deltaTime: 1 / 60, paused: false, pace: 1 });
    expect(consumeGroundWearUpload(1 / 60)).toBe(false);

    let uploaded = 0;
    for (let frame = 0; frame < 60; frame += 1) {
      stepGroundWear({ deltaTime: 1 / 60, paused: false, pace: 1 });
      if (consumeGroundWearUpload(1 / 60)) uploaded += 1;
    }

    expect(uploaded).toBeGreaterThan(0);
    expect(uploaded).toBeLessThanOrEqual(Math.ceil(1 / GROUND_WEAR_UPLOAD_INTERVAL) + 1);
  });

  it('lets animals leave a light trace that never becomes a path, and never erases a human one', () => {
    for (const { tread } of Object.values(ANIMAL_BODIES)) {
      resetGroundWear();
      stampGroundWearSegment(10, 8, 14, 8, RUN, tread.trail);
      const once = sampleGroundWear(12, 8);
      expect(once).toBeGreaterThan(0.05);

      for (let pass = 0; pass < 40; pass += 1) stampGroundWearSegment(10, 8, 14, 8, RUN, tread.trail);
      const often = sampleGroundWear(12, 8);
      expect(often).toBeGreaterThan(GROUND_WEAR_GRASS_THRESHOLD);
      expect(often).toBeLessThan(0.3);
    }

    for (let pass = 0; pass < 20; pass += 1) stampGroundWearSegment(10, 8, 14, 8, RUN);
    const path = sampleGroundWear(12, 8);
    stampGroundWearSegment(10, 8, 14, 8, RUN, ANIMAL_BODIES.boar.tread.trail);
    expect(sampleGroundWear(12, 8)).toBe(path);
  });
});
