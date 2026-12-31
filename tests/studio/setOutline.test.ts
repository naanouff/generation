import { describe, expect, it } from 'vitest';
import { MODEL_CATALOG } from '../../src/cinematic/modelCatalog';
import { setOutline } from '../../src/cinematic/setOutline';

const prop = (id: string, model: string, shot?: string) => ({ id, model, x: 0, z: 0, yaw: 0, height: 1, lift: 0, ...(shot ? { shot } : {}) });
const PROPS = [
  prop('a', 'r8-v8-sapin'),
  prop('b', 'r8-f1-foyer', 'intro-01'),
  prop('c', 'r8-v8-sapin'),
  prop('d', 'menhir'),
];

describe('set outline', () => {
  it('groups the models and numbers those that repeat', () => {
    expect(setOutline(PROPS, MODEL_CATALOG)).toEqual([
      { group: 'Végétation', items: [{ id: 'a', label: 'Sapin · 1' }, { id: 'c', label: 'Sapin · 2' }] },
      { group: 'Bâtiments', items: [{ id: 'b', label: 'Foyer', shot: 'intro-01' }] },
      { group: 'Autres', items: [{ id: 'd', label: 'menhir' }] },
    ]);
  });

  it('keeps the numbers when searching, whatever the accents', () => {
    expect(setOutline(PROPS, MODEL_CATALOG, 'SÀPIN · 2')).toEqual([{ group: 'Végétation', items: [{ id: 'c', label: 'Sapin · 2' }] }]);
    expect(setOutline(PROPS, MODEL_CATALOG, 'zzz')).toEqual([]);
  });
});
