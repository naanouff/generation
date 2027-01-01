import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { evaluateActor } from '../../src/cinematic/evaluate';
import { parseSequence, type Shot } from '../../src/cinematic/sequence';
import { GATHER, gatherPlay } from '../../src/cinematic/stage/gatherPlay';
import { KNEELING, risePlay } from '../../src/cinematic/stage/legPlay';

function shot(id: string): Shot {
  const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.sequence.shots.find((one) => one.id === id)!;
}

function steadily(play: (time: number) => Record<string, number>, lasts: number, most: number): void {
  for (let time = 1 / 60; time < lasts; time += 1 / 60) {
    const [before, after] = [play(time - 1 / 60), play(time)];
    for (const key of Object.keys(after)) expect(Math.abs(after[key]! - before[key]!), `${key} at ${time}`).toBeLessThan(most);
  }
}

describe('the acting of the intro', () => {
  it('carries the ember over the basket before it falls, and brings the stick back empty', () => {
    expect(gatherPlay(GATHER.lifts)).toMatchObject({ carried: 0, fallen: 0 });
    expect(gatherPlay(GATHER.falls)).toMatchObject({ carried: 1, back: 0, fallen: 0 });
    expect(gatherPlay(GATHER.returns)).toMatchObject({ carried: 1, back: 0, fallen: 1 });
    expect(gatherPlay(GATHER.laid)).toMatchObject({ back: 1, dropped: 0 });
    expect(gatherPlay(shot('intro-02').duration)).toMatchObject({ dropped: 1, rest: 1 });
  });

  it('holds the stick still while Awa looks at the empty hides', () => {
    const look = shot('intro-02').faces.awa.find(({ expression }) => expression === 'sad')!;
    for (let time = look.t + 0.1; time < GATHER.lifts; time += 0.1) expect(gatherPlay(time)).toMatchObject({ stir: expect.closeTo(0, 5), carried: 0 });
  });

  it('moves without a jump', () => {
    steadily((time) => { const { stir, carried, back, rest, lean } = gatherPlay(time); return { stir, carried, back, rest, lean }; }, 8, 0.11);
    steadily(risePlay, 2, 0.08);
  });

  it('gets Tor up once Awa stands by him, before the shot ends', () => {
    const { actors, duration } = shot('intro-03');
    const rises = actors.tor.find(({ clip }) => clip === 'Standing_Up')!.t;
    expect(evaluateActor(actors.awa, rises)!.walking).toBe(false);
    expect(risePlay(0)).toMatchObject({ feet: 0, over: 0, up: 0 });
    expect(risePlay(duration - rises)).toMatchObject({ over: 1, up: 1 });
  });

  it('brings Awa closer to Tor while they discover the fish', () => {
    const { actors } = shot('intro-08');
    const away = (time: number): number => {
      const [awa, tor] = [evaluateActor(actors.awa, time)!, evaluateActor(actors.tor, time)!];
      return Math.hypot(awa.x - tor.x, awa.z - tor.z);
    };
    expect(away(11)).toBeLessThan(away(0) - 0.4);
    expect(away(11)).toBeGreaterThan(0.8);
  });

  it('kneels on the ground: no foot hangs in the air', () => {
    for (const { ankle } of [KNEELING.left, KNEELING.right]) expect(ankle[1]).toBeLessThan(0.11);
  });
});
