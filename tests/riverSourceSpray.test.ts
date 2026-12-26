import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseRiverSourceGlb } from '../src/mocup/blockout/hutGlb';
import { collectRiverEnds } from '../src/mocup/blockout/riverEnds';
import {
  riverSourceSprayGraph,
  riverSourceSprayPositions,
} from '../src/mocup/blockout/riverSourceSpray';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function sourceWater() {
  const bytes = readFileSync(join(ROOT, 'public/models/r8-l4-source-jardin.glb'));
  return parseRiverSourceGlb(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  );
}

describe('river source spray', () => {
  it('puts a spray emitter at the foot of each cascade fall, on the source garden', () => {
    const parsed = sourceWater();
    const source = collectRiverEnds(bakeValley()).find((end) => end.kind === 'source')!;
    const scale = source.targetWidth / (parsed.garden.max[0] - parsed.garden.min[0]);
    const pose = {
      x: source.x,
      y: source.y - parsed.garden.min[1] * scale,
      z: source.z,
      yaw: source.yaw,
      scale,
    };
    const points = riverSourceSprayPositions(parsed.water, pose);
    const heights = points.map((point) => point.y);

    expect(points.length).toBeGreaterThanOrEqual(4);
    expect(points.length).toBeLessThanOrEqual(8);
    for (const point of points) {
      expect(Math.hypot(point.x - source.x, point.z - source.z)).toBeLessThan(source.targetWidth / 2);
      expect(point.y).toBeGreaterThan(source.y);
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(1.2);
  });

  it('throws short white droplets up that fall back onto the water', () => {
    const graph = riverSourceSprayGraph();
    const emit = graph.nodes.find((node) => node.type === 'EmitPoint')!;
    const gravity = graph.nodes.find((node) => node.type === 'ForceGravity')!;

    expect(emit.properties!.speed).toBeGreaterThan(0);
    expect(emit.properties!.life).toBeLessThan(1.5);
    expect(emit.properties!.colorR).toBeGreaterThan(0.85);
    expect(emit.properties!.colorB).toBeGreaterThan(0.9);
    expect(gravity.properties!.gravity).toBeLessThan(0);
  });
});
