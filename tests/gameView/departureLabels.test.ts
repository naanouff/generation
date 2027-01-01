import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { createColony, createPerson, emptyToll, type Colony, type Person } from '../../src/game/colony';
import { departureLines } from '../../src/gameView/departureLabels';
import { ending } from '../../src/gameView/ending';
import { createJournal } from '../../src/gameView/journal';
import { newsOf } from '../../src/gameView/news';
import { familyLines } from '../../src/gameView/peopleLabels';
import { selectHudView } from '../../src/hud/hudView';

const bran = (extra: Partial<Person> = {}): Person => ({
  ...createPerson({ id: 'bran', name: 'Bran', sex: 'man', age: 'adult', bornYear: -2, parents: null }),
  arrivedOn: 30,
  health: 30,
  wounds: { ...emptyToll(), cold: 50, hunger: 20 },
  ...extra,
});
const camp = (person: Person): Colony => {
  const colony = createColony(1);
  return { ...colony, day: 60, people: [...colony.people, person] };
};
const gone = bran({ alive: false, leftOn: 60 });

describe('what the player reads about departures', () => {
  it('warns with a card: who, why, how long, and what to do', () => {
    const colony = camp(bran({ hardDays: BALANCE.hardLifeDays }));
    expect(newsOf(colony, [{ type: 'personThinksOfLeaving', personId: 'bran', day: 60 }], [])).toEqual([
      {
        icon: 'footprints',
        title: 'Bran pense à partir',
        lines: [
          'Sa santé reste sous 40 depuis 6 jours, surtout à cause du froid.',
          'Il partira dans 3 jours, sauf si sa santé remonte. Tant qu’elle remonte, il attend.',
          'Il lui faut un feu, une hutte et une tenue de peau.',
        ],
      },
    ]);
  });

  it('tells who left and who stays', () => {
    expect(newsOf(camp(gone), [{ type: 'personLeft', personId: 'bran', day: 60 }], [])[0]).toMatchObject({ title: 'Bran a quitté le camp' });
    expect(newsOf(camp(bran()), [{ type: 'personStays', personId: 'bran', day: 60 }], [])[0]).toMatchObject({ title: 'Bran reste au camp' });
  });

  it('writes it all in the journal', () => {
    const colony = camp(gone);
    const journal = createJournal(createColony(1));
    journal.recordStep(createColony(1), colony, [
      { type: 'personThinksOfLeaving', personId: 'bran', day: 60 },
      { type: 'personLeft', personId: 'bran', day: 60 },
      { type: 'personStays', personId: 'bran', day: 60 },
    ]);
    const told = journal.entries.map(({ kind, text }) => `${kind} ${text}`);
    expect(told).toContain('warning Bran pense à partir');
    expect(told).toContain('warning Bran a quitté le camp');
    expect(told).toContain('info Bran reste au camp');
  });

  it('counts down on the card of the inhabitant', () => {
    expect(departureLines(bran({ hardDays: 3 }))).toEqual([]);
    expect(departureLines(bran({ hardDays: 8 }))).toEqual(['Pense à partir : dans 1 jour, sauf si sa santé remonte']);
  });

  it('shows the gone as gone, not as dead', () => {
    const [, , person] = selectHudView(camp(gone)).people;
    expect(person).toMatchObject({ alive: false, left: true });
    const child = createPerson({ id: 'runa', name: 'Runa', sex: 'woman', age: 'adolescent', bornYear: 2, parents: { mother: 'awa', father: 'bran' } });
    const colony = { ...camp(gone), people: [...camp(gone).people, { ...child, alive: false, leftOn: 60 }] };
    expect(familyLines(colony.people, colony.people[0]!)).toEqual(['Enfant : Runa (partie)']);
  });

  it('tells the gone apart from the dead at the end', () => {
    const [awa, tor] = createColony(1).people as [Person, Person];
    const dead = { ...tor, alive: false, diedOn: 70, health: 0, wounds: { ...emptyToll(), hunger: 100 } };
    const story = ending({ ...createColony(1), day: 70, people: [awa, dead, { ...gone, leftOn: 72 }], outcome: 'lost' })!;
    expect(story.title).toBe('La faim a vidé le camp');
    expect(story.lines.some((line) => line.startsWith('Parti : Bran ('))).toBe(true);
    expect(story.lines.filter((line) => line.startsWith('Mort')).join()).not.toContain('Bran');
  });
});
