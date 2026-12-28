import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { archerFacing, hunterSpot } from '../src/gameView/hunterStance';
import { legSwing, startMotion, stepMotion, type AnimalTarget } from '../src/mocup/blockout/animalMotion';
import { parsePartsGlb } from '../src/mocup/blockout/hutGlb';

const HERE: AnimalTarget = { x: 0, z: 0, yaw: 0, gait: 'graze' };

describe('animal motion', () => {
  it('runs to a far target instead of jumping, legs swinging, then stands still', () => {
    let motion = startMotion(HERE);
    const target: AnimalTarget = { x: 6, z: 0, yaw: 0, gait: 'walk' };
    let swung = 0;
    for (let frame = 0; frame < 240; frame += 1) {
      const next = stepMotion(motion, 'deer', target, 10, 1 / 60);
      expect(Math.hypot(next.x - motion.x, next.z - motion.z)).toBeLessThan(0.11);
      swung = Math.max(swung, Math.abs(legSwing(next, 'deer', 'frontL')));
      motion = next;
    }
    expect(motion.x).toBeCloseTo(6, 3);
    expect(swung).toBeGreaterThan(0.3);
    expect(Math.abs(legSwing(motion, 'deer', 'frontL'))).toBeLessThan(0.01);
  });

  it('falls on its side once shot, and freezes while the game is paused', () => {
    let motion = startMotion(HERE);
    expect(stepMotion(motion, 'boar', { ...HERE, gait: 'down' }, 10, 0)).toBe(motion);
    for (let frame = 0; frame < 120; frame += 1) {
      motion = stepMotion(motion, 'boar', { ...HERE, gait: 'down' }, 10, 1 / 60);
    }
    expect(motion.roll).toBeCloseTo(Math.PI / 2, 2);
  });

  it.each(['r8-a1-lapin', 'r8-a2-chevreuil', 'r8-a3-sanglier'])('reads %s as a body, a head and four legs on the ground', (name) => {
    const bytes = readFileSync(`public/models/${name}.glb`);
    const parts = parsePartsGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    expect(parts.map((part) => part.name)).toEqual(['body', 'head', 'frontL', 'frontR', 'hindL', 'hindR']);
    const lowest = Math.min(...parts.map((part) => part.mesh.min[1] + part.pivot[1]));
    expect(Math.abs(lowest)).toBeLessThan(0.03);
  });
});

describe('hunter stance', () => {
  it('stands between the camp and the prey, each hunter on a spot of their own', () => {
    const first = hunterSpot(0, 20, 0);
    expect(first.z).toBeLessThan(20);
    expect(Math.hypot(first.x, first.z - 20)).toBeCloseTo(4, 5);
    const second = hunterSpot(0, 20, 1);
    expect(Math.hypot(second.x - first.x, second.z - first.z)).toBeGreaterThan(1);
  });

  it('turns the left shoulder towards the prey', () => {
    const facing = archerFacing({ x: 0, z: 0 }, { x: 0, z: 5 });
    // Facing −X puts the left arm (+X of the body) towards +Z.
    expect(facing.x).toBeCloseTo(-5, 5);
    expect(facing.z).toBeCloseTo(0, 5);
  });
});
