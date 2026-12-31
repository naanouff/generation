import { describe, expect, it } from 'vitest';
import { aboveGround, JOINT_CLEARANCE } from '../src/mocup/blockout/aboveGround';
import { retargetClip } from '../src/mocup/blockout/retargetIdleClip';
import { bonePosition } from '../src/mocup/blockout/sleepClip';
import { BODIES, readBank, readBody } from './bodyFixtures';

const CROUCH = 'CrouchLookAroundBow';
const PICK = 'Female_Crouch_Pick_Fruit_Basket_Stand';
const SIT = 'Sit_Cross_Legged_on_Floor';

describe('gestures for the cut scenes', () => {
  const bank = readBank('anim-scenes');

  it('brings the three gestures, body only', () => {
    expect(bank.clips.map(({ name }) => name)).toEqual([CROUCH, PICK, SIT]);
    const animated = bank.clips.flatMap(({ channels }) => channels.map(({ targetNodeIndex }) => bank.nodes[targetNodeIndex]!.name));
    expect(animated.some((name) => /Thumb|Index|Middle|Ring|Pinky/.test(name))).toBe(false);
  });

  it.each(BODIES)('keeps %s above the ground on every frame, and low when it should be', (body) => {
    const { nodes } = readBody(body);
    const lowest = (name: string, bone: string): number => {
      const clip = aboveGround(retargetClip(bank.nodes, bank.clips.find((entry) => entry.name === name)!, nodes), nodes);
      const heights = Array.from(clip.samplers[0]!.input, (_, frame) => bonePosition(nodes, clip, bone, frame)[1]!);
      return Math.min(...heights);
    };
    for (const name of [CROUCH, PICK, SIT]) {
      for (const [bone, height] of JOINT_CLEARANCE) expect(lowest(name, bone), `${name} ${bone}`).toBeGreaterThan(height - 1e-3);
    }
    expect(lowest(SIT, 'Hips')).toBeLessThan(0.25);
    expect(lowest(CROUCH, 'Hips')).toBeLessThan(0.65);
  });

  it('starts and ends standing when picking', () => {
    const { nodes } = readBody('corps-f-adulte');
    const clip = aboveGround(retargetClip(bank.nodes, bank.clips[1]!, nodes), nodes);
    const last = clip.samplers[0]!.input.length - 1;
    for (const frame of [0, last]) expect(bonePosition(nodes, clip, 'Hips', frame)[1]).toBeGreaterThan(0.85);
  });
});

describe('Mixamo gestures for the cut scenes', () => {
  const bank = readBank('anim-mixamo');

  it.each(BODIES)('sits and kneels %s on the ground, head up', (body) => {
    const { nodes } = readBody(body);
    const clipOf = (name: string) => aboveGround(retargetClip(bank.nodes, bank.clips.find((entry) => entry.name === name)!, nodes), nodes);
    const legs = nodes.find(({ name }) => name === 'Hips')!.translation[1];
    for (const [name, hips] of [['Sitting_Idle', 0.35], ['Kneeling', 0.62]] as const) {
      const clip = clipOf(name);
      const low = bonePosition(nodes, clip, 'Hips', 0)[1]!;
      expect(low / legs, name).toBeLessThan(hips);
      expect(bonePosition(nodes, clip, 'Head', 0)[1]!, name).toBeGreaterThan(low + 0.2);
      for (const [bone, height] of JOINT_CLEARANCE) expect(bonePosition(nodes, clip, bone, 0)[1], `${name} ${bone}`).toBeGreaterThan(height - 1e-3);
    }
  });
});
