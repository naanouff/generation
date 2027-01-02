import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, stocksOf, withStocks, type Colony } from '../../src/game/colony';
import { openColony, dispatchCommand, stepGame, type GameCommand } from '../../src/game/kernel/runner';
import { CAMP_POINTS } from '../../src/game/model/campPreset';
import { newOutfit } from '../../src/game/model/clothing';
import { runWorkshops } from '../../src/game/systems/production';
import { createJournal, journalText, type Journal } from '../../src/gameView/journal';
import {
  eraseGame,
  hasBegun,
  readGame,
  resumeColony,
  SAVE_FORMAT,
  SAVE_KEY,
  writeGame,
} from '../../src/gameView/savedGame';

/** Une ancienne partie ne connaît ni les blessures ni la réserve de peaux : elles sont approchées. */
/** Les blessures et les repas ne se retrouvent pas dans une vieille partie : ils repartent de la reprise. */
const withoutWounds = (colony: Colony) => ({
  ...colony,
  meals: [],
  people: colony.people.map(({ wounds: _wounds, ...person }) => person),
  structures: colony.structures.filter(({ kind }) => kind !== 'hide_pile'),
});

describe('saved game', () => {
  it('steps to the same state as a run that was never closed', () => {
    const run = played(11);
    const storage = memoryStorage();
    expect(writeGame(storage, run.colony, run.journal, '')).toBe(true);
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    const restored = { colony: resumeColony(read.colony), journal: createJournal(read.colony, read.journal) };
    expect(restored.colony.paused).toBe(true);

    advance(run, 3000);
    advance(restored, 3000);
    expect(restored.colony).toEqual(run.colony);
    expect(journalText(restored.journal, restored.colony)).toBe(journalText(run.journal, run.colony));
    const lastDay = (journal: Journal) => journal.days.at(-1)!.amount('water', 'drink');
    expect(lastDay(restored.journal)).toBe(lastDay(run.journal));
    expect(restored.journal.days).toHaveLength(run.journal.days.length);
  });

  it('keeps an unanswered dilemma on screen after a reload', () => {
    const run = played(11);
    playUntil(run, (colony) => {
      run.colony = withStocks(colony, { vegetable: 30, water: 12, wood: 40 });
      return colony.pauseReason === 'event';
    });
    const storage = memoryStorage();
    writeGame(storage, run.colony, run.journal, '');
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    const resumed = resumeColony(read.colony);
    expect(resumed.pauseReason).toBe('event');
    expect(dispatchCommand(resumed, { type: 'speed', speed: 1 }).colony.paused).toBe(true);
  });

  it('reads a saved game paused at speed zero as paused at normal speed', () => {
    const run = played(11);
    const storage = memoryStorage();
    writeGame(storage, { ...run.colony, paused: true, speed: 0 } as unknown as Colony, run.journal, '');
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    const resumed = resumeColony(read.colony);
    expect(resumed.paused).toBe(true);
    expect(resumed.speed).toBe(1);
  });

  it('keeps the paths, and still reads a game stored before they were kept', () => {
    const run = played(3);
    const storage = memoryStorage();
    writeGame(storage, run.colony, run.journal, 'AAA=');
    expect(readGame(storage)).toMatchObject({ status: 'ready', trails: 'AAA=' });
    const { trails: _trails, ...older } = JSON.parse(storage.getItem(SAVE_KEY)!);
    storage.setItem(SAVE_KEY, JSON.stringify(older));
    expect(readGame(storage)).toMatchObject({ status: 'ready', trails: null });
  });

  it('finds nothing in a new browser, and nothing once erased', () => {
    const storage = memoryStorage();
    expect(readGame(storage)).toEqual({ status: 'none' });
    const run = played(3);
    writeGame(storage, run.colony, run.journal, '');
    eraseGame(storage);
    expect(readGame(storage)).toEqual({ status: 'none' });
  });

  it('goes on with a game saved before people had a birth year', () => {
    const { storage, saved } = savedRun();
    const { valley: _valley, ...colony } = saved.colony;
    const people = colony.people.map(({ sex: _sex, bornYear: _year, parents: _parents, ...person }) => person);
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 1, colony: { ...colony, people } }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(withoutWounds(read.colony)).toEqual(withoutWounds({ ...saved.colony, valley: {}, knowledge: read.colony.knowledge }));
  });

  it('goes on with a game saved before the valley was counted', () => {
    const { storage, saved } = savedRun();
    const { valley: _valley, ...colony } = saved.colony;
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 2, colony }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(withoutWounds(read.colony)).toEqual(withoutWounds({ ...colony, valley: {}, knowledge: read.colony.knowledge }));
  });

  it('goes on with a game saved before days of death were noted', () => {
    const { storage, saved } = savedRun();
    const people = saved.colony.people.map(({ diedOn: _day, ...person }) => person);
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 3, colony: { ...saved.colony, people } }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(withoutWounds(read.colony)).toEqual(withoutWounds({ ...saved.colony, knowledge: read.colony.knowledge }));
  });

  it('credits the work done before knowledge was counted', () => {
    const { storage, saved } = savedRun();
    const { knowledge: _knowledge, ...colony } = saved.colony;
    const valley = { 1: { treesFelled: 2, treesSprouted: 1, treesDied: 0, gameKilled: 9, gameReturned: 1 } };
    const days = [
      { day: 1, flows: { 'wood:harvest': 5, 'wood:fire': -1 } },
      { day: 2, flows: { 'wood:harvest': 4, 'stone:harvest': 3 } },
    ];
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 4, colony: { ...colony, valley }, journal: { ...saved.journal, days } }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.knowledge).toEqual({ work: { wood: 9, stone: 3, hides: 9, bones: 9, bankDays: 0 }, opened: {} });
  });

  it('shares the missing health between its causes in a game saved before wounds were kept', () => {
    const { storage, saved } = savedRun();
    const people = saved.colony.people.map(({ wounds: _wounds, ...person }) => ({
      ...person,
      health: 60,
      toll: { hunger: 150, thirst: 50, cold: 0, heat: 0 },
    }));
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 5, colony: { ...saved.colony, people } }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.people[0]!.wounds).toEqual({ hunger: 30, thirst: 10, cold: 0, heat: 0, fever: 0, stomach: 0, languor: 0 });
  });

  it.each([
    ['clothes everyone who was already warm, and keeps the hides left', { hides: 5 }, newOutfit(), 14 - 2 * BALANCE.hidesPerOutfit],
    ['keeps the hides counted so far as real ones', {}, null, 14],
  ])('%s, in a game saved before outfits', (_name, opened, outfit, hides) => {
    const { storage, saved } = savedRun();
    const { scraping: _scraping, sewing: _sewing, ...assignments } = saved.colony.assignments;
    const pile = CAMP_POINTS.hideStock;
    const colony = {
      ...saved.colony,
      assignments,
      knowledge: { work: { wood: 0, stone: 0, hides: 14 }, opened },
      structures: [
        ...saved.colony.structures.filter(({ id }) => !['storage:hides', 'post:scraping', 'post:sewing'].includes(id)),
        { id: 'hut:0', kind: 'hut', position: pile, yaw: 0, state: 'standing' },
      ],
    };
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 6, colony }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.people.map((person) => person.outfit)).toEqual([outfit, outfit]);
    expect(stocksOf(read.colony).hide).toBe(hides);
    expect(read.colony.assignments).toMatchObject({ scraping: 0, sewing: 0 });
    const moved = read.colony.structures.find(({ kind }) => kind === 'hide_pile')!.position;
    expect(Math.hypot(moved.x - pile.x, moved.z - pile.z)).toBeGreaterThan(3);
  });

  it('frees who sewed outside, in a game saved before the sewing shelter', () => {
    const { storage, saved } = savedRun();
    const [first, ...others] = saved.colony.people;
    const colony = {
      ...saved.colony,
      people: [{ ...first!, job: 'sewing' as const }, ...others.map((person) => ({ ...person, job: null }))],
      assignments: { ...Object.fromEntries(Object.keys(saved.colony.assignments).map((job) => [job, 0])), sewing: 1 },
    };
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 8, colony }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.assignments.sewing).toBe(0);
    expect(read.colony.people.map(({ job }) => job)).toEqual(read.colony.people.map(() => null));
  });

  it('opens fishing to a game saved before it, with the credit of the beasts already hunted', () => {
    const { storage, saved } = savedRun();
    const { fishing: _fishing, ...assignments } = saved.colony.assignments;
    const colony = {
      ...saved.colony,
      assignments,
      knowledge: { work: { wood: 5, stone: 2, hides: 14 }, opened: { hides: 9 } },
      valley: { 1: { treesFelled: 0, treesSprouted: 0, treesDied: 0, gameKilled: 24, gameReturned: 0 } },
      structures: saved.colony.structures.filter(({ id }) => id !== 'post:fishing'),
    };
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 7, colony }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.knowledge.work).toEqual({ wood: 5, stone: 2, hides: 14, bones: 14, bankDays: expect.closeTo(4) });
    expect(read.colony.assignments.fishing).toBe(0);
    expect(read.colony.structures.filter(({ id }) => id === 'post:fishing')).toHaveLength(1);
  });

  it('goes on without seeds in a game saved before them, and brings them with the next visit', () => {
    const { storage, saved } = savedRun();
    const { seedsOn: _seedsOn, ...older } = saved.colony as Colony & Saved['colony'];
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 9, colony: older }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.seedsOn).toBeNull();
  });

  it('gives the living a new outfit in a game saved before wear, and none to the dead', () => {
    const { storage, saved } = savedRun();
    const { usedOutfits: _used, ...older } = saved.colony as Colony & Saved['colony'];
    const [awa, tor] = older.people;
    const people = [{ ...awa!, clothingWarmthC: 8 }, { ...tor!, clothingWarmthC: 8, alive: false }].map(({ outfit: _outfit, ...person }) => person);
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 10, colony: { ...older, people } }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.people.map(({ outfit }) => outfit)).toEqual([newOutfit(), null]);
    expect(read.colony.people[0]).not.toHaveProperty('clothingWarmthC');
    expect(read.colony.usedOutfits).toEqual([]);
  });

  it('opens a game from before the highlights with none to tell, then keeps the new ones', () => {
    const run = played(3);
    const storage = memoryStorage();
    writeGame(storage, run.colony, run.journal, '');
    const saved = JSON.parse(storage.getItem(SAVE_KEY)!);
    const { highlights: _highlights, ...journal } = saved.journal;
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 15, journal }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.journal.highlights).toEqual([]);
    const told = { day: 2, icon: 'sprout', title: 'Un sac de graines', text: 'Des gens de passage l’ont laissé au camp.' };
    writeGame(storage, run.colony, createJournal(read.colony, { ...read.journal, highlights: [told] }), '');
    expect(readGame(storage)).toMatchObject({ status: 'ready', journal: { highlights: [told] } });
  });

  it('reads a format 16 save and keeps its cold snap', () => {
    const { storage } = savedRun(played(3));
    const saved = JSON.parse(storage.getItem(SAVE_KEY)!);
    const coldSnap = { startDay: 20, announced: true, choice: 'ration' };
    const { coldSnap: _, ...events } = saved.colony.events;
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 16, colony: { ...saved.colony, coldSnap, events } }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.events.coldSnap).toEqual(coldSnap);
    expect(read.colony).not.toHaveProperty('coldSnap');
  });

  it('opens a game from before fatigue with everyone rested', () => {
    const { storage } = savedRun(played(3));
    const saved = JSON.parse(storage.getItem(SAVE_KEY)!);
    const people = saved.colony.people.map(({ fatigue: _, ...person }: Record<string, unknown>) => person);
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 11, colony: { ...saved.colony, people } }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.people.map(({ fatigue }) => fatigue)).toEqual([0, 0]);
  });

  it('opens a game from before departures with nobody about to leave', () => {
    const { storage } = savedRun(played(3));
    const saved = JSON.parse(storage.getItem(SAVE_KEY)!);
    const people = saved.colony.people.map(({ hardDays: _h, leftOn: _l, ...person }: Record<string, unknown>) => person);
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 14, colony: { ...saved.colony, people } }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.people.map(({ hardDays, leftOn }) => [hardDays, leftOn])).toEqual([[0, null], [0, null]]);
  });

  it('keeps who thinks of leaving, and who left', () => {
    const run = played(3);
    run.colony = { ...run.colony, people: run.colony.people.map((person) => ({ ...person, hardDays: 7, leftOn: 40 })) };
    const read = readGame(savedRun(run).storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.people[0]).toMatchObject({ hardDays: 7, leftOn: 40 });
  });

  it('opens a game from before illness with everyone well, and a place to care', () => {
    const { storage } = savedRun(played(3));
    const saved = JSON.parse(storage.getItem(SAVE_KEY)!);
    const older = ({ illness: _i, recoveredOn: _r, toll, wounds, ...person }: Record<string, Record<string, number>>) => {
      const four = ({ hunger, thirst, cold, heat }: Record<string, number>) => ({ hunger, thirst, cold, heat });
      return { ...person, toll: four(toll!), wounds: four(wounds!) };
    };
    const { care: _care, ...assignments } = saved.colony.assignments;
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...saved,
        format: 13,
        colony: {
          ...saved.colony,
          assignments,
          people: saved.colony.people.map(older),
          structures: saved.colony.structures.filter(({ id }: { id: string }) => id !== 'post:care'),
        },
        journal: { ...saved.journal, tally: { ...saved.journal.tally, opening: saved.journal.tally.opening.map(older) } },
      })
    );
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.people.map(({ illness, recoveredOn, toll }) => [illness, recoveredOn, toll.fever])).toEqual([[null, null, 0], [null, null, 0]]);
    expect(read.colony.assignments.care).toBe(0);
    expect(read.colony.structures.some(({ id }) => id === 'post:care')).toBe(true);
    expect(read.journal.tally.opening[0]!.toll.languor).toBe(0);
  });

  it('keeps who is sick', () => {
    const run = played(3);
    const illness = { kind: 'stomach' as const, daysLeft: 2.5, care: 0.25, post: 'wood' as const };
    run.colony = { ...run.colony, people: run.colony.people.map((person) => ({ ...person, illness, recoveredOn: 30 })) };
    const read = readGame(savedRun(run).storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.people[0]).toMatchObject({ illness, recoveredOn: 30 });
  });

  it('opens a game from before the meals were counted with an empty count', () => {
    const { storage } = savedRun(played(3));
    const saved = JSON.parse(storage.getItem(SAVE_KEY)!);
    const { meals: _, ...colony } = saved.colony;
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: 12, colony }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.meals).toEqual([]);
  });

  it('keeps what the camp ate', () => {
    const run = played(3);
    run.colony = { ...run.colony, meals: [['fish'], [], ['fish', 'dried']] };
    const read = readGame(savedRun(run).storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.meals).toEqual([['fish'], [], ['fish', 'dried']]);
  });

  it('keeps how tired each one is', () => {
    const run = played(3);
    run.colony = { ...run.colony, people: run.colony.people.map((person) => ({ ...person, fatigue: 37 })) };
    const read = readGame(savedRun(run).storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.people.map(({ fatigue }) => fatigue)).toEqual([37, 37]);
  });

  it('keeps how worn each outfit is, on people and in the pile', () => {
    const run = played(3);
    const outfit = { material: 'hide' as const, wornDays: 9 };
    run.colony = { ...run.colony, usedOutfits: [outfit], people: run.colony.people.map((person) => ({ ...person, outfit })) };
    const read = readGame(savedRun(run).storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.usedOutfits).toEqual([outfit]);
    expect(read.colony.people[0]!.outfit).toEqual(outfit);
  });

  it('keeps the seeds and the land half cleared', () => {
    const run = played(3);
    const land = { id: 'cleared_land:0', kind: 'cleared_land', position: { x: 12, z: 12 }, state: 'site' as const, buildPoints: 2.5 };
    run.colony = { ...run.colony, seedsOn: 40, structures: [...run.colony.structures, land] };
    const { storage } = savedRun(run);
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.seedsOn).toBe(40);
    expect(read.colony.structures.at(-1)).toEqual(land);
  });

  it('keeps the sown field and what the granary site has eaten', () => {
    const run = played(3);
    const field = { id: 'sown_field:0', kind: 'sown_field', position: { x: 12, z: 12 }, yaw: 0, state: 'standing' as const };
    const site = { id: 'granary:0', kind: 'granary', position: { x: 12, z: -12 }, yaw: 0, state: 'site' as const, buildPoints: 3, fed: { meat: 2, dried: 16.4 } };
    run.colony = { ...run.colony, seedsOn: 40, structures: [...run.colony.structures, field, site] };
    const read = readGame(savedRun(run).storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.structures.slice(-2)).toEqual([field, site]);
  });

  it('keeps the valley tally in the save', () => {
    const { storage, saved } = savedRun();
    const valley = { 1: { treesFelled: 2, treesSprouted: 1, treesDied: 0, gameKilled: 3, gameReturned: 1 } };
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, colony: { ...saved.colony, valley } }));
    const read = readGame(storage);
    if (read.status !== 'ready') throw new Error(read.status);
    expect(read.colony.valley).toEqual(valley);
  });

  it('refuses a save from an unknown format, without erasing it', () => {
    const { storage, saved } = savedRun();
    storage.setItem(SAVE_KEY, JSON.stringify({ ...saved, format: SAVE_FORMAT + 1 }));
    expect(readGame(storage)).toEqual({ status: 'unreadable' });
    expect(storage.getItem(SAVE_KEY)).not.toBeNull();
  });

  it.each<[string, (saved: Saved) => unknown]>([
    ['no text', () => 'oops'],
    ['no colony', (saved) => ({ ...saved, colony: null })],
    ['no people', (saved) => ({ ...saved, colony: { ...saved.colony, people: undefined } })],
    ['a day that is not a number', (saved) => ({ ...saved, colony: { ...saved.colony, day: null } })],
    ['a person without health', (saved) => withFirst(saved, 'people', { health: null })],
    ['an unknown building', (saved) => withFirst(saved, 'structures', { kind: 'castle' })],
    ['a building nowhere', (saved) => withFirst(saved, 'structures', { position: null })],
    ['an unknown plant', (saved) => withFirst(saved, 'resourceNodes', { kind: 'cactus' })],
    ['an unknown animal', (saved) => withFirst(saved, 'animals', { kind: 'dragon' })],
    ['a tally without its trees', (saved) => ({ ...saved, colony: { ...saved.colony, valley: { 1: { gameKilled: 1 } } } })],
    ['no journal', (saved) => ({ ...saved, journal: undefined })],
    ['a journal without its day', (saved) => ({ ...saved, journal: { ...saved.journal, tally: undefined } })],
  ])('refuses a damaged save: %s', (_name, damage) => {
    const { storage, saved } = savedRun();
    storage.setItem(SAVE_KEY, JSON.stringify(damage(saved)));
    expect(readGame(storage)).toEqual({ status: 'unreadable' });
  });

  it('refuses a cut text', () => {
    const { storage } = savedRun();
    storage.setItem(SAVE_KEY, storage.getItem(SAVE_KEY)!.slice(0, 500));
    expect(readGame(storage)).toEqual({ status: 'unreadable' });
  });

  it('says when the browser cannot keep the game', () => {
    const run = played(3);
    const full = {
      ...memoryStorage(),
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(writeGame(full, run.colony, run.journal, '')).toBe(false);
  });

  it('has nothing to keep before the first order or the first minute', () => {
    const colony = openColony(5);
    const run = { colony, journal: createJournal(colony) };
    expect(hasBegun(run.colony, run.journal)).toBe(false);
    order(run, { type: 'assign', job: 'wood', delta: 1 });
    expect(hasBegun(run.colony, run.journal)).toBe(true);
  });
});

type Run = { colony: Colony; journal: Journal };
type Saved = { format: number; colony: Colony; journal: Record<string, unknown> };

function memoryStorage() {
  const cells = new Map<string, string>();
  return {
    getItem: (key: string) => cells.get(key) ?? null,
    setItem: (key: string, value: string) => void cells.set(key, value),
    removeItem: (key: string) => void cells.delete(key),
  };
}

/** Un feu, une hutte en chantier, deux postes, arrêtés au milieu du quatrième jour. */
function played(seed: number): Run {
  const colony = openColony(seed);
  const run = { colony, journal: createJournal(colony) };
  order(run, { type: 'assign', job: 'building', delta: 1 });
  order(run, { type: 'assign', job: 'hunting', delta: 1 });
  order(run, { type: 'build', kind: 'campfire', x: 5, z: 8, yaw: 0 });
  playUntil(run, (current) => current.day === 4 && current.hour > 12.3);
  return run;
}

function savedRun(run: Run = played(3)): { storage: ReturnType<typeof memoryStorage>; saved: Saved } {
  const storage = memoryStorage();
  writeGame(storage, run.colony, run.journal, '');
  return { storage, saved: JSON.parse(storage.getItem(SAVE_KEY)!) as Saved };
}

function withFirst(saved: Saved, list: 'people' | 'structures' | 'resourceNodes' | 'animals', patch: object): unknown {
  const [first, ...rest] = saved.colony[list];
  return { ...saved, colony: { ...saved.colony, [list]: [{ ...first, ...patch }, ...rest] } };
}

function order(run: Run, command: GameCommand): void {
  const before = run.colony;
  run.colony = dispatchCommand(before, command).colony;
  run.journal.recordCommand(command, before, run.colony);
}

function step(run: Run): void {
  const before = run.colony.paused ? dispatchCommand(run.colony, { type: 'speed', speed: 1 }).colony : run.colony;
  const { colony, events } = stepGame(before, 0.25);
  run.journal.recordStep(before, colony, events);
  run.colony = colony;
}

function advance(run: Run, steps: number): void {
  for (let index = 0; index < steps; index += 1) step(run);
}

function playUntil(run: Run, done: (colony: Colony) => boolean): void {
  for (let index = 0; index < 20000 && !done(run.colony); index += 1) step(run);
}
