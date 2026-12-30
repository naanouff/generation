import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createColony, stocksOf, type Colony } from '../../src/game/colony';
import { BALANCE } from '../../src/game/balance';
import { withStocks } from '../../src/game/colonyState';
import type { DomainEvent } from '../../src/game/kernel/events';
import { KNOWLEDGE_DEFS, type KnowledgeId } from '../../src/game/model/knowledge';
import { createGame, stepGame } from '../../src/game/step';
import { canStartConstruction } from '../../src/game/systems/buildings';
import { giveWorkshops } from '../../src/game/systems/gifts';
import { countCraft } from '../../src/game/systems/knowledge';
import { placementTerrain, setPlacementTerrain, validateStructurePlacement } from '../../src/game/systems/placement';
import { newsOf } from '../../src/gameView/news';
import { selectHudView } from '../../src/hud/hudView';

const knowing = (colony: Colony, id: KnowledgeId): Colony => ({
  ...colony,
  knowledge: { ...colony.knowledge, opened: { ...colony.knowledge.opened, [id]: 1 } },
});
const flat = placementTerrain();
beforeAll(() => setPlacementTerrain({ ...flat, riverDistance: (x) => Math.abs(x + 10.5) }));
afterAll(() => setPlacementTerrain(flat));
const kinds = (colony: Colony) => colony.structures.map(({ kind }) => kind);

describe('workshops given by a knowledge', () => {
  it('gives nothing before the knowledge', () => {
    const colony = createColony(1);
    expect(giveWorkshops(colony)).toBe(colony);
  });

  it('raises the hide frame the moment the knowledge opens, for free, and leaves the sewing shelter to build', () => {
    const colony = countCraft(createGame(1), 'hides', KNOWLEDGE_DEFS.hides.needs.hides!);
    const step = stepGame({ ...colony, paused: false }, 0.1);
    const given = step.colony.structures.filter(({ kind }) => kind === 'hide_frame' || kind === 'sewing_shelter');
    expect(given.map(({ kind, state }) => [kind, state])).toEqual([['hide_frame', 'standing']]);
    expect(stocksOf(step.colony).wood).toBeCloseTo(stocksOf(colony).wood, 1);
    expect(step.events.filter(({ type }) => type === 'workshopGiven')).toHaveLength(1);
    expect(selectHudView(step.colony).jobs.map(({ job }) => job)).toContain('scraping');
  });

  it('raises the fishing stand with the fishing knowledge', () => {
    const given = giveWorkshops(knowing(createColony(1), 'fishing'));
    expect(kinds(given)).toContain('fishing_stand');
    expect(kinds(given)).not.toContain('sewing_shelter');
  });

  it('raises the polisher with polished stone', () => {
    expect(kinds(giveWorkshops(knowing(createColony(1), 'polishedStone')))).toContain('polisher');
  });

  it('gives each workshop once', () => {
    const given = giveWorkshops(knowing(createColony(1), 'hides'));
    expect(giveWorkshops(given)).toBe(given);
  });

  it('keeps clear of what the player has built', () => {
    const free = giveWorkshops(knowing(createColony(1), 'hides')).structures.find(({ kind }) => kind === 'hide_frame')!;
    const base = createColony(1);
    const built: Colony = {
      ...base,
      structures: [...base.structures, { id: 'hut:9', kind: 'hut', position: free.position, yaw: 0, state: 'standing' }],
    };
    const given = giveWorkshops(knowing(built, 'hides'));
    for (const { id, kind, position, yaw } of given.structures.filter(({ kind }) => kind === 'hide_frame')) {
      const others = { ...given, structures: given.structures.filter((structure) => structure.id !== id) };
      expect(validateStructurePlacement(others, placementTerrain(), kind, { ...position, yaw: yaw ?? 0 })).toEqual({ ok: true });
    }
  });

  it('waits when there is no room at all', () => {
    const terrain = placementTerrain();
    setPlacementTerrain({ ...terrain, onCampBank: () => false });
    try {
      const colony = knowing(createColony(1), 'hides');
      expect(giveWorkshops(colony)).toBe(colony);
    } finally {
      setPlacementTerrain(terrain);
    }
  });

  it('ends a workshop still being built in an older game', () => {
    const base = knowing(createColony(1), 'hides');
    const old: Colony = {
      ...base,
      structures: [...base.structures, { id: 'hide_frame:0', kind: 'hide_frame', position: { x: 6, z: 6 }, yaw: 0, state: 'site', buildPoints: 1 }],
    };
    const frames = giveWorkshops(old).structures.filter(({ kind }) => kind === 'hide_frame');
    expect(frames).toEqual([{ id: 'hide_frame:0', kind: 'hide_frame', position: { x: 6, z: 6 }, yaw: 0, state: 'standing' }]);
  });

  it('is never built by hand, nor offered in the build bar', () => {
    const colony = knowing(createColony(1), 'hides');
    expect(canStartConstruction(colony, 'hide_frame')).toBe(false);
    const offered = selectHudView(colony).buildings.map(({ kind }) => kind);
    for (const kind of ['hide_frame', 'fishing_stand', 'polisher']) expect(offered).not.toContain(kind);
  });

  it('offers the sewing shelter in the build bar, for wood, once hides are known', () => {
    const colony = knowing(createColony(1), 'hides');
    const rich = withStocks(colony, { wood: BALANCE.sewingShelterWood });
    expect(canStartConstruction(rich, 'sewing_shelter')).toBe(true);
    expect(canStartConstruction({ ...rich, knowledge: createColony(1).knowledge }, 'sewing_shelter')).toBe(false);
    expect(selectHudView(rich).buildings.map(({ kind }) => kind)).toContain('sewing_shelter');
  });

  it('leaves a sewing shelter received earlier where it stands', () => {
    const base = giveWorkshops(knowing(createColony(1), 'hides'));
    const old: Colony = {
      ...base,
      structures: [...base.structures, { id: 'sewing_shelter:0', kind: 'sewing_shelter', position: { x: 0, z: -7.5 }, yaw: 0, state: 'standing' }],
    };
    expect(giveWorkshops(old)).toBe(old);
    expect(canStartConstruction(old, 'sewing_shelter')).toBe(false);
  });

  it('tells the reward, and where to see it', () => {
    const events: DomainEvent[] = [{ type: 'knowledgeOpened', id: 'hides', day: 1 }];
    const colony = giveWorkshops(knowing(createColony(1), 'hides'), (event) => events.push(event));
    const news = newsOf(colony, events, []);
    expect(news).toHaveLength(1);
    expect(news[0]!.lines.join(' ')).toContain('Cadeau du savoir : Cadre à peaux.');
    expect(news[0]!.lines.join(' ')).toContain('Bâtissez un atelier de couture');
    const frame = colony.structures.find(({ kind }) => kind === 'hide_frame')!;
    expect(news[0]!.place).toEqual(frame.position);
  });

  it('tells it too when an older game receives its workshops on return', () => {
    const events: DomainEvent[] = [];
    const colony = giveWorkshops(knowing(createColony(1), 'fishing'), (event) => events.push(event));
    const [news] = newsOf(colony, events, []);
    expect(news!.title).toBe('Le savoir Pêche fait son atelier');
    expect(news!.place).toBeDefined();
  });
});
