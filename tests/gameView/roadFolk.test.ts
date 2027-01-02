import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { firstDayOfYear } from '../../src/game/clock';
import { createColony, withStandingHuts, withStocks, type Colony } from '../../src/game/colony';
import { rallyPoint } from '../../src/game/heat';
import { stepGame } from '../../src/game/kernel/runner';
import { VALLEY } from '../../src/game/model/valley';
import { pendingDilemma } from '../../src/game/systems/events';
import { visitDay } from '../../src/game/systems/visitors';
import { walkerView } from '../../src/gameView/colonyView';
import { createRoadFolk } from '../../src/gameView/roadFolk';
import { bakeCampNavMesh, isOnCampNavMesh } from '../../src/mocup/blockout/valleyNavMesh';
import { bakeValley } from '../../src/mocup/blockout/valleyHeight';
import { answerDilemma } from '../support/answerDilemma';

function morning(hour: number): Colony {
  const camp = withStocks(withStandingHuts(createColony(3), 2), { vegetable: 30, water: 12 });
  const year = { ...camp, day: firstDayOfYear(2) };
  return { ...year, day: visitDay(year), hour, paused: false };
}
/** Le temps passe jusqu’à la question de midi. */
function asked(): Colony {
  let colony = morning(11);
  for (let step = 0; step < 40 && !pendingDilemma(colony); step += 1) colony = stepGame(colony, 0.25).colony;
  return colony;
}

describe('people on the road', () => {
  it('come in on foot during the morning, and only ask at noon', () => {
    const folk = createRoadFolk();
    expect(folk(morning(6))).toEqual([]);
    const walkers = folk(morning(8));
    expect(walkers.length).toBeGreaterThan(0);
    expect(walkers[0]).toMatchObject({ way: 'coming', from: VALLEY.road });
    expect(pendingDilemma(stepGame(morning(8), 0.5).colony)).toBeNull();
    const colony = asked();
    expect(pendingDilemma(colony)?.id).toBe('visitors');
    expect(colony.hour).toBeGreaterThanOrEqual(BALANCE.visitHour);
    expect(folk(colony).map(({ person }) => person.id)).toEqual(walkers.map(({ person }) => person.id));
  });

  it('still asks when a long step jumps over noon', () => {
    const start = { ...morning(8), speed: 1 as const };
    expect(pendingDilemma(stepGame(start, BALANCE.gameDaySeconds).colony)?.id).toBe('visitors');
  });

  it('walk back out the way they came when they are not welcomed, the same people', () => {
    const folk = createRoadFolk();
    const colony = asked();
    const before = folk(colony);
    for (const choice of ['leave', 'share']) {
      const after = folk(stepGame(answerDilemma(colony, choice), 0.1).colony);
      expect(after.map(({ person }) => person.id)).toEqual(before.map(({ person }) => person.id));
      expect(after[0]).toMatchObject({ way: 'leaving', to: VALLEY.road });
      expect(walkerView(after[0]!)).toMatchObject({ loaded: true, intent: { kind: 'road', leaving: true } });
    }
  });

  it('become people of the camp when welcomed, with the same id', () => {
    const folk = createRoadFolk();
    const colony = asked();
    const ids = folk(colony).map(({ person }) => person.id);
    const settled = stepGame(answerDilemma(colony, 'welcome'), 0.1).colony;
    expect(folk(settled)).toEqual([]);
    expect(settled.people.map(({ id }) => id)).toEqual(expect.arrayContaining(ids));
  });

  it('show someone who leaves the camp the morning after', () => {
    const colony = morning(8);
    const day = firstDayOfYear(2) + 1;
    const gone = { ...colony, day, people: colony.people.map((person, index) => (index === 1 ? { ...person, alive: false, leftOn: day - 1 } : person)) };
    expect(createRoadFolk()(gone)).toMatchObject([{ way: 'leaving', person: { id: gone.people[1]!.id, alive: true }, from: rallyPoint(gone) }]);
    expect(createRoadFolk()({ ...gone, day: day + 1 })).toEqual([]);
  });

  it('enter the valley where one can walk', () => {
    bakeCampNavMesh(bakeValley());
    expect(isOnCampNavMesh(VALLEY.road.x, VALLEY.road.z)).toBe(true);
  });
});
