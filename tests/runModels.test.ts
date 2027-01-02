import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createColony } from '../src/game/colony';
import { campModelUrls } from '../src/mocup/blockout/modelPrefetch';
import { lateModelUrls, runBodies, runModelUrls } from '../src/mocup/scene/runModels';

describe('the models a run waits for', () => {
  it('waits only for the models of the first morning before starting', () => {
    const colony = createColony(1);
    const first = runModelUrls(colony);
    expect(runBodies(colony)).toEqual(['corps-awa', 'corps-tor']);
    expect(first).toContain('/models/corps-awa.glb');
    expect(first).toContain('/models/tenue-peau-h-adulte.glb');
    for (const late of ['corps-f-ancienne', 'corps-h-enfant', 'corps-f-nu', 'r8-s13-grenier', 'r8-s8-entrepot', 'r8-o12-hotte']) {
      expect(first).not.toContain(`/models/${late}.glb`);
    }
  });

  it('leaves no model out between the first ones and the late ones', () => {
    const colony = createColony(1);
    expect([...runModelUrls(colony), ...lateModelUrls(colony)].sort()).toEqual(campModelUrls().sort());
    expect(campModelUrls().every((url) => existsSync(`public${url}`))).toBe(true);
  });

  it('waits for the elders and the granary of a resumed run', () => {
    const colony = createColony(1);
    const resumed = {
      people: [{ ...colony.people[0]!, age: 'elder' as const }, colony.people[1]!],
      structures: [...colony.structures, { ...colony.structures[0]!, id: 'granary:1', kind: 'granary' as const }],
    };
    expect(runModelUrls(resumed)).toEqual(expect.arrayContaining(['/models/corps-f-ancienne.glb', '/models/r8-s13-grenier.glb']));
  });
});
