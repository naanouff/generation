import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSequence, type Vec3 } from '../../src/cinematic/sequence';
import { CINEMATIC_SETS } from '../../src/cinematic/sets';
import { across, mix } from '../../src/cinematic/sets/kit';
import { CREST, FORD_WALL, fromTrail, riverAxis, riverLevel, RUBBLE, TRAIL } from '../../src/cinematic/sets/overlook';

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

  it('leads a clear trail across the plain, over the ford and into the woods', () => {
    const { eye } = shot.camera.at(-1)!;
    const sides = TRAIL.map(({ x, z }) => across(riverAxis, x, z));
    expect(Math.max(...sides)).toBeGreaterThan(30);
    expect(Math.min(...sides)).toBeLessThan(-60);
    // Jusqu’au bord de l’eau et au-delà : la berge ne cache pas le passage.
    const crossing = TRAIL.filter(({ x, z }) => z < -42 && x > -80);
    for (const { x, z } of crossing) expect(seen(eye, [x, Math.max(ground(x, z), riverLevel(x)) + 0.4, z]), `${x}`).toBe(true);
    for (const { x, z, model } of scenery!.forest!) if (model !== 'boulder') expect(fromTrail(x, z)).toBeGreaterThan(3);
    for (const { x, z } of island!.props) expect(fromTrail(x, z), `${x}, ${z}`).toBeGreaterThan(1);
  });

  it('gives the trail its own fine mesh, laid over the ground, with dark ruts', () => {
    const [road] = scenery!.roads!;
    const { points, asides, height, paint } = road!;
    points.forEach(({ x, z }, index) => {
      const next = points[index + 1];
      if (next) expect(Math.hypot(next.x - x, next.z - z)).toBeLessThan(1);
      if (z < -5) expect(height(x, z, 0)).toBeGreaterThan(ground(x, z) + 0.2);
    });
    const clarity = ([r, g, b]: readonly [number, number, number]): number => 0.3 * r + 0.59 * g + 0.11 * b;
    for (const { x, z } of points.filter((point, index) => index % 40 === 0 && Math.abs(across(riverAxis, point.x, point.z)) > 12)) {
      const shades = asides.filter((aside) => aside > 0).map((aside) => clarity(paint(x, z, aside)));
      expect(Math.max(...shades) - Math.min(...shades), `${x}`).toBeGreaterThan(0.12);
    }
  });

  it('crosses the river on a bank of rubble just above the water, held by big rocks on both sides', () => {
    const { points, height } = scenery!.roads![0]!;
    const wet = points.filter(({ x, z }) => Math.abs(across(riverAxis, x, z)) < 4);
    expect(wet.length).toBeGreaterThan(10);
    for (const { x, z } of wet) {
      expect(height(x, z, 0)).toBeGreaterThan(riverLevel(x) + 0.05);
      expect(height(x, z, 0)).toBeLessThan(riverLevel(x) + 0.6);
    }
    expect(RUBBLE.length).toBeGreaterThan(30);
    for (const { x, z } of RUBBLE) expect(fromTrail(x, z)).toBeLessThan(2.4);
    // En amont et en aval : de quel côté du chemin se tient chaque rocher.
    const upstream = FORD_WALL.filter(({ x, z }) => x > TRAIL.reduce((best, point) => (Math.abs(point.z - z) < Math.abs(best.z - z) ? point : best)).x);
    expect(upstream.length).toBeGreaterThan(2);
    expect(FORD_WALL.length - upstream.length).toBeGreaterThan(2);
    for (const { x, z } of FORD_WALL) expect(fromTrail(x, z)).toBeGreaterThan(2.4);
  });

  it('keeps the near side of the river open to live on, and the woods on the other', () => {
    const trees = scenery!.forest!.filter(({ model }) => model === 'tree' || model === 'fir');
    expect(trees.length).toBeGreaterThan(500);
    for (const { x, z } of trees) expect(Math.abs(across(riverAxis, x, z))).toBeGreaterThan(8);
    expect(trees.filter(({ x, z }) => x < 40 && across(riverAxis, x, z) > 0)).toEqual([]);
  });
});
