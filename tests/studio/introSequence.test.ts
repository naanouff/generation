import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { evaluateActor, sequenceDuration } from '../../src/cinematic/evaluate';
import { ACTOR_IDS, parseSequence, serializeSequence, type Sequence } from '../../src/cinematic/sequence';
import { cinematicSet, setGroundAt, setProps } from '../../src/cinematic/sets';
import { titleAt } from '../../src/cinematic/transitions';
import { bakeValley, sampleValleyHeight } from '../../src/mocup/blockout/valleyHeight';

function intro(): Sequence {
  const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.sequence;
}

describe('intro sequence', () => {
  it('follows the ten shots of the storyboard, fullscreen', () => {
    const sequence = intro();
    expect(sequence.format).toBe('fullscreen');
    expect(sequence.shots.map((shot) => shot.id)).toEqual(
      Array.from({ length: 10 }, (_, index) => `intro-${String(index + 1).padStart(2, '0')}`)
    );
    expect(sequenceDuration(sequence)).toBe(91);
  });

  it('only names sets the stage knows', () => {
    for (const shot of intro().shots) expect(cinematicSet(shot.set), shot.id).not.toBeNull();
  });

  it('gives every shot a camera', () => {
    for (const shot of intro().shots) expect(shot.camera.length, shot.id).toBeGreaterThan(0);
  });

  it('keeps every camera above the ground of its set', () => {
    const valley = bakeValley();
    for (const { id, set, camera } of intro().shots) {
      for (const { eye } of camera) {
        const ground = setGroundAt(cinematicSet(set)!, eye[0], eye[2]) ?? sampleValleyHeight(valley, eye[0], eye[2]);
        expect(eye[1], id).toBeGreaterThan(ground);
      }
    }
  });

  it('plays the face of everyone on screen, except in the shot that only shows feet', () => {
    for (const { id, actors, faces } of intro().shots) {
      for (const actor of ACTOR_IDS) expect(faces[actor].length > 0, `${id}, ${actor}`).toBe(actors[actor].length > 0 && id !== 'intro-06');
    }
  });

  it('never makes an actor look at someone who is not in the shot', () => {
    for (const { id, actors, faces } of intro().shots) {
      const looks = ACTOR_IDS.some((actor) => faces[actor].some(({ gaze }) => gaze === 'partner'));
      if (looks) expect(ACTOR_IDS.every((actor) => actors[actor].length > 0), id).toBe(true);
    }
  });

  it('is black and white but for the tison, whose colour fills the last shot', () => {
    const { shots } = intro();
    for (const { id, look } of shots) {
      expect(look, id).toMatchObject({ saturation: -1 });
      expect(look!.ember, id).toBeGreaterThan(0);
      expect((look!.spread ?? 0) > 0, id).toBe(id === 'intro-10');
    }
  });

  it('shows the title on the last shot only, once the colours are back, and long enough to be read', () => {
    const { shots } = intro();
    expect(shots.filter(({ title }) => title !== undefined).map(({ id }) => id)).toEqual(['intro-10']);
    const last = shots[9]!;
    expect(last.title).toBeGreaterThanOrEqual(last.look!.spread! * 0.8);
    // Les lettres sont pleines 3,4 s après le début du titre : il reste plus de trois secondes pour les lire.
    expect(titleAt(last, last.title! + 3.4 + 3)).toMatchObject({ amount: 1 });
    expect(titleAt(last, last.duration)).toMatchObject({ amount: 0 });
  });

  it('reads the same once saved again by the studio', () => {
    expect(parseSequence(JSON.parse(serializeSequence(intro())))).toEqual({ ok: true, sequence: intro() });
  });

  it('lets Tor steady Awa at the ford, while she keeps both hands on the basket', () => {
    const { actors: { awa, tor }, duration } = intro().shots[3]!;
    const helping = Array.from({ length: duration * 10 }, (_, tenth) => tenth / 10).filter((time) => {
      const [her, him] = [evaluateActor(awa, time)!, evaluateActor(tor, time)!];
      return him.gestures.some(({ clip, weight }) => clip === 'Lending_Hand' && weight === 1) && Math.hypot(her.x - him.x, her.z - him.z) < 1.1;
    });
    expect(helping.length).toBeGreaterThan(12);
    expect(awa.every(({ carry }) => carry === 'basket')).toBe(true);
  });

  it('leaves only a glow in the last hut of the camp once Awa has taken its ember', () => {
    const { doorways } = cinematicSet('mountain-camp')!.scenery!;
    expect(doorways!.map(({ shot }) => shot)).toEqual(['intro-01', 'intro-03']);
    expect(doorways![1]!.width).toBeLessThan(doorways![0]!.width / 4);
  });

  it('hides the plain behind the crest, then reveals it as the camera rises', () => {
    const { camera, set } = intro().shots[6]!;
    const ground = (x: number, z: number): number => setGroundAt(cinematicSet(set)!, x, z)!;
    const ford = [-22, ground(-22, -58.5), -58.5] as const;
    const clear = ([x, y, z]: readonly [number, number, number]): boolean =>
      Array.from({ length: 200 }, (_, step) => step / 200).every((share) => y + (ford[1] + 0.5 - y) * share > ground(x + (ford[0] - x) * share, z + (ford[2] - z) * share));
    expect(clear(camera[0]!.eye)).toBe(false);
    expect(clear(camera.at(-1)!.eye)).toBe(true);
  });

  it('only places models that exist', () => {
    const { shots, sets } = intro();
    for (const { set } of shots) {
      for (const { model } of setProps(sets, set)) expect(existsSync(`public/models/${model}.glb`), model).toBe(true);
    }
  });
});
