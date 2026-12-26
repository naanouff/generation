import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collectRiverBankPlants } from '../src/mocup/blockout/riverBankPlants';
import { parseRiverSourceGlb } from '../src/mocup/blockout/hutGlb';
import {
  collectRiverEnds,
  riverEndGroundSink,
  riverEndModel,
} from '../src/mocup/blockout/riverEnds';
import { collectRiverLilies } from '../src/mocup/blockout/riverLilies';
import { collectRiverStones } from '../src/mocup/blockout/riverStones';
import { sampleRiverHit } from '../src/mocup/blockout/valleyElevation';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import valleyWaterGraph from '../public/shader-graphs/ValleyWaterPBR.json';
import { RIVER_SPLINE } from '../src/mocup/layout';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('valley river ends', () => {
  it('maps the stone garden to the source and the grotto to the river end', () => {
    expect(riverEndModel('source').url).toBe('/models/r8-l4-source-jardin.glb');
    expect(riverEndModel('mouth').url).toBe('/models/r8-l5-fin-grotte.glb');
  });

  it('places the stone garden at the river source and the grotto at the river end', () => {
    const ends = collectRiverEnds(bakeValley());
    const source = ends.find((end) => end.kind === 'source');
    const mouth = ends.find((end) => end.kind === 'mouth');
    const start = RIVER_SPLINE[0]!;
    const finish = RIVER_SPLINE[RIVER_SPLINE.length - 1]!;

    expect(ends).toHaveLength(2);
    expect(source).toBeDefined();
    expect(mouth).toBeDefined();
    expect(Math.hypot(source!.x - start.x, source!.z - start.z)).toBeLessThan(2.4);
    expect(Math.hypot(mouth!.x - finish.x, mouth!.z - finish.z)).toBeGreaterThan(2.2);
    expect(Math.hypot(mouth!.x - finish.x, mouth!.z - finish.z)).toBeLessThan(4.2);
    expect(mouth!.z).toBeLessThan(finish.z);
    expect(source!.z).toBeLessThan(mouth!.z);
  });

  it('sinks the grotto deeper than the other river props so the cave floor meets the water', () => {
    expect(riverEndGroundSink('source')).toBeLessThan(0.08);
    expect(riverEndGroundSink('mouth')).toBeGreaterThan(0.22);
    expect(riverEndGroundSink('mouth')).toBeLessThan(0.5);
  });

  it('turns the garden downstream, the grotto mouth upstream, and spans both landmarks across the river', () => {
    const field = bakeValley();
    const ends = collectRiverEnds(field);
    const source = ends.find((end) => end.kind === 'source')!;
    const mouth = ends.find((end) => end.kind === 'mouth')!;
    const start = RIVER_SPLINE[0]!;
    const next = RIVER_SPLINE[1]!;
    const beforeFinish = RIVER_SPLINE[RIVER_SPLINE.length - 2]!;
    const finish = RIVER_SPLINE[RIVER_SPLINE.length - 1]!;
    const sourceDownstream = Math.atan2(next.x - start.x, next.z - start.z);
    const mouthUpstream = Math.atan2(beforeFinish.x - finish.x, beforeFinish.z - finish.z);

    expect(Math.abs(shortestAngle(source.yaw - sourceDownstream))).toBeLessThan(0.35);
    expect(Math.abs(shortestAngle(mouth.yaw - mouthUpstream))).toBeLessThan(0.35);
    expect(source.targetWidth).toBeGreaterThan(11.5);
    expect(mouth.targetWidth).toBeGreaterThan(11.5);
    expect(sampleRiverHit(source.x, source.z).dist).toBeLessThan(1.2);
    expect(sampleRiverHit(mouth.x, mouth.z).dist).toBeLessThan(1.2);
    expect(mouth.z).toBeLessThan(RIVER_SPLINE[RIVER_SPLINE.length - 1]!.z);
    expect(source.y).toBeCloseTo(sampleValleyHeight(field, source.x, source.z), 5);
    expect(mouth.y).toBeCloseTo(sampleValleyHeight(field, mouth.x, mouth.z), 5);
  });

  it('runs the source cascade down the rock channel in steps, into a pool above the river', () => {
    for (const folder of ['documentation/mocup/models', 'public/models']) {
      const bytes = readFileSync(join(ROOT, folder, 'r8-l4-source-jardin.glb'));
      const parsed = parseRiverSourceGlb(
        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
      );
      const garden = parsed.garden;
      const water = parsed.water;
      const gardenWidth = garden.max[0] - garden.min[0];
      const gardenHeight = garden.max[1] - garden.min[1];
      const faces = waterFaces(water.vertices, water.indices);
      const upper = faces.filter((face) => face.y > garden.min[1] + gardenHeight * 0.45);
      const flatLevels = new Set(
        faces.filter((face) => face.ny > 0.95).map((face) => Math.round((face.y - garden.min[1]) / 0.012))
      );
      const steepArea = faces.filter((face) => face.ny < 0.6).reduce((sum, face) => sum + face.area, 0);
      const totalArea = faces.reduce((sum, face) => sum + face.area, 0);
      const vSpan =
        Math.max(...water.uvs.filter((_, index) => index % 2 === 1)) -
        Math.min(...water.uvs.filter((_, index) => index % 2 === 1));

      expect(upper.length).toBeGreaterThan(8);
      expect(Math.max(...upper.map((face) => Math.abs(face.x)))).toBeLessThan(gardenWidth * 0.14);
      expect(flatLevels.size).toBeGreaterThanOrEqual(4);
      expect(steepArea / totalArea).toBeGreaterThan(0.04);
      expect(steepArea / totalArea).toBeLessThan(0.45);
      expect(water.max[1]).toBeGreaterThan(garden.min[1] + gardenHeight * 0.6);
      expect(water.min[1]).toBeGreaterThan(garden.min[1] + gardenHeight * 0.1);
      expect(water.max[2]).toBeGreaterThan(garden.max[2] * 0.25);
      expect(vSpan).toBeGreaterThan(0.8);
      expect(downstreamV(water.vertices, water.vertexCount)).toBeGreaterThan(0.95);
    }

    const graph = valleyWaterGraph as unknown as { nodes: Array<{ type: string }> };
    expect(graph.nodes.some((node) => node.type === 'Time')).toBe(true);
  });

  it('keeps bank plants, lilies and bed stones out of the grotto and the stone garden', () => {
    const field = bakeValley();
    const ends = collectRiverEnds(field);
    const plants = collectRiverBankPlants(field);
    const lilies = collectRiverLilies(field);
    const stones = collectRiverStones(field);

    for (const end of ends) {
      for (const plant of plants) {
        expect(Math.hypot(plant.x - end.x, plant.z - end.z)).toBeGreaterThan(5.4);
      }
      for (const lily of lilies) {
        expect(Math.hypot(lily.x - end.x, lily.z - end.z)).toBeGreaterThan(5.2);
      }
      for (const stone of stones) {
        expect(Math.hypot(stone.x - end.x, stone.z - end.z)).toBeGreaterThan(5.2);
      }
    }
  });
});

function downstreamV(vertices: Float32Array, count: number): number {
  const stride = 20;
  const points = Array.from({ length: count }, (_, i) => ({
    z: vertices[i * stride + 2]!,
    v: vertices[i * stride + 4]!,
  }));
  const meanZ = points.reduce((sum, p) => sum + p.z, 0) / count;
  const meanV = points.reduce((sum, p) => sum + p.v, 0) / count;
  const cov = points.reduce((sum, p) => sum + (p.z - meanZ) * (p.v - meanV), 0);
  const varZ = points.reduce((sum, p) => sum + (p.z - meanZ) ** 2, 0);
  const varV = points.reduce((sum, p) => sum + (p.v - meanV) ** 2, 0);
  return cov / Math.sqrt(varZ * varV);
}

function waterFaces(vertices: Float32Array, indices: Uint32Array) {
  const stride = 20;
  const faces: Array<{ x: number; y: number; ny: number; area: number }> = [];
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * stride, indices[i + 1]! * stride, indices[i + 2]! * stride];
    const e1 = [vertices[b]! - vertices[a]!, vertices[b + 1]! - vertices[a + 1]!, vertices[b + 2]! - vertices[a + 2]!];
    const e2 = [vertices[c]! - vertices[a]!, vertices[c + 1]! - vertices[a + 1]!, vertices[c + 2]! - vertices[a + 2]!];
    const n = [
      e1[1]! * e2[2]! - e1[2]! * e2[1]!,
      e1[2]! * e2[0]! - e1[0]! * e2[2]!,
      e1[0]! * e2[1]! - e1[1]! * e2[0]!,
    ];
    const length = Math.hypot(n[0]!, n[1]!, n[2]!);
    if (length < 1e-12) continue;
    faces.push({
      x: (vertices[a]! + vertices[b]! + vertices[c]!) / 3,
      y: (vertices[a + 1]! + vertices[b + 1]! + vertices[c + 1]!) / 3,
      ny: Math.abs(n[1]!) / length,
      area: length / 2,
    });
  }
  return faces;
}

function shortestAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
