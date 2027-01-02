import { describe, expect, it } from 'vitest';
import { faceMarks, rehearsalFace } from '../../src/avatar/stage/rehearsalFace';
import { checkSharedSkeleton, DETAILED_BODIES, detailedBodyUrl } from '../../src/mocup/blockout/detailedBodies';
import { bareIndices, SLEEVE_DEPTH, sleevelessIndices } from '../../src/mocup/blockout/inhabitantOutfit';
import { campModelUrls } from '../../src/mocup/blockout/modelPrefetch';
import { EYE_BONES, FACE_SHAPES } from '../../src/avatar/face';
import { BODIES, readBody } from '../bodyFixtures';

describe('the two resolutions of a body', () => {
  it('asks for the close version only when there is one', () => {
    expect(detailedBodyUrl('corps-f-adulte', new Set(['corps-f-adulte']))).toBe('/models/gros-plan/corps-f-adulte.glb');
    expect(detailedBodyUrl('corps-h-adulte', new Set(['corps-f-adulte']))).toBeNull();
  });

  it('never makes the game wait for a close version', () => {
    expect(campModelUrls().filter((url) => url.includes('gros-plan'))).toEqual([]);
  });

  it('takes a body with the bones of the game, and eyes at the end', () => {
    const game = readBody('corps-f-adulte');
    expect(() => checkSharedSkeleton('corps-f-adulte', game, rehearsalFace('corps-f-adulte', game))).not.toThrow();
  });

  it('takes a body without eye bones when only the rehearsal face has them', () => {
    const game = readBody('corps-f-adulte');
    expect(() => checkSharedSkeleton('corps-f-adulte', rehearsalFace('corps-f-adulte', game), game)).not.toThrow();
  });

  it('refuses a body whose bones are in another order, and names the first one', () => {
    const game = readBody('corps-f-adulte');
    const jointIndices = [...game.jointIndices];
    [jointIndices[3], jointIndices[4]] = [jointIndices[4]!, jointIndices[3]!];
    const wrong = game.nodes[game.jointIndices[3]!]!.name;
    expect(() => checkSharedSkeleton('corps-f-adulte', game, { ...game, jointIndices })).toThrow(wrong);
  });

  it('has a close version of every adult and elder', () => {
    for (const file of ['corps-awa', 'corps-tor', 'corps-f-nu', 'corps-h-nu', 'corps-f-ancienne', 'corps-h-ancien']) expect(detailedBodyUrl(file)).not.toBeNull();
  });

  it('only lists bodies of the game', () => {
    expect([...DETAILED_BODIES].filter((file) => !BODIES.includes(file))).toEqual([]);
  });
});

describe.each([...DETAILED_BODIES])('the game version of %s', (file) => {
  const close = readBody(`gros-plan/${file}`);
  const game = readBody(file);

  it('is light, and has none of what only a close-up shows', () => {
    // Tor et l’ancien ont des cheveux épais et une barbe : autant de triangles qu’un homme du camp avec les mêmes pièces. L’ancienne a sa tresse.
    const most: Partial<Record<string, number>> = { 'corps-tor': 5600, 'corps-h-ancien': 5600, 'corps-f-ancienne': 4400 };
    expect(game.indexCount / 3).toBeLessThanOrEqual(most[file] ?? 4000);
    expect(game.morphs.size).toBe(0);
    expect(game.jointIndices.some((node) => [...EYE_BONES, 'Tail1'].includes(game.nodes[node]!.name as never))).toBe(false);
  });

  it('has the same silhouette as the close version', () => {
    for (const axis of [0, 1, 2]) {
      expect(Math.abs(close.max[axis]! - game.max[axis]!)).toBeLessThan(0.015);
      expect(Math.abs(close.min[axis]! - game.min[axis]!)).toBeLessThan(0.015);
    }
  });
});

describe.each([...DETAILED_BODIES])('the close version of %s', (file) => {
  const close = readBody(`gros-plan/${file}`);
  const game = readBody(file);

  it('keeps the bones of the game, with the eyes then the hair at the end', () => {
    expect(() => checkSharedSkeleton(file, game, close)).not.toThrow();
    const added = close.jointIndices.slice(game.jointIndices.length).map((node) => close.nodes[node]!.name);
    expect(added.slice(0, 2)).toEqual([...EYE_BONES]);
    expect(added.slice(-2)).toEqual(['Jaw', 'Tongue']);
    expect(added.slice(2, -2).every((name) => /^Tail\d$/.test(name))).toBe(true);
  });

  it('shows its two eyes to the studio, whatever stands near them', () => {
    const { eyes } = faceMarks(file, close)!;
    expect(eyes.map(({ bone }) => bone).sort()).toEqual([...EYE_BONES].sort());
    for (const { middle } of eyes) expect(Math.abs(middle[0])).toBeGreaterThan(0.04);
  });

  it('keeps the root of the neck whole inside an open collar', () => {
    const middle = (indices: Uint32Array, corner: number, axis: number) =>
      [0, 1, 2].reduce((sum, next) => sum + close.vertices[indices[corner + next]! * 20 + axis]!, 0) / 3;
    const neckFaces = (indices: Uint32Array) => {
      let count = 0;
      for (let corner = 0; corner < indices.length; corner += 3) {
        if (middle(indices, corner, 1) > 1.46 && Math.abs(middle(indices, corner, 0)) < 0.09 && middle(indices, corner, 2) > -0.04) count += 1;
      }
      return count;
    };
    expect(neckFaces(bareIndices(close))).toBe(neckFaces(Uint32Array.from(close.indices)));
  });

  it('keeps the back of the shoulders under the coat', () => {
    const indices = bareIndices(close);
    for (const vertex of indices) {
      const [x, y, z] = [0, 1, 2].map((axis) => close.vertices[vertex * 20 + axis]!);
      if (z! < -0.05 && y! < 1.43 && Math.abs(x!) < 0.3) expect(Math.abs(x!)).toBeLessThan(0.1);
    }
  });

  /** Où est un os au repos. */
  const rest = (name: string) => {
    const joint = close.jointIndices.findIndex((node) => close.nodes[node]!.name === name);
    const bind = close.inverseBindMatrices.subarray(joint * 16, joint * 16 + 16);
    return [0, 1, 2].map((axis) => -[0, 1, 2].reduce((sum, row) => sum + bind[axis * 4 + row]! * bind[12 + row]!, 0) / Math.hypot(...bind.subarray(0, 3)) ** 2);
  };

  it('folds each finger with its own bones', () => {
    const skin = new DataView(close.skinVertexData);
    for (const finger of ['Index', 'Middle', 'Ring', 'Pinky']) {
      const [x, , z] = rest(`LeftHand${finger}2`);
      let held = 0;
      let across = 0;
      for (let vertex = 0; vertex < close.vertexCount; vertex += 1) {
        for (let slot = 0; slot < 4; slot += 1) {
          const at = vertex * 32 + slot * 4;
          if (close.nodes[close.jointIndices[skin.getUint32(at, true)]!]!.name !== `LeftHand${finger}2`) continue;
          held += skin.getFloat32(at + 16, true);
          across += skin.getFloat32(at + 16, true) * close.vertices[vertex * 20 + 2]!;
        }
      }
      expect(held, finger).toBeGreaterThan(5);
      expect(Math.abs(across / held - z!), `${finger} ${x}`).toBeLessThan(0.02);
    }
  });

  it('goes on with the skin of the wrist inside a wide sleeve', () => {
    const farthestIn = (indices: Uint32Array) =>
      indices.reduce((least, vertex) => {
        const [x, y] = [Math.abs(close.vertices[vertex * 20]!), close.vertices[vertex * 20 + 1]!];
        return y < 1.46 && x > 0.35 ? Math.min(least, x) : least;
      }, Infinity);
    const wrist = rest('LeftHand')[0]!;
    expect(farthestIn(bareIndices(close, SLEEVE_DEPTH))).toBeLessThan(wrist - 0.12);
    expect(farthestIn(bareIndices(close, SLEEVE_DEPTH))).toBeLessThan(farthestIn(bareIndices(close)));
  });

  it('plays the eight shapes of a face', () => {
    expect([...close.morphs.keys()].sort()).toEqual([...FACE_SHAPES].sort());
    for (const [shape, moves] of close.morphs) {
      const farthest = moves.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
      expect(farthest, shape).toBeGreaterThan(0.005);
      expect(farthest, shape).toBeLessThan(0.08);
    }
  });

  it('opens the mouth without moving the body', () => {
    const jaw = close.jointIndices.findIndex((node) => close.nodes[node]!.name === 'Jaw');
    const skin = new DataView(close.skinVertexData);
    const held = Array.from({ length: close.vertexCount }, (_, vertex) => vertex).filter((vertex) =>
      [0, 4, 8, 12].some((slot) => skin.getUint32(vertex * 32 + slot, true) === jaw && skin.getFloat32(vertex * 32 + 16 + slot, true) > 0.01)
    );
    expect(held.length).toBeGreaterThan(1000);
    const heights = held.map((vertex) => close.vertices[vertex * 20 + 1]!);
    expect(Math.min(...heights)).toBeGreaterThan(1.45);
    expect(Math.max(...heights)).toBeLessThan(1.68);
  });

  it.runIf(['corps-awa', 'corps-f-ancienne'].includes(file))('keeps the whole ponytail or braid in sight over every outfit', () => {
    const skin = new DataView(close.skinVertexData);
    const tail = (vertex: number) => {
      let share = 0;
      for (let slot = 0; slot < 4; slot += 1) {
        const at = vertex * 32 + slot * 4;
        if (/^Tail/.test(close.nodes[close.jointIndices[skin.getUint32(at, true)]!]!.name)) share += skin.getFloat32(at + 16, true);
      }
      return share > 0.5;
    };
    const count = (indices: Uint32Array) => indices.filter((vertex) => tail(vertex)).length;
    const all = count(Uint32Array.from(close.indices));
    expect(all).toBeGreaterThan(1000);
    expect(count(bareIndices(close))).toBe(all);
    expect(count(sleevelessIndices(close, readBody('tenue-ete-f-adulte')))).toBe(all);
  });

  it('hides the skin under the straps of the summer tunic, but not the shoulder beside them', () => {
    const tunic = readBody(['corps-awa', 'corps-f-nu', 'corps-f-ancienne'].includes(file) ? 'tenue-ete-f-adulte' : 'tenue-ete-h-adulte');
    const seen = new Set(sleevelessIndices(close, tunic));
    const shoulder = (from: number, to: number) =>
      [...new Set(close.indices)].filter((vertex) => {
        const [x, y] = [Math.abs(close.vertices[vertex * 20]!), close.vertices[vertex * 20 + 1]!];
        return x > from && x < to && y > 1.42 && y < 1.5;
      });
    const strap = shoulder(0.15, 0.19);
    expect(strap.filter((vertex) => !seen.has(vertex)).length).toBeGreaterThan(strap.length / 5);
    const beside = shoulder(0.27, 0.4);
    expect(beside.every((vertex) => seen.has(vertex))).toBe(true);
  });

  it('shines on the eyes only', () => {
    const dull = (body: typeof close) => Array.from({ length: body.vertexCount }, (_, vertex) => body.vertices[vertex * 20 + 16]!);
    expect(dull(readBody('corps-f-adulte')).every((value) => value === 1)).toBe(true);
    const shining = dull(close).flatMap((value, vertex) => (value < 1 ? [close.vertices[vertex * 20 + 1]!] : []));
    expect(shining.length).toBeGreaterThan(200);
    expect(Math.min(...shining)).toBeGreaterThan(1.63);
    expect(Math.max(...shining)).toBeLessThan(1.76);
  });

  it('stays within the budget and the size of the game body', () => {
    expect(close.indexCount / 3).toBeLessThanOrEqual(34_000);
    expect(Math.abs(close.max[1] - game.max[1])).toBeLessThan(0.05);
    expect(Math.abs(close.max[0] - game.max[0])).toBeLessThan(0.03);
  });
});
