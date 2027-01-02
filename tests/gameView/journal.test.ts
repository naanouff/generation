import { describe, expect, it } from 'vitest';
import type { Colony } from '../../src/game/colony';
import { storageCapacityOf, withDryerBuilt, withStocks } from '../../src/game/colony';
import { createPlayedColony, dispatchCommand, stepGame, type GameCommand } from '../../src/game/kernel/runner';
import { workYield } from '../../src/game/systems/needs';
import { createJournal, journalText, type Journal, type JournalKind } from '../../src/gameView/journal';

describe('game journal', () => {
  it('opens with the seed and the starting stocks, so a run can be replayed', () => {
    const { journal, colony } = start(42);
    const text = journalText(journal, colony);
    expect(text).toContain('graine 42');
    expect(text).toContain('nourriture 20/35');
    expect(text).toContain('Awa');
  });

  it('writes orders, and says why an order had no effect', () => {
    const run = start(1);
    order(run, { type: 'assign', job: 'wood', delta: 1 });
    order(run, { type: 'build', kind: 'campfire', x: 5, z: 8, yaw: 0 });
    order(run, { type: 'build', kind: 'well', x: -5, z: 8, yaw: 0 });
    const texts = run.journal.entries.map((entry) => entry.text);
    expect(texts).toContain('Bois : 0 → 1 (Awa)');
    expect(texts.some((text) => text.startsWith('Chantier ouvert : Feu de camp'))).toBe(true);
    expect(texts.some((text) => text.startsWith('Refusé : Puits') && text.includes('pierre'))).toBe(true);
  });

  it('settles each day with what every source gave and every need took', () => {
    const run = start(1);
    order(run, { type: 'assign', job: 'gathering', delta: 1 });
    playUntil(run, (colony) => colony.day === 3);
    const days = run.journal.entries.filter((entry) => entry.kind === 'day');
    expect(days).toHaveLength(2);
    expect(days[1]!.day).toBe(2);
    const details = days[1]!.details.join('\n');
    expect(details).toMatch(/nourriture .*récolte \+4.*repas −2/);
    expect(details).toMatch(/eau .*bue −2/);
    expect(details).toMatch(/Awa.*Cueillette 12 h.*santé/);
  });

  it('names what killed a person, and how the game ended', () => {
    const run = start(1);
    run.colony = withStocks(run.colony, { vegetable: 0, water: 0, wood: 25, stone: 4 });
    playUntil(run, (colony) => colony.outcome !== 'playing');
    const death = run.journal.entries.find((entry) => entry.kind === 'death');
    expect(death?.text).toMatch(/^(Awa|Tor) meurt : soif/);
    expect(death?.details[0]).toMatch(/soif \d+.*faim \d+/);
    expect(run.journal.entries.at(-1)).toMatchObject({ kind: 'end', text: 'L’eau a manqué' });
    expect(run.journal.entries.at(-1)!.details.join(' ')).toMatch(/Mort(e|s|es)? de soif : .*\((fin d’été|automne), an 1\)/);
    expect(run.journal.entries.at(-1)!.details[0]).toMatch(/^Le camp d’Awa et de Tor a duré \d+ jours/);
    expect(journalText(run.journal, run.colony)).toContain('partie perdue');
  });

  it('says when a day at the dryer had nothing to dry', () => {
    const run = start(1);
    run.colony = withDryerBuilt(withStocks(run.colony, { vegetable: 0, egg: 10, water: 12, wood: 25, stone: 4 }));
    order(run, { type: 'assign', job: 'drying', delta: 1 });
    playUntil(run, (colony) => colony.day === 2);
    const idle = 'séchoir : rien à sécher, les œufs ne se sèchent pas';
    expect(run.journal.entries.find((entry) => entry.kind === 'day')!.details).toContain(idle);
    run.colony = withStocks(run.colony, { vegetable: 10, egg: 10, water: 12, wood: 25, stone: 4 });
    playUntil(run, (colony) => colony.day === 3);
    expect(run.journal.entries.filter((entry) => entry.kind === 'day')[1]!.details).not.toContain(idle);
  });

  it('warns before the thirst, on the day the water will not last', () => {
    const run = start(1);
    run.colony = withStocks(run.colony, { vegetable: 30, water: 3, wood: 25, stone: 4 });
    playUntil(run, (colony) => colony.day === 4);
    const texts = run.journal.entries.filter((entry) => entry.kind === 'warning').map((entry) => entry.text);
    const dry = texts.findIndex((text) => text.startsWith('L’eau va manquer ce soir : il en reste 1'));
    expect(dry).toBeGreaterThanOrEqual(0);
    expect(dry).toBeLessThan(texts.findIndex((text) => text.includes('soif')));
  });

  it('warns once when a need crosses its threshold', () => {
    const run = start(1);
    run.colony = withStocks(run.colony, { vegetable: 30, water: 0, wood: 25, stone: 4 });
    playUntil(run, (colony) => colony.day === 4);
    const warnings = run.journal.entries.filter((entry) => entry.kind === 'warning' && entry.text.startsWith('Awa : soif'));
    expect(warnings).toHaveLength(2);
  });

  it('drops orders older than thirty days and keeps the day summaries', () => {
    const run = start(1);
    const old = (kind: JournalKind, text: string) => ({ day: 1, hour: 8, kind, text, details: [] });
    const recent = { day: 20, hour: 8, kind: 'order' as const, text: 'ordre récent', details: [] };
    const saved = {
      ...run.journal.state(),
      entries: [old('order', 'vieil ordre'), old('refused', 'vieux refus'), old('warning', 'vieille alerte'), old('day', 'vieux bilan'), old('death', 'vieille mort'), recent],
    };
    run.colony = { ...run.colony, day: 32 };
    run.journal = createJournal(run.colony, saved);
    playUntil(run, (colony) => colony.day === 33);
    const texts = run.journal.entries.map((entry) => entry.text);
    for (const gone of ['vieil ordre', 'vieux refus', 'vieille alerte']) expect(texts).not.toContain(gone);
    for (const kept of ['vieux bilan', 'vieille mort', 'ordre récent']) expect(texts).toContain(kept);
  });

  it('does not record pause or speed changes', () => {
    const run = start(1);
    const count = run.journal.entries.length;
    order(run, { type: 'togglePause' });
    order(run, { type: 'speed', speed: 4 });
    expect(run.journal.entries).toHaveLength(count);
  });


  it('warns in the journal at the same hunger level that halves the work', () => {
    const hungry = (hunger: number): Colony => {
      const colony = createPlayedColony(1);
      return { ...colony, people: colony.people.map((person, index) => (index === 0 ? { ...person, hunger } : person)) };
    };
    const [fed, limit, weak] = [hungry(40), hungry(50), hungry(50.4)];
    expect(workYield(limit.people[0]!)).toBe(workYield(fed.people[0]!));
    expect(workYield(weak.people[0]!)).toBe(workYield(fed.people[0]!) / 2);
    const warned = (after: Colony): boolean => {
      const journal = createJournal(fed);
      journal.recordStep(fed, after, []);
      return journal.entries.some((entry) => entry.text.includes('travaille moitié moins'));
    };
    expect(warned(limit)).toBe(false);
    expect(warned(weak)).toBe(true);
  });

  it('says what a cancelled site loses when the storage is full', () => {
    const run = start(1);
    order(run, { type: 'build', kind: 'campfire', x: 5, z: 8, yaw: 0 });
    run.colony = withStocks(run.colony, { wood: storageCapacityOf(run.colony, 'wood') });
    order(run, { type: 'cancelSite' });
    expect(run.journal.entries.at(-1)!.text).toMatch(/^Chantier annulé : Feu de camp\. Stock plein, perdu : \d+ bois$/);

    order(run, { type: 'build', kind: 'campfire', x: 5, z: 8, yaw: 0 });
    order(run, { type: 'cancelSite' });
    expect(run.journal.entries.at(-1)!.text).toBe('Chantier annulé : Feu de camp');
  });
});

type Run = { colony: Colony; journal: Journal };

function start(seed: number): Run {
  const colony = createPlayedColony(seed);
  return { colony, journal: createJournal(colony) };
}

function order(run: Run, command: GameCommand): void {
  const before = run.colony;
  run.colony = dispatchCommand(before, command).colony;
  run.journal.recordCommand(command, before, run.colony);
}

function playUntil(run: Run, done: (colony: Colony) => boolean): void {
  for (let step = 0; step < 20000 && !done(run.colony); step += 1) {
    const before = run.colony.paused ? dispatchCommand(run.colony, { type: 'speed', speed: 1 }).colony : run.colony;
    const { colony, events } = stepGame(before, 0.25);
    run.journal.recordStep(before, colony, events);
    run.colony = colony;
  }
}
