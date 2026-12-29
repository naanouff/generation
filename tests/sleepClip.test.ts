import { describe, expect, it } from 'vitest';
import { KNEEL_CLIP, SLEEP_CLIP } from '../src/gameView/inhabitantClip';
import { retargetClip } from '../src/mocup/blockout/retargetIdleClip';
import { bonePosition, groundSleepClip, kneelClip, sitClip } from '../src/mocup/blockout/sleepClip';
import { BODIES, readBank, readBody } from './bodyFixtures';

describe('sleeping on the ground', () => {
  const trades = readBank('anim-metiers');
  const filmed = trades.clips.find((clip) => clip.name === SLEEP_CLIP)!;

  it.each(BODIES)('lays %s flat on the back, resting on the ground', (body) => {
    const { nodes } = readBody(body);
    const clip = groundSleepClip(retargetClip(trades.nodes, filmed, nodes), nodes);
    const at = (bone: string) => bonePosition(nodes, clip, bone);

    for (const bone of ['Head', 'Hips', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftHand', 'RightHand']) {
      expect(at(bone)[1], bone).toBeLessThan(0.45);
      expect(at(bone)[1], bone).toBeGreaterThan(0.02);
    }
    // La tête derrière, les pieds devant, le visage vers le ciel.
    expect(at('Head')[2]).toBeLessThan(at('Hips')[2]! - 0.4);
    expect(at('LeftFoot')[2]).toBeGreaterThan(at('Hips')[2]! + 0.4);
    expect(at('headfront')[1]).toBeGreaterThan(at('Head')[1]! + 0.1);
  });

  it('breathes slowly', () => {
    const { nodes } = readBody('corps-h-adulte');
    const clip = groundSleepClip(retargetClip(trades.nodes, filmed, nodes), nodes);
    expect(Math.max(...clip.samplers.map((sampler) => sampler.input.at(-1)!))).toBeCloseTo(4.5, 3);
  });

  it.each(BODIES)('sits %s up without lifting the hips, knees bent and feet on the ground', (body) => {
    const { nodes } = readBody(body);
    const sleep = groundSleepClip(retargetClip(trades.nodes, filmed, nodes), nodes);
    const sit = sitClip(sleep, nodes);
    const at = (bone: string) => bonePosition(nodes, sit, bone);

    expect([...at('Hips')]).toEqual([...bonePosition(nodes, sleep, 'Hips')]);
    expect(at('Head')[1]).toBeGreaterThan(at('Hips')[1]! + 0.4);
    expect(at('LeftLeg')[1]).toBeGreaterThan(at('LeftFoot')[1]! + 0.15);
    for (const foot of ['LeftFoot', 'RightFoot']) {
      expect(at(foot)[1]).toBeGreaterThan(0);
      expect(at(foot)[1]).toBeLessThan(0.25);
    }
  });

  it('goes through a held kneeling pose, between standing and lying', () => {
    const bank = readBank('anim-banque');
    const kneel = kneelClip(bank.clips.find((clip) => clip.name === 'Pull_Radish')!);
    const hips = bonePosition(bank.nodes, kneel, 'Hips')[1]!;

    expect(kneel.name).toBe(KNEEL_CLIP);
    expect(hips).toBeGreaterThan(0.35);
    expect(hips).toBeLessThan(0.7);
    for (const { output } of kneel.samplers) {
      expect(output.slice(output.length / 2)).toEqual(output.slice(0, output.length / 2));
    }
  });
});
