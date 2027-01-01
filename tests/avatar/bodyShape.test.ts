import { World, type Mesh } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { outfitsOf, wornAs } from '../../src/avatar/outfit';
import { BODY_FORMS, FORMS, PLAIN_SHAPE, type FormDeltas, type Shape } from '../../src/avatar/shape';
import { bodyForms } from '../../src/avatar/stage/bodyForms';
import { rehearsalFace } from '../../src/avatar/stage/rehearsalFace';
import { BodyShapeComponent, followSkin, gripSkin, restPositions, wearShape } from '../../src/mocup/blockout/bodyShape';
import { INHABITANT_BODIES } from '../../src/mocup/layout';
import { BODIES, readBody } from '../bodyFixtures';

const meshOf = (vertices: Float32Array) => ({ vertices }) as unknown as Mesh;
const heavy: Shape = { ...PLAIN_SHAPE, build: 1 };

function dressed(deltas: FormDeltas, skin: Mesh, cloth: Mesh) {
  const world = new World();
  const entity = world.createEntity();
  world.addComponent(entity, new BodyShapeComponent(deltas, [skin], [cloth], { updateMesh: () => undefined }));
  return { world, entity };
}

describe('the forms of a body', () => {
  it.each(BODIES)('changes %s by a few centimetres at most, and never its feet or hands', (name) => {
    const body = readBody(name);
    const forms = bodyForms(name, body);
    for (const form of BODY_FORMS) expect(forms.has(form), form).toBe(true);
    for (const [form, deltas] of forms) {
      let most = 0;
      for (let vertex = 0; vertex < body.vertexCount; vertex += 1) {
        const move = Math.hypot(...deltas.subarray(vertex * 3, vertex * 3 + 3));
        most = Math.max(most, move);
        if (body.vertices[vertex * 20 + 1]! < 0.04 || Math.abs(body.vertices[vertex * 20]!) > 0.72) expect(move, form).toBeLessThan(0.002);
      }
      expect(most, form).toBeGreaterThan(0.005);
      expect(most, form).toBeLessThan(0.045);
    }
  });

  it('has every form on the adults, and keeps their eyes in place', () => {
    for (const name of ['corps-f-nu', 'corps-h-nu']) {
      const body = rehearsalFace(name, readBody(name));
      const forms = bodyForms(name, body);
      expect([...forms.keys()].sort()).toEqual([...FORMS].sort());
      const eyes = body.jointIndices.flatMap((node, joint) => (/Eye$/.test(body.nodes[node]!.name) ? [joint] : []));
      const skin = new DataView(body.skinVertexData);
      for (let vertex = 0; vertex < body.vertexCount; vertex += 1) {
        if (!eyes.includes(skin.getUint32(vertex * 32, true))) continue;
        for (const deltas of forms.values()) expect(Math.hypot(...deltas.subarray(vertex * 3, vertex * 3 + 3))).toBe(0);
      }
    }
  });

  it('does not open the skin at the seams', () => {
    const body = readBody('corps-f-adulte');
    const deltas = bodyForms('corps-f-adulte', body).get('build')!;
    const places = new Map<string, number>();
    for (let vertex = 0; vertex < body.vertexCount; vertex += 1) {
      const key = [0, 1, 2].map((axis) => body.vertices[vertex * 20 + axis]!.toFixed(5)).join();
      const twin = places.get(key);
      if (twin === undefined) places.set(key, vertex);
      else for (let axis = 0; axis < 3; axis += 1) expect(deltas[vertex * 3 + axis]).toBeCloseTo(deltas[twin * 3 + axis]!, 2);
    }
  });
});

describe('the clothes on a shaped body', () => {
  it('keeps the cut of a garment, and only adds what the skin moved', () => {
    const skin = Float32Array.from([0, 0, 0, 1, 0, 0]);
    const grip = gripSkin(Float32Array.from([0, 0, 0.1]), skin);
    expect(followSkin(grip, new Float32Array(6))).toEqual(new Float32Array(3));
    const moved = followSkin(grip, Float32Array.from([0, 0, 1, 0, 0, 0]));
    expect(moved[2]).toBeGreaterThan(0.85);
    expect(moved[2]).toBeLessThanOrEqual(1);
  });

  it('pushes the coat out with the body, and gives both back at rest', () => {
    const body = readBody('corps-f-adulte');
    const coat = readBody('tenue-peau-f-adulte');
    const skin = meshOf(body.vertices.slice());
    const cloth = meshOf(coat.vertices.slice());
    const { world, entity } = dressed(bodyForms('corps-f-adulte', body), skin, cloth);
    wearShape(world, entity, heavy);
    const pushed = restPositions(cloth.vertices);
    const start = restPositions(coat.vertices);
    let most = 0;
    for (let at = 0; at < start.length; at += 3) most = Math.max(most, Math.hypot(pushed[at]! - start[at]!, pushed[at + 2]! - start[at + 2]!));
    expect(most).toBeGreaterThan(0.012);
    wearShape(world, entity, PLAIN_SHAPE);
    expect(cloth.vertices).toEqual(coat.vertices);
    expect(skin.vertices).toEqual(body.vertices);
  });

  it('moves the hair put on afterwards too, even when the shape stays the same', () => {
    const body = readBody('corps-h-nu');
    const pieces = readBody('coiffures-h-adulte');
    const full: Shape = { ...PLAIN_SHAPE, cheeks: 1, jaw: 1 };
    const { world, entity } = dressed(bodyForms('corps-h-nu', body), meshOf(body.vertices.slice()), meshOf(new Float32Array(20)));
    wearShape(world, entity, full);
    const hair = meshOf(pieces.vertices.slice());
    world.getComponent(entity, BodyShapeComponent)!.follow(hair);
    wearShape(world, entity, full);
    expect(hair.vertices).not.toEqual(pieces.vertices);
    wearShape(world, entity, PLAIN_SHAPE);
    expect(hair.vertices).toEqual(pieces.vertices);
  });

  it('fits a shared garment again for the body that wears it', () => {
    const deltas: FormDeltas = new Map([['build', Float32Array.from([0, 0, 1])]]);
    const cloth = meshOf(new Float32Array(20));
    const one = dressed(deltas, meshOf(new Float32Array(20)), cloth);
    const other = dressed(deltas, meshOf(new Float32Array(20)), cloth);
    wearShape(one.world, one.entity, heavy);
    expect(cloth.vertices[2]).toBe(1);
    wearShape(other.world, other.entity, PLAIN_SHAPE);
    expect(cloth.vertices[2]).toBe(0);
    wearShape(one.world, one.entity, heavy);
    expect(cloth.vertices[2]).toBe(1);
  });
});

describe('the outfits', () => {
  it('only offers what is cut for the body', () => {
    expect(outfitsOf('corps-f-adulte')).toContain('travel');
    expect(outfitsOf('corps-f-ancienne')).not.toContain('travel');
    expect(outfitsOf('corps-h-enfant')).toEqual(['bare', 'winter']);
  });

  it('never dresses a body in something it does not have', () => {
    expect(wornAs('corps-f-adulte', 'travel')).toEqual({ body: 'corps-f-passante', dress: 'everyday' });
    expect(wornAs('corps-awa', 'travel')).toEqual({ body: 'corps-awa', dress: 'travel' });
    for (const body of INHABITANT_BODIES) expect(wornAs(body, 'bare')).toEqual({ body, dress: 'everyday' });
    expect(wornAs('corps-h-enfant', 'travel')).toEqual({ body: 'corps-h-enfant', dress: 'everyday' });
  });
});
