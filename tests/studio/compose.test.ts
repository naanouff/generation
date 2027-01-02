import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addProp, movedBy, removeProp, resetSet, updateProp } from '../../src/cinematic/compose';
import { boxEdges, pickBox, type PropBox } from '../../src/cinematic/pickBox';
import { parseSequence, serializeSequence } from '../../src/cinematic/sequence';
import { catalogWith, MODEL_CATALOG, modelNameOf } from '../../src/cinematic/modelCatalog';
import { CINEMATIC_SETS, cinematicSet, setProps } from '../../src/cinematic/sets';
import { sequenceFixture } from './sequenceFixture';

const HUT = { model: 'r8-h1-hutte-gauche', x: 1, z: 2, yaw: 0, height: 2.6, lift: 0 };
const originals = cinematicSet('path')!.island!.props;

describe('compose a set', () => {
  it('shows the original models until the sequence changes them', () => {
    expect(setProps({}, 'path')).toBe(originals);
    expect(setProps({}, 'combe')).toEqual([]);
  });

  it('adds a model beside the original ones', () => {
    const source = sequenceFixture();
    const { sequence, id } = addProp(source, 'path', HUT);
    expect(sequence.sets.path).toHaveLength(originals.length + 1);
    expect(sequence.sets.path!.at(-1)).toEqual({ ...HUT, id });
    expect(source.sets).toEqual({});
  });

  it('never gives two models the same id, even after a removal', () => {
    const first = addProp(sequenceFixture(), 'combe', HUT);
    const second = addProp(first.sequence, 'combe', HUT);
    const third = addProp(removeProp(second.sequence, 'combe', first.id), 'combe', HUT);
    expect(third.id).not.toBe(second.id);
  });

  it('moves one model and leaves the others', () => {
    const moved = updateProp(sequenceFixture(), 'path', originals[0]!.id, { x: 4.00049, z: -3 });
    expect(moved.sets.path![0]).toMatchObject({ x: 4, z: -3, model: originals[0]!.model });
    expect(moved.sets.path!.slice(1)).toEqual(originals.slice(1));
  });

  it('removes an original model, then gives the set back', () => {
    const cut = removeProp(sequenceFixture(), 'path', originals[0]!.id);
    expect(setProps(cut.sets, 'path')).toHaveLength(originals.length - 1);
    expect(setProps(resetSet(cut, 'path').sets, 'path')).toBe(originals);
  });

  it('keeps an emptied set empty', () => {
    const one = addProp(sequenceFixture(), 'combe', HUT);
    expect(setProps(removeProp(one.sequence, 'combe', one.id).sets, 'combe')).toEqual([]);
  });

  it('reads back a composed sequence and rejects broken models', () => {
    const { sequence } = addProp(sequenceFixture(), 'combe', { ...HUT, shot: 'a' });
    const text = serializeSequence(sequence);
    expect(parseSequence(JSON.parse(text))).toEqual({ ok: true, sequence });
    expect(parseSequence(JSON.parse(text.replace('"r8-h1-hutte-gauche"', '"../secret"'))).ok).toBe(false);
    expect(parseSequence(JSON.parse(text.replace('"height": 2.6', '"height": 0'))).ok).toBe(false);
  });

  it('leaves a sequence without composed set as it was', () => {
    expect(serializeSequence(sequenceFixture())).not.toContain('"sets"');
  });
});

describe('pull a model', () => {
  const prop = { ...HUT, id: 'p-1', lift: 0.5 };
  const slope = { ground: (x: number) => x * 0.5, reach: 10 };

  it('keeps its height above the ground when it follows the terrain', () => {
    expect(movedBy(prop, [4, 0, 1], { ...slope, follow: true })).toEqual({ x: 5, z: 3, lift: 0.5 });
  });

  it('keeps its altitude otherwise', () => {
    expect(movedBy(prop, [4, 0, 0], { ...slope, follow: false })).toEqual({ x: 5, z: 2, lift: -1.5 });
  });

  it('rises off the ground in both modes, and stays inside the set', () => {
    for (const follow of [true, false]) expect(movedBy(prop, [0, 2, 0], { ...slope, follow }).lift).toBe(2.5);
    expect(movedBy(prop, [50, 0, -50], { ...slope, follow: true })).toMatchObject({ x: 10, z: -10 });
  });
});

describe('pick a model', () => {
  const box = (x: number, yaw = 0): PropBox => ({ position: [x, 0, 0], yaw, scale: 2, min: [-1, 0, -0.1], max: [1, 1, 0.1] });
  const ahead = { origin: [0, 1, 10], dir: [0, 0, -1] } as const;

  it('takes the closest model under the ray', () => {
    const near = { ...box(0), position: [0, 0, 3] as const };
    expect(pickBox(ahead, [['far', box(0)], ['near', near]])).toBe('near');
    expect(pickBox(ahead, [['aside', box(5)]])).toBeNull();
  });

  it('follows the turn of the model', () => {
    const aside = { origin: [1.5, 1, 10], dir: [0, 0, -1] } as const;
    expect(pickBox(aside, [['flat', box(0)]])).toBe('flat');
    expect(pickBox(aside, [['turned', box(0, Math.PI / 2)]])).toBeNull();
  });

  it('turns the outline the same way as the picking', () => {
    const edges = boxEdges(box(0, Math.PI / 2));
    expect(edges).toHaveLength(72);
    const xs = edges.filter((_, index) => index % 3 === 0);
    expect(Math.max(...xs)).toBeCloseTo(0.2);
  });
});

describe('model catalog', () => {
  it('turns a file name into a model name', () => {
    expect(modelNameOf('Menhir gravé (2).GLB')).toBe('menhir-grave-2');
  });

  it('only offers files that exist, as do the original sets', () => {
    const original = Object.values(CINEMATIC_SETS).flatMap((set) => set.island?.props ?? []);
    for (const { model } of [...MODEL_CATALOG, ...original]) {
      expect(existsSync(`public/models/${model}.glb`), model).toBe(true);
    }
  });

  it('adds the new files of the folder, but no body nor animation', () => {
    const files = ['r8-v8-sapin.glb', 'mon-menhir.glb', 'corps-f-adulte.glb', 'anim-banque.glb', 'notes.txt'];
    expect(catalogWith(files).slice(MODEL_CATALOG.length)).toEqual([
      { model: 'mon-menhir', label: 'mon-menhir', group: 'Autres', height: 1 },
    ]);
  });
});
