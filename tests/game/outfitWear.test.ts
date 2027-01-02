import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { YEAR_DAYS } from '../../src/game/clock';
import { createColony, stocksOf, withStocks, type Colony, type Person } from '../../src/game/colony';
import type { DomainEvent } from '../../src/game/kernel/events';
import { newOutfit, type Outfit } from '../../src/game/model/clothing';
import { stepGame } from '../../src/game/step';
import { returnOutfits, wearDownOutfits, wearOutfits } from '../../src/game/systems/clothing';
import { createJournal } from '../../src/gameView/journal';
import { selectInspectView } from '../../src/gameView/selection';
import { selectHudView } from '../../src/hud/hudView';
import { inspectLines } from '../../src/hud/inspectHud';

const LASTS = BALANCE.outfitYears * YEAR_DAYS;
const worn = (wornDays: number): Outfit => ({ material: 'hide', wornDays });
const withPeople = (colony: Colony, change: (person: Person) => Partial<Person>): Colony => ({
  ...colony,
  people: colony.people.map((person) => ({ ...person, ...change(person) })),
});
const wearing = (outfit: Outfit | null): Colony => withPeople(createColony(1), () => ({ outfit }));
const only = (id: string, change: Partial<Person>) => (person: Person) => (person.id === id ? change : {});
/** Passe une nuit, réserves pleines. */
const night = (colony: Colony) =>
  stepGame({ ...withStocks(colony, { ...stocksOf(colony), vegetable: 20, water: 12, wood: 25 }), hour: 23.9, paused: false, speed: 1 }, 5);

describe('outfits wear out', () => {
  it('lasts three years on someone, says so before the end, and is then lost', () => {
    let colony = wearing(newOutfit());
    const told: Array<[number, string]> = [];
    for (let day = 1; day <= LASTS; day += 1) {
      colony = wearDownOutfits(colony, ({ type }) => told.push([day, type]));
      expect(colony.people[0]!.outfit === null).toBe(day === LASTS);
    }
    expect(told.filter((_, index) => index % 2 === 0)).toEqual([
      [LASTS - BALANCE.outfitThinDays, 'outfitThin'],
      [LASTS, 'outfitWornOut'],
    ]);
  });

  it('changes a lost outfit the same night when another waits in the pile', () => {
    const { colony, events } = night(withStocks(wearing(worn(LASTS - 1)), { outfit: 2 }));
    expect(colony.people.map(({ outfit }) => outfit)).toEqual([newOutfit(), newOutfit()]);
    expect(events.filter(({ type }) => type === 'outfitWornOut' || type === 'personClothed')).toHaveLength(4);
  });

  it('brings the outfit of a dead person back to the pile once, as worn as it was', () => {
    const dead = withPeople(wearing(newOutfit()), only('tor', { alive: false, outfit: worn(10) }));
    const events: DomainEvent[] = [];
    const back = returnOutfits(returnOutfits(dead), (event) => events.push(event));
    expect(events).toEqual([]);
    expect(stocksOf(back).outfit).toBe(1);
    expect(back.usedOutfits).toEqual([worn(10)]);
    expect(back.people.find(({ id }) => id === 'tor')!.outfit).toBeNull();
  });

  it('hands out the used ones first, the least worn before', () => {
    const pile = { ...withStocks(wearing(null), { outfit: 2.5 }), usedOutfits: [worn(20), worn(5)] };
    const [first, second] = [...wearOutfits(withPeople(pile, only('awa', { cold: 30 }))).people].sort((a, b) => b.cold - a.cold);
    expect([first!.outfit, second!.outfit]).toEqual([worn(5), worn(20)]);
    const third = wearOutfits({ ...pile, usedOutfits: [worn(20)] });
    expect(third.people.map(({ outfit }) => outfit)).toEqual([worn(20), newOutfit()]);
    expect(third.usedOutfits).toEqual([]);
  });

  it('takes the place of a raw hide in a full pile, and is lost when there is none', () => {
    const buried = (stocks: Parameters<typeof withStocks>[1]) =>
      returnOutfits(withPeople(withStocks(wearing(worn(3)), stocks), only('tor', { alive: false })));
    const crowded = buried({ hide: BALANCE.hidePileCapacity });
    expect(crowded.usedOutfits).toEqual([worn(3)]);
    expect(stocksOf(crowded)).toMatchObject({ hide: BALANCE.hidePileCapacity - 1, outfit: 1 });
    const packed = buried({ scrapedHide: BALANCE.hidePileCapacity });
    expect(packed.usedOutfits).toEqual([]);
    expect(stocksOf(packed)).toMatchObject({ scrapedHide: BALANCE.hidePileCapacity, outfit: 0 });
    expect(packed.people.find(({ id }) => id === 'tor')!.outfit).toBeNull();
  });

  it('tells how long it still holds, on the card and in the list', () => {
    const card = (colony: Colony) => inspectLines(selectInspectView(colony, { kind: 'agent', id: 'awa' })!);
    expect(card(wearing(newOutfit()))).toContain(`Tient encore ${LASTS} jours`);
    expect(card(wearing(worn(LASTS - 1)))).toContain('Presque usée : encore 1 jour');
    const thin = (colony: Colony) => selectHudView(colony).people[0]!.outfitThin;
    expect([thin(wearing(newOutfit())), thin(wearing(worn(LASTS - 2))), thin(wearing(null))]).toEqual([false, true, false]);
  });

  it('writes it in the journal', () => {
    const texts = (colony: Colony): string[] => {
      const journal = createJournal(colony);
      const next = night(colony);
      journal.recordStep(colony, next.colony, next.events);
      return journal.entries.map(({ text }) => text);
    };
    expect(texts(wearing(worn(LASTS - 1)))).toContain('La tenue d’Awa est usée, elle ne se porte plus');
    expect(texts(wearing(worn(LASTS - BALANCE.outfitThinDays - 1))).join()).toContain(`La tenue de Tor est presque usée, elle tient encore ${BALANCE.outfitThinDays} jours`);
    const orphan = withPeople(wearing(null), only('tor', { alive: false, outfit: worn(4) }));
    expect(texts(orphan)).toEqual(expect.arrayContaining(['La tenue de Tor revient au tas de peaux', 'Awa porte une tenue de peau déjà portée']));
  });
});
