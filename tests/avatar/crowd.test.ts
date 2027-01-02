import type { Mesh } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { CAST } from '../../src/avatar/avatar';
import { buildOf, BUILDS, hideOf } from '../../src/avatar/build';
import { FORMS, PLAIN_SHAPE } from '../../src/avatar/shape';
import { bodyForms } from '../../src/avatar/stage/bodyForms';
import { markIrises } from '../../src/mocup/blockout/irises';
import { createTailor } from '../../src/mocup/blockout/tailor';
import { readBody, SHOWN_BODIES } from '../bodyFixtures';

const awa = { id: 'awa', parents: null };
const tor = { id: 'tor', parents: null };
const strangers = Array.from({ length: 200 }, (_, index) => ({ id: `visitor:${index}`, parents: null }));

describe('the builds and clothes of the inhabitants', () => {
  it('shares a short list of builds among all, each within bounds', () => {
    for (const build of BUILDS) for (const form of FORMS) expect(Math.abs(build[form])).toBeLessThanOrEqual(1);
    expect(new Set(strangers.map((one) => buildOf(one, strangers, 3))).size).toBe(BUILDS.length);
    expect(buildOf(awa, [awa, tor], 3)).toBe(CAST.get('awa')!.shape);
  });

  it('gives a person the same build and hide each time, and often the build of a parent', () => {
    const mother = strangers.find((one) => buildOf(one, strangers, 3) === BUILDS[2])!;
    const father = strangers.find((one) => buildOf(one, strangers, 3) === BUILDS[7])!;
    const children = Array.from({ length: 200 }, (_, index) => ({ id: `born:${index}`, parents: { mother: mother.id, father: father.id } }));
    const people = [mother, father, ...children];
    const alike = children.filter((child) => [BUILDS[2], BUILDS[7]].includes(buildOf(child, people, 3)));
    expect(alike.length).toBeGreaterThan(90);
    expect(buildOf(children[0]!, people, 3)).toBe(buildOf(children[0]!, people, 3));
    expect(hideOf(children[0]!, 3)).toEqual(hideOf(children[0]!, 3));
  });

  it('leaves Awa and Tor in the clothes the author painted, and dyes the others', () => {
    expect(hideOf(awa, 3)).toEqual([1, 1, 1]);
    expect(new Set(strangers.map((one) => hideOf(one, 3).join())).size).toBe(200);
  });

  it('never turns the white fur of a collar blue', () => {
    for (const one of strangers) {
      const [r, g, b] = hideOf(one, 3);
      expect(b).toBeLessThanOrEqual(Math.max(r, g));
    }
  });
});

describe('the tailor', () => {
  const body = readBody('corps-f-adulte');
  const coat = readBody('tenue-peau-f-adulte');
  const meshOf = (vertices: Float32Array) => ({ vertices }) as unknown as Mesh;
  const [skin, cloth, both] = [meshOf(body.vertices), meshOf(coat.vertices), meshOf(Float32Array.from([...body.vertices, ...coat.vertices]))];
  let sewn = 0;
  const tailor = createTailor(bodyForms('corps-f-adulte', body), { skins: [skin], silhouettes: new Map([[both, cloth]]) }, (_, vertices) => {
    sewn += 1;
    return meshOf(vertices);
  });

  it('sews each piece once, and gives back the model for a plain build', () => {
    expect(tailor(cloth, PLAIN_SHAPE)).toBe(cloth);
    expect(tailor(cloth, BUILDS[2]!)).toBe(tailor(cloth, BUILDS[2]!));
    expect(sewn).toBe(1);
  });

  it('keeps the outline around the body and the coat it surrounds', () => {
    const outline = tailor(both, BUILDS[2]!).vertices;
    expect(outline.subarray(0, body.vertices.length)).toEqual(tailor(skin, BUILDS[2]!).vertices);
    expect(outline.subarray(body.vertices.length)).toEqual(tailor(cloth, BUILDS[2]!).vertices);
    expect(outline).not.toEqual(both.vertices);
    expect(coat.vertices).toEqual(readBody('tenue-peau-f-adulte').vertices);
  });
});

describe('the marks of the irises', () => {
  it.each(SHOWN_BODIES)('finds two eyes on the face of %s, and nothing else', (name) => {
    const { vertices, indices } = markIrises(name, readBody(name));
    const at = (vertex: number, slot: number): number => vertices[vertex * 20 + slot]!;
    const sides = new Set<number>();
    for (let corner = 0; corner < indices.length; corner += 3) {
      const face = [...indices.subarray(corner, corner + 3)];
      const middle = (slot: number): number => face.reduce((sum, vertex) => sum + at(vertex, slot), 0) / 3;
      if (Math.hypot(middle(17), middle(18)) > 1) continue;
      expect(middle(2)).toBeGreaterThan(0);
      sides.add(Math.sign(middle(0)));
    }
    expect(sides).toEqual(new Set([-1, 1]));
  });
});
