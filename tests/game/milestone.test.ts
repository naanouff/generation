import { describe, expect, it } from 'vitest';
import { firstDayOfYear, yearProgress } from '../../src/game/clock';
import { createColony, createPerson, withStandingHuts, type Colony, type Person } from '../../src/game/colony';
import type { DomainEvent } from '../../src/game/kernel/events';
import { announceMilestone, milestoneOf } from '../../src/game/systems/milestone';
import { newsOf } from '../../src/gameView/news';
import { selectHudView } from '../../src/hud/hudView';

const child = (bornYear: number, diedOn: number | null = null): Person => ({
  ...createPerson({ id: `born:${bornYear}`, name: `C${bornYear}`, sex: 'woman', age: 'child', bornYear, parents: null }),
  alive: diedOn === null,
  diedOn,
});

const camp = (day: number, ...children: Person[]): Colony => {
  const colony = createColony(1);
  return { ...colony, day, hour: 0, people: [...colony.people, ...children] };
};

describe('milestone of the era', () => {
  const fourSince = firstDayOfYear(3);

  it('counts nothing while the camp is too small', () => {
    expect(milestoneOf(camp(90))).toMatchObject({ people: 2, peopleNeeded: 4, heldDays: 0, daysNeeded: 24, reachedOn: null });
    expect(milestoneOf(camp(fourSince, child(2)))).toMatchObject({ people: 3, heldDays: 0 });
  });

  it('counts the days held since the fourth inhabitant came', () => {
    const colony = { ...camp(fourSince + 5, child(2), child(3)), hour: 12 };
    expect(milestoneOf(colony)).toMatchObject({ people: 4, heldDays: 5.5, reachedOn: null });
  });

  it('starts again after a death, even when a birth follows', () => {
    const lost = camp(fourSince + 10, child(2), child(3, fourSince + 9));
    expect(milestoneOf(lost)).toMatchObject({ people: 3, heldDays: 0 });
    const again = camp(firstDayOfYear(4) + 2, child(2), child(3, fourSince + 9), child(4));
    expect(milestoneOf(again)).toMatchObject({ people: 4, heldDays: 2, reachedOn: null });
  });

  it('goes on when a birth replaces a death on the same day', () => {
    const spring = firstDayOfYear(4);
    const colony = camp(spring, child(2, spring), child(3), child(4));
    expect(milestoneOf(colony)).toMatchObject({ people: 4, reachedOn: spring });
  });

  it('stays reached once a year was held', () => {
    const colony = camp(200, child(2, 150), child(3, 160));
    expect(milestoneOf(colony)).toMatchObject({ people: 2, heldDays: 24, reachedOn: fourSince + 24 });
  });

  it('ignores a dead whose day was never noted', () => {
    const unknown = { ...child(2), alive: false };
    expect(milestoneOf(camp(fourSince + 3, unknown, child(3)))).toMatchObject({ people: 3, heldDays: 0 });
  });

  it('tells when the count starts, falls back and is reached, once each', () => {
    const told = (before: Colony, after: Colony) => {
      const events: DomainEvent[] = [];
      announceMilestone(before, after, (event) => events.push(event));
      return newsOf(after, events, []).map(({ title }) => title);
    };
    const four = camp(fourSince, child(2), child(3));
    const three = camp(fourSince + 9, child(2), child(3, fourSince + 9));
    const [eve, held] = [23, 24].map((days) => ({ ...four, day: fourSince + days }));
    expect(told(camp(fourSince - 1, child(2)), four)).toEqual(['Vous êtes 4 au camp']);
    expect(told(four, eve!)).toEqual([]);
    expect(told(four, three)).toEqual(['Plus que 3 au camp']);
    expect(told(eve!, held!)).toEqual(['Objectif tenu : 4 habitants pendant une année']);
    expect(told(held!, { ...held!, day: held!.day + 1 })).toEqual([]);
  });

  it('shows the player what to do next', () => {
    const view = (colony: Colony) => selectHudView(colony).milestone;
    expect(view(camp(3)).hint).toContain('Bâtissez une hutte');
    const housed = withStandingHuts(camp(3), 1);
    expect(view(housed).hint).toContain('15 rations');
    const aged = { ...housed, people: housed.people.map((person) => ({ ...person, age: 'elder' as const })) };
    expect(view(aged).hint).toMatch(/^Chaque été, des gens passent/);
    expect(view(camp(fourSince + 5, child(2), child(3)))).toMatchObject({
      reached: false,
      steps: [
        { label: 'Habitants', done: 4, needed: 4 },
        { label: 'Jours tenus', done: 5, needed: 24 },
      ],
    });
    expect(view(camp(fourSince + 24, child(2), child(3)))).toMatchObject({ reached: true });
  });
});

describe('progress of the year', () => {
  it('runs from one spring to the next, with a mark at each season', () => {
    const spring = firstDayOfYear(2);
    expect(yearProgress(spring, 0)).toEqual({ done: 0, seasonStarts: [0, 0.25, 0.5, 0.75] });
    expect(yearProgress(spring + 12, 0).done).toBe(0.5);
    expect(yearProgress(spring + 23, 23).done).toBeCloseTo(1, 1);
  });

  it('fits the first year, which has no spring', () => {
    expect(yearProgress(1, 0).done).toBe(0);
    expect(yearProgress(1, 0).seasonStarts).toHaveLength(3);
    expect(yearProgress(firstDayOfYear(2) - 1, 23.9).done).toBeCloseTo(1, 1);
  });
});
