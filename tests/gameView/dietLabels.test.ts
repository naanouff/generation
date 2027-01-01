import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { createColony, type Colony } from '../../src/game/colony';
import type { ResourceId } from '../../src/game/model/resources';
import { dietLine, mealsTip } from '../../src/gameView/dietLabels';
import { createJournal } from '../../src/gameView/journal';
import { selectHudView } from '../../src/hud/hudView';
import { inspectLines } from '../../src/hud/inspectHud';
import { selectInspectView } from '../../src/gameView/selection';

const YEAR_TWO = BALANCE.lateSummerDays + BALANCE.autumnDays + BALANCE.winterDays + 1;
const ate = (...foods: ResourceId[]): Colony => ({
  ...createColony(1),
  day: YEAR_TWO,
  meals: Array.from({ length: BALANCE.dietWindowDays }, () => foods),
});

describe('meals on screen', () => {
  it('lists what the camp ate, and what it does to health', () => {
    expect(mealsTip(ate('fish'))).toBe('Mangé en 6 jours : poisson. Un seul aliment : la santé ne remonte plus');
    expect(mealsTip(ate('fish', 'dried'))).toBe('Mangé en 6 jours : poisson, séché. Un troisième aliment, et la santé remontera plus vite');
    expect(mealsTip(ate('fish', 'fruit', 'egg'))).toBe('Mangé en 6 jours : poisson, fruits, œufs. Repas variés : la santé remonte plus vite');
  });

  it('says nothing about meals in the first year, nor before the first meal', () => {
    expect(mealsTip({ ...ate('fish'), day: 3 })).toBeNull();
    expect(mealsTip({ ...ate(), meals: [] })).toBeNull();
  });

  it('does not promise anything while the last days are still unknown', () => {
    expect(mealsTip({ ...ate(), meals: [['fish']] })).toBe('Mangé en 1 jour : poisson');
  });

  it('turns the pantry red only when health stops rising', () => {
    expect(selectHudView(ate('dried')).pantry.singleFood).toBe(true);
    expect(selectHudView(ate('dried', 'meat')).pantry.singleFood).toBe(false);
  });

  it('explains on the card why health moves as it does', () => {
    expect(dietLine(ate('fish', 'meat'))).toBeNull();
    const colony = ate('dried');
    const card = selectInspectView(colony, { kind: 'agent', id: colony.people[0]!.id });
    expect(inspectLines(card!)).toContain('Un seul aliment : la santé ne remonte plus');
  });

  it('is written in the journal the day it starts, once', () => {
    const before = ate('fish', 'meat');
    const journal = createJournal(before);
    journal.recordStep(before, ate('fish'), []);
    journal.recordStep(ate('fish'), ate('fish'), []);
    const lines = journal.entries.map(({ text }) => text).filter((text) => text.includes('remonte plus'));
    expect(lines).toEqual(['Le camp ne mange que du poisson depuis 6 jours : la santé ne remonte plus. Rapportez autre chose']);
  });
});
