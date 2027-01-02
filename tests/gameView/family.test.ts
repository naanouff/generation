import { describe, expect, it } from 'vitest';
import { createColony, createPerson, type Colony, type Person, type Sex } from '../../src/game/colony';
import { selectInspectView } from '../../src/gameView/selection';
import { inspectLines } from '../../src/hud/inspectHud';

const born = (name: string, sex: Sex, parents: Person['parents'] = null): Person =>
  createPerson({ id: name.toLowerCase(), name, sex, age: 'adult', bornYear: 2, parents });

const campWith = (...people: Person[]): Colony => {
  const colony = createColony(1);
  return { ...colony, people: [...colony.people, ...people] };
};

/** Les lignes de famille : tout ce qui suit l’âge, les besoins et la température. */
function familyLines(colony: Colony, id: string): string[] {
  return inspectLines(selectInspectView(colony, { kind: 'agent', id })!).slice(3);
}

const sira = born('Sira', 'woman', { mother: 'awa', father: 'tor' });
const bran = born('Bran', 'man', { mother: 'awa', father: 'tor' });
const guest = born('Milo', 'man');
const grandson = born('Odo', 'man', { mother: 'sira', father: 'milo' });

describe('the family on the inspect sheet', () => {
  it('names the parents of a child of the camp', () => {
    const colony = campWith(sira, bran);
    expect(familyLines(colony, 'sira')).toEqual(['Fille d’Awa et de Tor']);
    expect(familyLines(colony, 'bran')).toEqual(['Fils d’Awa et de Tor']);
  });

  it('says that a grandchild descends from the first couple', () => {
    expect(familyLines(campWith(sira, guest, grandson), 'odo')).toEqual([
      'Fils de Sira et de Milo',
      'Descend d’Awa et de Tor',
    ]);
  });

  it('names only the founder a person really descends from', () => {
    const half = born('Nia', 'woman', { mother: 'awa', father: 'milo' });
    const child = born('Teo', 'man', { mother: 'nia', father: 'dov' });
    const colony = campWith(guest, half, born('Dov', 'man'), child);
    expect(familyLines(colony, 'nia')).toEqual(['Fille d’Awa et de Milo', 'Enfant : Teo']);
    expect(familyLines(colony, 'teo')).toEqual(['Fils de Nia et de Dov', 'Descend d’Awa']);
  });

  it('lists the children of a parent, and says who died', () => {
    expect(familyLines(campWith(sira), 'tor')).toEqual(['Enfant : Sira']);
    expect(familyLines(campWith({ ...sira, alive: false }, bran), 'awa')).toEqual(['Enfants : Sira (morte), Bran']);
  });

  it('adds nothing for a person without a known family', () => {
    expect(familyLines(campWith(guest), 'milo')).toEqual([]);
  });
});
