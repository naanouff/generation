import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { beastAt, type Beast } from '../../src/cinematic/beasts';
import { sequenceDuration } from '../../src/cinematic/evaluate';
import { parseSequence } from '../../src/cinematic/sequence';
import { CINEMATIC_SETS } from '../../src/cinematic/sets';
import { indoors, MODELS } from '../../src/cinematic/sets/kit';
import { MOUNTAIN_CAMP } from '../../src/cinematic/sets/mountainCamp';
import { fromTrail, riverAxis, WILDLIFE as PLAIN } from '../../src/cinematic/sets/overlook';
import { wet, WILDLIFE as RIVERSIDE } from '../../src/cinematic/sets/riverbank';
import { TORRENT_SLOPE } from '../../src/cinematic/sets/torrentSlope';
import { soundSpans } from '../../src/cinematic/sounds';
import { dressOf } from '../../src/cinematic/stage/costumes';

describe('the last hut of the camp', () => {
  const { island, room, scenery } = MOUNTAIN_CAMP;
  const { matter, height, props } = island!;

  it('keeps the snow out of its floor, where Awa starts to walk', () => {
    expect(matter!(5, 5.8, 0)).toEqual({ snow: 0, stone: 0.75, haze: 0 });
    expect(matter!(2.1, 10.4, 0).snow).toBe(1);
    expect(indoors(MOUNTAIN_CAMP, 5, 5.8)).toBe(true);
    expect(Math.abs(height(5, 5.8) - height(room!.x, room!.z))).toBeLessThan(0.05);
  });

  it('holds hides, and a hearth under the last flame', () => {
    const inside = props.filter(({ x, z }) => indoors(MOUNTAIN_CAMP, x, z));
    expect(inside.filter(({ model }) => model === MODELS.deerHide || model === MODELS.aurochsHide).length).toBeGreaterThan(2);
    const [fire] = scenery!.fires!;
    expect(inside.some(({ model, x, z }) => model === MODELS.hearth && x === fire!.x && z === fire!.z)).toBe(true);
  });
});

describe('the rain of shot 4', () => {
  it('bursts on the ground or on the water, never below', () => {
    const { drops } = TORRENT_SLOPE.scenery!.rained!;
    for (const [x, y, z] of drops) expect(y).toBeGreaterThanOrEqual(TORRENT_SLOPE.island!.height(x, z));
  });

  it('only falls on sets that have a place for it', () => {
    expect(Object.values(CINEMATIC_SETS).filter(({ scenery }) => scenery?.rained).map(({ name }) => name)).toEqual(['torrent-slope']);
  });
});

describe('the beasts', () => {
  const during = (beast: Beast, seconds: number) => Array.from({ length: seconds * 4 }, (_, quarter) => beastAt(beast, quarter / 4));

  it('keeps the herds on dry land, off the road', () => {
    for (const beast of PLAIN) {
      for (const { x, z } of during(beast, 10)) {
        expect(z - riverAxis(x), `${beast.animal} ${beast.x}`).toBeGreaterThan(8);
        expect(fromTrail(x, z), `${beast.animal} ${beast.x}`).toBeGreaterThan(2);
      }
    }
  });

  it('keeps the ducks on the water and the hare ashore', () => {
    for (const beast of RIVERSIDE) for (const { x, z } of during(beast, 11)) expect(wet(x, z) > 0.8, beast.animal).toBe(beast.act === 'swim');
  });

  it('reads the same at any time, and runs only during a dash', () => {
    const hare = RIVERSIDE.find(({ animal }) => animal === 'hare')!;
    const [{ t, seconds, ahead }] = hare.dashes! as [{ t: number; seconds: number; ahead: number }];
    expect(beastAt(hare, t - 0.1).clip).toBe('Mange');
    expect(beastAt(hare, t + seconds / 2).clip).toBe('Court');
    const [before, after] = [beastAt(hare, 0), beastAt(hare, 10)];
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeCloseTo(ahead);
  });

  it('has a model for each of them', () => {
    for (const name of ['aurochs', 'cheval', 'biche', 'faon', 'lievre', 'canard', 'cane']) expect(existsSync(`public/models/animal-${name}.glb`), name).toBe(true);
  });
});

describe('the outfit of Tor', () => {
  it('stays the same from the mountain to the river', () => {
    const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
    if (!parsed.ok) throw new Error(parsed.error);
    const shots = parsed.sequence.shots.slice(0, 8).filter(({ actors }) => actors.tor.length > 0);
    const worn = shots.map(({ outfits, ambiance }) => dressOf({ body: 'corps-tor', outfit: outfits?.tor ?? 'bare' }, false, ambiance.season));
    expect(new Set(worn)).toEqual(new Set(['travel']));
  });
});

describe('the music of the intro', () => {
  it('starts with the first image and covers the whole sequence', () => {
    const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
    if (!parsed.ok) throw new Error(parsed.error);
    const music = soundSpans(parsed.sequence).find(({ cue }) => cue.track === 'music')!;
    expect(music.start).toBe(0);
    expect(music.end).toBeGreaterThanOrEqual(sequenceDuration(parsed.sequence));
    expect(existsSync(`public/sounds/${music.cue.file}`)).toBe(true);
  });
});
