import { describe, expect, it } from 'vitest';
import { firstDayOfYear } from '../../src/game/clock';
import { createColony, createPerson, type Colony, type HealthCause, type Person, type Sex } from '../../src/game/colony';
import { ending } from '../../src/gameView/ending';

const PARENTS = { mother: 'awa', father: 'tor' };
const born = (name: string, sex: Sex, age: Person['age'] = 'elder'): Person =>
  createPerson({ id: name.toLowerCase(), name, sex, age, bornYear: 2, parents: PARENTS });

const diedOf = (person: Person, cause: HealthCause | 'age', diedOn: number): Person =>
  cause === 'age'
    ? { ...person, alive: false, diedOn }
    : { ...person, alive: false, diedOn, health: 0, wounds: { ...person.wounds, [cause]: 100 } };

const [awa, tor] = createColony(1).people as [Person, Person];
const lost = (day: number, people: Person[]): Colony => ({ ...createColony(1), day, people, outcome: 'lost' });

describe('how a game ends', () => {
  it('tells nothing while the camp lives', () => {
    expect(ending(createColony(1))).toBeNull();
  });

  it('tells a famine of the first winter, and who stays', () => {
    expect(ending(lost(22, [awa, diedOf(tor, 'hunger', 22)]))).toEqual({
      title: 'La faim a vidé le camp',
      lines: [
        'Le camp d’Awa et de Tor a duré 22 jours. Aucun enfant n’y est né.',
        'Mort de faim : Tor (hiver, an 1).',
        'Awa reste seule. Elle prend une braise du foyer et part chercher d’autres gens.',
      ],
    });
  });

  it('says when nobody is left', () => {
    const story = ending(lost(20, [diedOf(awa, 'cold', 20), diedOf(tor, 'cold', 20)]))!;
    expect(story.title).toBe('Le froid a gagné');
    expect(story.lines.slice(1)).toEqual([
      'Morts de froid : Awa (hiver, an 1), Tor (hiver, an 1).',
      'Personne ne reste pour garder le feu.',
    ]);
  });

  it('tells a line that dies out of age, and why no grandchild was born', () => {
    const day = firstDayOfYear(17);
    const story = ending(
      lost(day, [
        diedOf(awa, 'age', firstDayOfYear(10)),
        diedOf(tor, 'age', firstDayOfYear(11)),
        diedOf(born('Sira', 'woman'), 'age', day),
        born('Bran', 'man'),
      ])
    );
    expect(story).toEqual({
      title: 'La lignée s’éteint',
      lines: [
        'Le camp d’Awa et de Tor a duré 16 ans. Deux enfants y sont nés : Sira et Bran.',
        'Frère et sœur, ils n’ont pas eu d’enfant à leur tour.',
        'Morts de vieillesse : Awa (printemps, an 10), Tor (printemps, an 11), Sira (printemps, an 17).',
        'Bran reste seul. Il prend une braise du foyer et part chercher d’autres gens.',
      ],
    });
  });

  it('takes its title from the last death, and keeps every cause', () => {
    const story = ending(
      lost(52, [diedOf(awa, 'thirst', 33), diedOf(tor, 'cold', 52), diedOf(born('Nia', 'woman', 'child'), 'thirst', 34)])
    )!;
    expect(story.title).toBe('Le froid a gagné');
    expect(story.lines[0]).toBe('Le camp d’Awa et de Tor a duré 2 ans. Un enfant y est né : Nia.');
    expect(story.lines).toContain('Mortes de soif : Awa (été, an 2), Nia (été, an 2).');
    expect(story.lines).toContain('Mort de froid : Tor (printemps, an 3).');
  });

  it('spells out how many children were born', () => {
    const children = [born('Nia', 'woman'), born('Bran', 'man'), born('Odo', 'man')];
    const story = ending(lost(52, [diedOf(awa, 'cold', 52), diedOf(tor, 'cold', 52), ...children]))!;
    expect(story.lines[0]).toContain('Trois enfants y sont nés : Nia, Bran et Odo.');
    expect(story.lines[1]).toBe('Frères et sœur, ils n’ont pas eu d’enfant à leur tour.');
  });

  it('does not send a child alone on the road', () => {
    const story = ending(lost(30, [diedOf(awa, 'cold', 30), diedOf(tor, 'cold', 30), born('Nia', 'woman', 'child')]))!;
    expect(story.lines.at(-1)).toBe('Nia reste seule, encore enfant. Des gens de passage l’emmènent avec une braise du foyer.');
  });

  it('leaves the date out when an old save does not know it', () => {
    const story = ending(lost(30, [awa, { ...diedOf(tor, 'cold', 30), diedOn: null }]))!;
    expect(story.lines).toContain('Mort de froid : Tor.');
  });
});
