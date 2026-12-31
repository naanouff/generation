import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSequence, type Vec3 } from '../../src/cinematic/sequence';
import { CINEMATIC_SETS } from '../../src/cinematic/sets';
import { across, mix } from '../../src/cinematic/sets/kit';
import { CREST, riverAxis, riverLevel } from '../../src/cinematic/sets/overlook';

const { island, scenery } = CINEMATIC_SETS.overlook!;
const ground = island!.height;
const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
const shot = parsed.ok ? parsed.sequence.shots.find(({ id }) => id === 'intro-07')! : null!;

/** Le sol ne cache pas ce point à la caméra. */
function seen([eyeX, eyeY, eyeZ]: Vec3, [x, y, z]: Vec3): boolean {
  return Array.from({ length: 200 }, (_, index) => (index + 1) / 201).every((share) => {
    return mix(eyeY, y, share) > ground(mix(eyeX, x, share), mix(eyeZ, z, share));
  });
}

describe('the crest above the Combe', () => {
  it('overlooks a plain that lies far below', () => {
    for (const x of [-20, 0, 20]) {
      expect(ground(x, 3)).toBeGreaterThan(CREST - 0.5);
      expect(ground(x, -40)).toBeLessThan(5);
    }
  });

  it('stops Awa and Tor on the crest, not on the slope', () => {
    expect(shot.set).toBe('overlook');
    for (const { x, z } of [...shot.actors.awa, ...shot.actors.tor]) expect(ground(x, z)).toBeGreaterThan(CREST - 0.3);
  });

  it('reveals the river, from the ford to the falls, once the crane is up', () => {
    const { eye } = shot.camera.at(-1)!;
    for (let x = -34; x <= 40; x += 2) expect(seen(eye, [x, riverLevel(x) + 0.3, riverAxis(x)]), `${x}`).toBe(true);
  });

  it('keeps the near side of the river open to live on, and the woods on the other', () => {
    const trees = scenery!.forest!.filter(({ model }) => model === 'tree' || model === 'fir');
    expect(trees.length).toBeGreaterThan(500);
    for (const { x, z } of trees) expect(Math.abs(across(riverAxis, x, z))).toBeGreaterThan(8);
    expect(trees.filter(({ x, z }) => x < 40 && across(riverAxis, x, z) > 0)).toEqual([]);
  });
});
