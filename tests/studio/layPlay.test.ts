import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSequence } from '../../src/cinematic/sequence';
import { setProps } from '../../src/cinematic/sets';
import { fromLaid, LAID, COMBE } from '../../src/cinematic/sets/combe';
import { closeShare, MODELS, REACH } from '../../src/cinematic/sets/kit';
import { gripAt, LAYS, layAt, layShift } from '../../src/cinematic/stage/layPlay';

const ALL = Object.values(LAYS).flat();
const PLACE = { x: 1.5, z: 5.4, yaw: -2.4 };
const ACTOR = { x: 2, z: 4.4 };
const STEP = 1 / 60;
const FIST = { fingers: [0.9, 0.9, 0.9, 0.9], thumb: 0.9 } as const;
const times = Array.from({ length: 8 * 60 }, (_, index) => index * STEP);

const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
if (!parsed.ok) throw new Error(parsed.error);
const { sets, shots } = parsed.sequence;
const [ninth, tenth] = [shots[8]!, shots[9]!];
const propsOf = (shot: string) => setProps(sets, 'combe').filter((prop) => prop.shot === shot);

describe('laying things on the ground', () => {
  it('ends with each thing exactly at its place, the basket last', () => {
    for (const lay of ALL) {
      const { move, roll } = layShift(lay, lay.down, PLACE, ACTOR);
      for (const value of [...move, roll]) expect(value).toBeCloseTo(0, 6);
    }
    const [basket] = LAYS.Laying_Basket;
    for (const lay of LAYS.Laying_Load) expect(basket.down).toBeGreaterThan(lay.away);
  });

  it('never jumps, and never sinks below the ground', () => {
    for (const lay of ALL) {
      for (const time of times) {
        const [now, next] = [layShift(lay, time, PLACE, ACTOR), layShift(lay, time + STEP, PLACE, ACTOR)];
        expect(Math.hypot(...now.move.map((value, axis) => value - next.move[axis]!))).toBeLessThan(0.03);
        expect(Math.abs(now.roll - next.roll)).toBeLessThan(0.03);
        // Le bout le plus bas d’une chose penchée reste au-dessus de l’herbe.
        expect(now.move[1] - Math.abs(Math.sin(now.roll)) * lay.half).toBeGreaterThan(-1e-6);
      }
    }
  });

  it('lets the hand go only once the thing is down and the fingers are open', () => {
    for (const lay of ALL) {
      expect(lay.release).toBeGreaterThan(lay.down);
      expect(layAt(lay, lay.release + 0.3).gone).toBe(0);
      expect(layAt(lay, lay.away).gone).toBe(1);
    }
  });

  it('opens the thumb first, then one finger after the other', () => {
    const { fingers, thumb } = gripAt(FIST, { release: 1 }, 1.3);
    const opening = [thumb, ...fingers];
    for (let index = 1; index < opening.length; index += 1) expect(opening[index]!).toBeGreaterThan(opening[index - 1]!);
    expect(gripAt(FIST, { release: 1 }, 1)).toEqual({ fingers: [...FIST.fingers], thumb: FIST.thumb });
  });

  it('joins the next shot without a cut', () => {
    expect(tenth.camera[0]!.eye).toEqual(ninth.camera[0]!.eye);
    expect(tenth.camera[0]!.target).toEqual(ninth.camera[0]!.target);
    expect(tenth.camera[0]!.fov).toBe(ninth.camera[0]!.fov);
    const bare = (shot: string) => propsOf(shot).map(({ id: _id, shot: _shot, ...prop }) => prop);
    expect(bare('intro-10')).toEqual(bare('intro-09'));
    for (const lay of ALL) expect(lay.away).toBeLessThan(ninth.duration);
  });

  it('keeps the short grass for the close shot only: from afar, it would draw a disc', () => {
    const [x, z] = [COMBE.scenery!.closeUp!.x, COMBE.scenery!.closeUp!.z];
    const share = ({ eye }: { eye: readonly number[] }): number => closeShare(Math.hypot(eye[0]! - x, eye[1]! - 3.02, eye[2]! - z));
    expect(share(ninth.camera[0]!)).toBe(1);
    expect(share(tenth.camera.at(-1)!)).toBe(0);
  });

  it('grows nothing through the things on the ground', () => {
    expect(LAID.map(({ model, x, z, yaw }) => ({ model: MODELS[model], x, z, yaw })).sort((a, b) => a.model.localeCompare(b.model))).toEqual(
      propsOf('intro-09').map(({ model, x, z, yaw }) => ({ model, x, z, yaw })).sort((a, b) => a.model.localeCompare(b.model))
    );
    const { lawn, daisies, dandelions } = COMBE.scenery!;
    for (const [plants, reach] of [[lawn, REACH.lawn], [daisies, REACH.daisy], [dandelions, REACH.dandelion]] as const) {
      expect(plants!.length).toBeGreaterThan(5);
      for (const { x, z, height } of plants!) expect(fromLaid(x, z)).toBeGreaterThan(height * reach);
    }
  });
});
