import { describe, expect, it } from 'vitest';
import {
  buildDraftHud,
  draftActionsPosition,
  draftActionsVisible,
  siteCancelCommand,
} from '../../src/hud/draftHud';
import { openColony } from '../../src/game/kernel/runner';
import { personMarkup, personSign } from '../../src/hud/gameHud';
import { createKeyedRows } from '../../src/hud/keyedRows';
import { sameView } from '../../src/hud/sameView';
import { selectHudView, type HudView } from '../../src/hud/hudView';
import { inspectLines, inspectStructureKey, inspectTitleText } from '../../src/hud/inspectHud';

describe('construction draft hud state', () => {
  it('marks the active build button and shows cancel while a draft is open', () => {
    expect(buildDraftHud(null)).toEqual({ activeKind: null, cancelVisible: false });
    expect(buildDraftHud({ kind: 'hut' })).toEqual({ activeKind: 'hut', cancelVisible: true });
  });

  it('shows map validate and cancel only after the draft is pinned', () => {
    expect(draftActionsVisible(null)).toBe(false);
    expect(draftActionsVisible({ pinned: false, valid: true })).toBe(false);
    expect(draftActionsVisible({ pinned: true, valid: false })).toBe(true);
    expect(draftActionsPosition({ x: 500, y: 300 })).toEqual({ left: 500, top: 290 });
    expect(draftActionsPosition({ x: 500, y: 40 })).toEqual({ left: 500, top: 76 });
  });

  it('maps a selected construction site to a cancelSite command', () => {
    expect(
      siteCancelCommand({
        kind: 'site',
        siteId: 'hut:2',
        building: 'hut',
        progress: 0,
        woodReserved: 15,
        stoneReserved: 0,
        rationsReserved: 0,
        canCancel: true,
      })
    ).toEqual({ type: 'cancelSite', siteId: 'hut:2' });
  });

  it('keys a building inspect panel by structure id', () => {
    const building = { kind: 'building', staffing: null, storage: null, heat: null } as const;
    expect(inspectStructureKey({ ...building, id: 'dryer:1', building: 'dryer' })).toBe('dryer:1');
    expect(inspectStructureKey({ ...building, id: 'warehouse:0', building: 'warehouse' })).toBe('warehouse:0');
  });

  it('tells the state of a fire and the capacity of a well', () => {
    const heat = { lit: false, woodCost: 1, radiusM: 6, warmthNearC: 12, warmthFarC: 3 };
    const fire = { kind: 'building', id: 'campfire:0', building: 'campfire', staffing: null, storage: null, heat } as const;
    const staffing = {
      job: 'water',
      assigned: 2,
      estimatedGain: 8,
      canIncrement: false,
      canDecrement: true,
      locked: false,
      blocked: false,
      freeWorkers: 0,
      patients: 0,
    } as const;
    const well = { kind: 'building', id: 'well:0', building: 'well', staffing, storage: { capacity: 30, kept: [{ resource: 'water', amount: 12.04 }] }, heat: null } as const;
    expect(inspectTitleText(fire)).toBe('Feu de camp');
    expect(inspectLines(fire)[0]).toBe('Éteint');
    expect(inspectTitleText(well)).toBe('Puits');
    expect(inspectLines(well)).toEqual(['Métier Eau : 2 personnes', 'Gain estimé 8 / jour', 'Tout le monde a un métier', 'Garde 12 / 30', 'Eau : 12']);
  });

  it('tells what a warehouse keeps, resource by resource, or that it is empty', () => {
    const kept = [{ resource: 'wood', amount: 40 }, { resource: 'stone', amount: 12.5 }] as const;
    const warehouse = { kind: 'building', id: 'warehouse:0', building: 'warehouse', staffing: null, heat: null } as const;
    expect(inspectLines({ ...warehouse, storage: { capacity: 120, kept } })).toEqual(['Garde 52.5 / 120', 'Bois : 40', 'Pierre : 12.5']);
    expect(inspectLines({ ...warehouse, storage: { capacity: 120, kept: [] } })).toEqual(['Garde 0 / 120', 'Vide']);
  });

  it('writes an inhabitant name as text, not as markup', () => {
    const name = '<img src=x onerror=alert(1)>';
    const colony = openColony(1);
    const people = colony.people.map((person, index) => ({ ...person, name, alive: index > 0 }));
    for (const person of selectHudView({ ...colony, people }).people) {
      const markup = personMarkup(person);
      expect(markup).toContain('data-name');
      expect(markup).not.toContain(name);
    }
  });

  it("keeps the other rows untouched when one inhabitant's gauge changes", () => {
    const { list, created, replaced, rows } = peopleList();
    const [first, second] = selectHudView(openColony(1)).people;
    rows.sync([first!, second!]);
    expect(list).toHaveLength(2);
    const kept = list[1];

    rows.sync([{ ...first!, hunger: first!.hunger + 5 }, { ...second!, hunger: second!.hunger + 0.01 }]);
    expect(created).toEqual([first!.id, second!.id, first!.id]);
    expect(replaced).toEqual([first!.id]);
    expect(list[1]).toBe(kept);
  });

  it('does not touch the DOM when the colony is unchanged', () => {
    const { created, painted, rows } = peopleList();
    const colony = openColony(1);
    rows.sync(selectHudView(colony).people);
    rows.sync(selectHudView(colony).people);
    expect(created).toHaveLength(2);
    expect(painted()).toBe(1);
  });

  it('adds a newcomer without rewriting the others', () => {
    const { list, created, rows } = peopleList();
    const [first, second] = selectHudView(openColony(1)).people;
    rows.sync([first!]);
    const kept = list[0];
    rows.sync([first!, second!]);
    expect(list[0]).toBe(kept);
    expect(created).toHaveLength(2);
  });

  it('compares two views by what they say', () => {
    expect(sameView([{ steps: [{ done: 1 }] }, null], [{ steps: [{ done: 1 }] }, null])).toBe(true);
    expect(sameView([{ steps: [{ done: 1 }] }, null], [{ steps: [{ done: 2 }] }, null])).toBe(false);
    expect(sameView([1], [1, 2])).toBe(false);
  });
});

type FakeRow = { id: string; replaceWith: (next: FakeRow) => void };

/** Une liste de page réduite à ce que les lignes lui demandent. */
function peopleList() {
  const list: FakeRow[] = [];
  const created: string[] = [];
  const replaced: string[] = [];
  let paints = 0;
  const rows = createKeyedRows<HudView['people'][number], FakeRow>(
    {
      replaceChildren(...next) {
        paints += 1;
        list.splice(0, list.length, ...next);
      },
    },
    {
      idOf: ({ id }) => id,
      signOf: personSign,
      create({ id }) {
        created.push(id);
        const row: FakeRow = {
          id,
          replaceWith(next) {
            replaced.push(id);
            list[list.indexOf(row)] = next;
          },
        };
        return row;
      },
    }
  );
  return { list, created, replaced, rows, painted: () => paints };
}
