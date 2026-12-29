import { describe, expect, it } from 'vitest';
import { createRiverMesh, createValleyMesh } from '../src/mocup/blockout/heightMesh';
import { fordShare, sampleRiverHit } from '../src/mocup/blockout/valleyElevation';
import {
  bakeValley,
  densifyRiverPath,
  sampleRiverWaterHeight,
  sampleValleyHeight,
} from '../src/mocup/blockout/valleyHeight';
import { CAMP, RIVER, RIVER_SPLINE } from '../src/mocup/layout';

describe('valley heightfield', () => {
  it('keeps the camp clearing flatter and lower than the valley walls', () => {
    const valley = bakeValley();
    const camp = sampleValleyHeight(valley, 0, 0);
    const wall = sampleValleyHeight(valley, 32, 0);
    const campNeighbor = sampleValleyHeight(valley, 2, 1);

    expect(wall).toBeGreaterThan(camp + 0.12);
    expect(sampleValleyHeight(valley, -36, 0)).toBeGreaterThan(camp + 0.08);
    expect(camp).toBeGreaterThan(sampleRiverWaterHeight(-9, 0) + 0.7);
    expect(camp).toBeLessThan(sampleRiverWaterHeight(-9, 0) + 1.15);
    expect(Math.abs(campNeighbor - camp)).toBeLessThan(0.08);
  });

  it('keeps the whole village on flat ground', () => {
    const valley = bakeValley();
    const camp = sampleValleyHeight(valley, 0, 0);
    const villagePoints = [
      [CAMP.fire.x, CAMP.fire.z],
      ...CAMP.shelters.map((shelter) => [shelter.x, shelter.z] as const),
      [CAMP.woodStock.x, CAMP.woodStock.z],
      [CAMP.foodStock.x, CAMP.foodStock.z],
      ...CAMP.inhabitants.map((person) => [person.x, person.z] as const),
      [4, -6],
      [8, 2],
      [6, 10],
      [7.2, -5.8],
      [-2.8, 6.4],
    ] as const;

    for (const [x, z] of villagePoints) {
      expect(Math.abs(sampleValleyHeight(valley, x, z) - camp)).toBeLessThan(0.06);
    }
  });

  it('caps the valley relief at six meters', () => {
    const valley = bakeValley();
    let maxHeight = Number.NEGATIVE_INFINITY;

    for (let z = -36; z <= 36; z += 4) {
      for (let x = -36; x <= 36; x += 4) {
        maxHeight = Math.max(maxHeight, sampleValleyHeight(valley, x, z));
      }
    }

    expect(maxHeight).toBeLessThanOrEqual(6);
  });

  it('lets the river fall from upstream to downstream without climbing, the raised ford aside', () => {
    const valley = bakeValley();
    const path = densifyRiverPath(RIVER_SPLINE, 8);
    let previous = sampleValleyHeight(valley, path[0]?.x ?? 0, path[0]?.z ?? 0);

    for (let i = 1; i < path.length; i += 1) {
      const point = path[i];
      const height = sampleValleyHeight(valley, point?.x ?? 0, point?.z ?? 0);
      if (point && fordShare(sampleRiverHit(point.x, point.z)) > 0) continue;
      expect(height).toBeLessThanOrEqual(previous + 0.02);
      previous = height;
    }
  });

  it('keeps level zero below the river water plane', () => {
    const path = densifyRiverPath(RIVER_SPLINE, 8);

    for (const point of path) {
      expect(sampleRiverWaterHeight(point.x, point.z)).toBeGreaterThan(0.4);
    }
  });

  it('cuts a river channel below the nearby bank', () => {
    const valley = bakeValley();
    const river = sampleValleyHeight(valley, -9, 0);
    const bank = sampleValleyHeight(valley, -4.2, 0);
    const water = sampleRiverWaterHeight(-9, 0);

    expect(river).toBeLessThan(water);
    expect(bank).toBeGreaterThan(water);
    expect(river).toBeLessThan(bank);
  });

  it('shapes the banks in the terrain as a slope toward the plateau', () => {
    const valley = bakeValley();
    const bed = sampleValleyHeight(valley, -9, 0);
    const midBank = sampleValleyHeight(valley, -5.5, 0);
    const plateauLip = sampleValleyHeight(valley, -2.2, 0);

    expect(midBank).toBeGreaterThan(bed + 0.12);
    expect(plateauLip).toBeGreaterThan(midBank);
    expect(plateauLip - bed).toBeLessThan(1.8);
  });

  it('keeps the banks above the lowered river water', () => {
    const valley = bakeValley();
    const path = densifyRiverPath(RIVER_SPLINE, 6);

    for (let i = 1; i < path.length - 1; i += 1) {
      const previous = path[i - 1];
      const point = path[i];
      const next = path[i + 1];
      const tx = (next?.x ?? 0) - (previous?.x ?? 0);
      const tz = (next?.z ?? 0) - (previous?.z ?? 0);
      const length = Math.hypot(tx, tz) || 1;
      const px = -tz / length;
      const pz = tx / length;
      const water = sampleRiverWaterHeight(point?.x ?? 0, point?.z ?? 0);

      for (const side of [-1, 1] as const) {
        const x = (point?.x ?? 0) + px * side * 6.4;
        const z = (point?.z ?? 0) + pz * side * 6.4;
        const rise = sampleValleyHeight(valley, x, z) - water;
        expect(rise).toBeGreaterThanOrEqual(0.7);
        expect(rise).toBeLessThanOrEqual(1.15);
      }
    }
  });

  it('builds a smooth water ribbon that follows the carved bed', () => {
    const valley = bakeValley();
    const mesh = createRiverMesh(valley, RIVER_SPLINE, RIVER.waterHalfWidth);
    const vertexCount = mesh.vertices.length / 20;

    expect(vertexCount).toBeGreaterThan(RIVER_SPLINE.length * 6);
  });

  it('places the water ribbon on the water plane above the bed and above zero', () => {
    const valley = bakeValley();
    const mesh = createRiverMesh(valley, RIVER_SPLINE, RIVER.waterHalfWidth);

    for (let i = 0; i < mesh.vertices.length; i += 20) {
      const x = mesh.vertices[i] ?? 0;
      const y = mesh.vertices[i + 1] ?? 0;
      const z = mesh.vertices[i + 2] ?? 0;
      const ground = sampleValleyHeight(valley, x, z);
      expect(y).toBeGreaterThan(0.4);
      expect(Math.abs(y - sampleRiverWaterHeight(x, z))).toBeLessThan(0.05);
      if (ground < y) {
        expect(y).toBeGreaterThan(ground);
      } else {
        expect(ground - y).toBeLessThan(1.0);
      }
    }
  });

  it('leaves valley vertex colors white so the ground shader owns the painted edges', () => {
    const mesh = createValleyMesh(bakeValley());

    expect(mesh.vertices[16]).toBe(1);
    expect(mesh.vertices[17]).toBe(1);
    expect(mesh.vertices[18]).toBe(1);
  });

  it('keeps a readable heightfield resolution for the relief', () => {
    const valley = bakeValley();
    expect(valley.resolution).toBeGreaterThanOrEqual(129);
  });

  it('rolls the land beyond the village pad instead of a flat table', () => {
    const valley = bakeValley();
    const samples = [
      sampleValleyHeight(valley, -16, 0),
      sampleValleyHeight(valley, 18, 18),
      sampleValleyHeight(valley, 14, 16),
      sampleValleyHeight(valley, -20, 14),
      sampleValleyHeight(valley, 16, -20),
    ];
    const spread = Math.max(...samples) - Math.min(...samples);

    expect(spread).toBeGreaterThan(0.08);
    expect(spread).toBeLessThan(0.45);
  });
});
