import { vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { fisherSpot, waterFacing } from '../src/gameView/fisherStance';
import { FISH_CLIP } from '../src/gameView/inhabitantClip';
import { CAMP_POINTS } from '../src/game/model/campPreset';
import { fishClip, ROD_LIFT_DEGREES } from '../src/mocup/blockout/fishClip';
import { MALE_IDLE_CLIP } from '../src/mocup/blockout/inhabitantModels';
import { retargetIdleClip } from '../src/mocup/blockout/retargetIdleClip';
import type { SkinnedGlbClip } from '../src/mocup/blockout/skinnedGlb';
import { bonePosition } from '../src/mocup/blockout/sleepClip';
import { RIVER } from '../src/mocup/layout';
import { TOOL_GRIPS } from '../src/mocup/blockout/toolModels';
import { BODIES, readBody } from './bodyFixtures';

const man = readBody('corps-h-adulte');
const filmed = man.clips.find((clip) => clip.name === MALE_IDLE_CLIP)!;

describe('fishing with a rod', () => {
  it.each(BODIES.slice(0, 4))('has %s hold the rod up in front, at the angle where the line falls straight', (body) => {
    const { nodes } = readBody(body);
    const clip = fishClip(retargetIdleClip(man.nodes, filmed, nodes), nodes);
    expect(clip.name).toBe(FISH_CLIP);
    const wrist = bonePosition(nodes, clip, 'RightHand');
    const hips = bonePosition(nodes, clip, 'Hips');
    expect(wrist[1]).toBeGreaterThan(hips[1]!);
    expect(wrist[2]).toBeGreaterThan(hips[2]! + 0.15);
    const pole = rodDirection(nodes, clip);
    expect((Math.asin(pole[1]!) * 180) / Math.PI).toBeCloseTo(ROD_LIFT_DEGREES, 0);
    expect(pole[2]).toBeGreaterThan(0.8);
  });

  it('strikes once a loop, and ends as it began', () => {
    const clip = fishClip(filmed, man.nodes);
    const hand = man.nodes.findIndex((node) => node.name === 'RightHand');
    const { output, input } = clip.samplers[clip.channels.filter((channel) => channel.targetNodeIndex === hand).at(-1)!.samplerIndex]!;
    expect(output.length).toBe(input.length * 4);
    const turnAt = (key: number) => Math.abs([0, 1, 2, 3].reduce((sum, axis) => sum + output[axis]! * output[key * 4 + axis]!, 0));
    expect(turnAt(input.length - 1)).toBeGreaterThan(0.98);
    const lift = Array.from(input, (_, key) => turnAt(key));
    expect(Math.min(...lift)).toBeLessThan(0.995);
  });

  it('lines the anglers up along the bank, each facing the water', () => {
    const post = CAMP_POINTS.posts.fishing;
    const spots = [0, 1, 2].map((slot) => fisherSpot(post.x, post.z, slot));
    for (const [index, spot] of spots.entries()) {
      const water = waterFacing(spot);
      const reach = Math.hypot(water.x - spot.x, water.z - spot.z);
      expect(reach).toBeGreaterThan(RIVER.waterHalfWidth);
      expect(reach).toBeLessThan(RIVER.waterHalfWidth + 2);
      for (const other of spots.slice(index + 1)) expect(Math.hypot(other.x - spot.x, other.z - spot.z)).toBeGreaterThan(1);
    }
  });
});

/** Où pointe la canne sur la première image, dans le repère du corps. */
function rodDirection(nodes: typeof man.nodes, clip: SkinnedGlbClip): vec3 {
  const probe = nodes.map((node) => ({ ...node, children: [...node.children] }));
  const hand = probe.findIndex((node) => node.name === 'RightHand');
  const up = vec3.transformQuat(vec3.create(), [0, 1, 0], TOOL_GRIPS.rod.rotation);
  probe[hand]!.children.push(probe.length);
  probe.push({ name: 'tip', children: [], translation: [up[0]!, up[1]!, up[2]!], rotation: [0, 0, 0, 1], scale: [1, 1, 1] });
  const from = bonePosition(probe, clip, 'RightHand');
  return vec3.normalize(vec3.create(), vec3.subtract(vec3.create(), bonePosition(probe, clip, 'tip'), from));
}
