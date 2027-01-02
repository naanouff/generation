import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, createColony, type Colony } from '../../src/game/colony';
import type { Illness } from '../../src/game/model/illness';
import { agentActionCopy } from '../../src/gameView/agentMarks';
import { colonyView } from '../../src/gameView/colonyView';
import { illnessLines } from '../../src/gameView/illnessLabels';
import { jobStaffing } from '../../src/gameView/jobStaffing';
import { workClipFor, SLEEP_CLIP } from '../../src/gameView/inhabitantClip';
import { createJournal } from '../../src/gameView/journal';
import { selectInspectView } from '../../src/gameView/selection';
import { inspectLines } from '../../src/hud/inspectHud';
import { selectHudView } from '../../src/hud/hudView';
import { careLabel } from '../../src/gameView/illnessLabels';

const YEAR_TWO = BALANCE.lateSummerDays + BALANCE.autumnDays + BALANCE.winterDays + 1;
const fever: Illness = { kind: 'fever', daysLeft: 2.5, care: 0, post: null };
/** Awa a de la fièvre, Tor va bien. */
const camp = (illness: Illness | null = fever): Colony => {
  const base = { ...createColony(1), day: YEAR_TWO, hour: 12 };
  return { ...base, people: base.people.map((person, index) => (index === 0 ? { ...person, illness } : person)) };
};

describe('illness on screen', () => {
  it('names the illness, its cause and its length on the card', () => {
    const colony = camp();
    expect(illnessLines(colony, colony.people[0]!)).toEqual([
      'Fièvre, encore 3 jours : ne travaille pas et perd de la santé',
      'Vient du froid ou de la fatigue',
      'Personne ne la soigne',
    ]);
    const cared = assignJob(colony, 'care', 1);
    expect(illnessLines(cared, cared.people[0]!)[2]).toBe('Tor la soigne : deux fois plus court, deux fois moins dur');
    expect(illnessLines(cared, cared.people[1]!)).toEqual([]);
    expect(inspectLines(selectInspectView(colony, { kind: 'agent', id: colony.people[0]!.id })!)).toContain('Personne ne la soigne');
  });

  it('shows the sick in the people list and how many are tended in the jobs panel', () => {
    const colony = camp();
    expect(selectHudView(colony).people.map(({ illness }) => illness)).toEqual(['Fièvre, encore 3 jours', null]);
    expect(careLabel(jobStaffing(colony, 'care'))).toBe('1 malade');
    expect(careLabel(jobStaffing(assignJob(colony, 'care', 1), 'care'))).toBe('1 / 1 soigné');
    expect(careLabel(jobStaffing(assignJob(camp(null), 'care', 1), 'care'))).toBe('aucun malade');
  });

  it('lays the sick by the fire during the day', () => {
    const view = colonyView(camp()).people[0]!;
    expect(view).toMatchObject({ activity: 'ill', intent: { kind: 'fire' }, job: null });
    expect(workClipFor({ activity: view.activity, nodeKind: null })).toBe(SLEEP_CLIP);
    expect(agentActionCopy(view)).toEqual({ action: 'Malade', detail: 'couché près du feu' });
  });

  it('is written in the journal, with what to do', () => {
    const colony = camp();
    const journal = createJournal(camp(null));
    const id = colony.people[0]!.id;
    journal.recordStep(camp(null), colony, [{ type: 'personFellIll', personId: id, illness: 'fever', day: YEAR_TWO }]);
    journal.recordStep(colony, camp(null), [{ type: 'personRecovered', personId: id, day: YEAR_TWO }]);
    expect(journal.entries.map(({ text }) => text)).toEqual(
      expect.arrayContaining(['Awa tombe malade : fièvre. Vient du froid ou de la fatigue. Mettez quelqu’un au Soin', 'Awa est guérie'])
    );
  });
});
