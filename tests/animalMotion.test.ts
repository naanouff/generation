import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { archerFacing, hunterSpot } from '../src/gameView/hunterStance';
import type { AnimalKind } from '../src/game/model/animals';
import { animalLook, ANIMAL_URLS, DUCK_HEN_URL } from '../src/mocup/blockout/animalModels';
import {
  animalBodyState,
  ANIMAL_BODIES,
  animalClipPose,
  bodyHeight,
  startMotion,
  stepMotion,
  swimmerRipple,
  type AnimalMotion,
  type AnimalTarget,
} from '../src/mocup/blockout/animalMotion';
import { parseSkinnedGlb } from '../src/mocup/blockout/skinnedGlb';

const HERE: AnimalTarget = { x: 0, z: 0, yaw: 0, gait: 'graze' };
const FRAME = 1 / 60;

function run(motion: AnimalMotion, kind: AnimalKind, target: AnimalTarget, seconds: number, seen?: (next: AnimalMotion) => void) {
  for (let time = 0; time < seconds; time += FRAME) {
    motion = stepMotion(motion, kind, target, FRAME);
    seen?.(motion);
  }
  return motion;
}

describe('animal motion', () => {
  it('runs to a far halt instead of jumping, then stops there', () => {
    const acts = new Set<string>();
    let last = startMotion(HERE);
    const end = run(last, 'deer', { x: 6, z: 0, yaw: 0, gait: 'graze' }, 8, (next) => {
      expect(Math.hypot(next.x - last.x, next.z - last.z)).toBeLessThan(ANIMAL_BODIES.deer.topSpeed * FRAME + 1e-6);
      acts.add(next.act);
      last = next;
    });
    expect(Math.hypot(end.x - 6, end.z)).toBeLessThan(0.15);
    expect(end.speed).toBe(0);
    expect(acts).toContain('run');
  });

  it('turns while it walks: the body always moves the way it faces', () => {
    let last = startMotion(HERE);
    run(last, 'boar', { x: 0, z: -4, yaw: 0, gait: 'graze' }, 6, (next) => {
      const moved = Math.hypot(next.x - last.x, next.z - last.z);
      if (moved > 1e-6) {
        expect((next.x - last.x) / moved).toBeCloseTo(Math.sin(next.yaw), 4);
        expect((next.z - last.z) / moved).toBeCloseTo(Math.cos(next.yaw), 4);
      }
      expect(Math.abs(next.yaw - last.yaw)).toBeLessThan(0.06);
      last = next;
    });
    expect(last.z).toBeLessThan(-3.8);
  });

  it('keeps the feet on the ground: strides follow the distance covered', () => {
    const motion = { ...startMotion(HERE), act: 'walk' as const, speed: 0.3 };
    const { scale, walkStride } = ANIMAL_BODIES.deer;
    expect(animalClipPose(motion, 'deer', false, 1).strideRate).toBeCloseTo(0.3 / (walkStride * scale), 5);
    expect(animalClipPose({ ...motion, speed: 9 }, 'deer', false, 4).strideRate).toBeLessThan(1);
  });

  it('grazes, looks up and grazes again, then sleeps at night', () => {
    const acts: string[] = [];
    let motion = run(startMotion(HERE), 'rabbit', HERE, 20, (next) => {
      if (acts.at(-1) !== next.act) acts.push(next.act);
    });
    expect(acts.slice(0, 4)).toEqual(['stand', 'eat', 'stand', 'eat']);
    motion = run(motion, 'rabbit', { ...HERE, gait: 'sleep' }, 1);
    expect(animalClipPose(motion, 'rabbit', false, 1).layers[0]!.clip).toBe('Dort');
  });

  it('falls on its side once shot, and freezes while the game is paused', () => {
    const start = startMotion(HERE);
    expect(stepMotion(start, 'boar', { ...HERE, gait: 'down' }, 0)).toBe(start);
    const fallen = run(start, 'boar', { ...HERE, gait: 'down' }, 2);
    expect(fallen.roll).toBeCloseTo(Math.PI / 2, 2);
    expect(bodyHeight(fallen, 'boar', 1, 0, null).y).toBeLessThan(0.35);
  });

  it('lets the duck float on deep water and stand where it is shallow', () => {
    const duck = startMotion(HERE);
    expect(bodyHeight(duck, 'duck', 1, 1.6, 2).afloat).toBe(true);
    expect(bodyHeight(duck, 'duck', 1, 1.95, 2).afloat).toBe(false);
    expect(bodyHeight(duck, 'deer', 1, 1.6, 2).afloat).toBe(false);
  });

  it('ripples the river around a duck, and behind it once it swims', () => {
    const resting = startMotion({ ...HERE, x: 2, z: 3 });
    expect(swimmerRipple(resting, 'duck', 1, true).slice(0, 2)).toEqual([2, 3]);
    expect(swimmerRipple(resting, 'duck', 1, true)[3]).toBe(-1);
    expect(swimmerRipple({ ...resting, speed: 0.4, yaw: 1 + Math.PI * 4 }, 'duck', 1, true)[3]).toBeCloseTo(11, 5);
    expect(swimmerRipple(resting, 'duck', 1, false)[2]).toBe(0);
  });

  it('swims a hen among the drakes, built and moved like them', () => {
    expect([0, 1, 2].map((rank) => animalLook('duck', rank))).toEqual(['duck', 'duckHen', 'duck']);
    expect(animalLook('deer', 1)).toBe('deer');
  });

  it.each([...Object.entries(ANIMAL_URLS), ['duck', DUCK_HEN_URL]])('reads the %s with its four clips, its feet where the scene expects them', (kind, url) => {
    const bytes = readFileSync(`public${url}`);
    const parsed = parseSkinnedGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    expect(parsed.clips.map((clip) => clip.name).sort()).toEqual(['Court', 'Dort', 'Mange', 'Marche']);
    expect(-parsed.min[1]).toBeCloseTo(ANIMAL_BODIES[kind as AnimalKind].foot, 2);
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

  it('shows where a walking animal goes, and no path once it has arrived', () => {
    const motion = startMotion({ x: 0, z: 0, yaw: 0, gait: 'graze' });
    const ground = { y: 0, afloat: false };
    expect(animalBodyState('a', 'deer', 1, motion, { x: 3, z: 1 }, ground).goal).toEqual({ x: 3, z: 1 });
    expect(animalBodyState('a', 'deer', 1, motion, { x: 0.1, z: 0 }, ground).goal).toBeNull();
    const boar = animalBodyState('a', 'boar', 1, motion, { x: 0, z: 0 }, ground);
    expect(boar.radius).toBeGreaterThan(animalBodyState('a', 'rabbit', 1, motion, { x: 0, z: 0 }, ground).radius);
  });
});
