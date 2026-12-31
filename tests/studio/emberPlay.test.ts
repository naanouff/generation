import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sunDirection } from '../../src/cinematic/ambiance';
import { parseSequence } from '../../src/cinematic/sequence';
import { BLOWS, blowPlay, feedPlay } from '../../src/cinematic/stage/emberPlay';

function fifthShot() {
  const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.sequence.shots[4]!;
}

describe('feeding the ember', () => {
  it('breathes in before each blow, then leans over the basket', () => {
    for (const { from, to } of BLOWS) {
      expect(blowPlay((from + to) / 2).lean).toBeGreaterThan(blowPlay(from - 0.3).lean + 0.1);
    }
  });

  it('moves both bodies without a jump', () => {
    for (let time = 1 / 60; time < 8; time += 1 / 60) {
      expect(Math.abs(blowPlay(time).lean - blowPlay(time - 1 / 60).lean), `${time}`).toBeLessThan(0.03);
      expect(Math.abs(feedPlay(time).reach - feedPlay(time - 1 / 60).reach), `${time}`).toBeLessThan(0.08);
    }
  });

  it('drops each twig over the ember, and takes the next one from the bundle', () => {
    const frames = Array.from({ length: 480 }, (_, index) => feedPlay(index / 60));
    const changes = frames.flatMap(({ holds, reach }, index) => (index > 0 && frames[index - 1]!.holds !== holds ? [{ holds, reach }] : []));
    expect(changes.map(({ holds }) => holds)).toEqual([false, true, false, true]);
    for (const { holds, reach } of changes) expect(reach).toBeCloseTo(holds ? 0 : 1, 5);
  });

  it('only revives the ember with the last blow', () => {
    const { fire } = fifthShot();
    const last = BLOWS.at(-1)!;
    for (const { t, strength } of fire) if (t <= last.from) expect(strength).toBeLessThan(0.3);
    expect(fire.at(-1)!.strength).toBe(1);
  });

  it('keeps the setting sun in the picture, above the ground', () => {
    const { camera: [first], ambiance } = fifthShot();
    const sun = sunDirection(ambiance.hour);
    const ahead = first!.target.map((value, axis) => value - first!.eye[axis]!);
    const cosine = ahead.reduce((sum, value, axis) => sum + value * sun[axis]!, 0) / Math.hypot(...ahead);
    expect(sun[1]).toBeGreaterThan(0);
    expect(cosine).toBeGreaterThan(Math.cos((20 * Math.PI) / 180));
  });
});
