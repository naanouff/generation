import { describe, expect, it } from 'vitest';
import { isSayable } from '../../src/language/alphabet';
import { translate } from '../../src/language/translate';

const said = (french: string) => translate(french).text;

describe('from French to the language of the mountain', () => {
  it('says the two lines of Tor in the intro', () => {
    expect(said('Un autre hiver ici, et on meurt aussi.')).toBe('Surko olta ino, e min muna uli.');
    expect(said('Il y a de l’eau, du bois et de la pierre. On s’arrête ici.')).toBe('Eku nalu, karu e kora. Min tolma ino.');
  });

  it('puts the thing first, then what is said of it, then whose it is', () => {
    expect(said('mes deux petits chiens')).toBe('To warpun miki mi');
    expect(said('la hache de mon père')).toBe('Taka na tapa mi');
    expect(said('tous les gens')).toBe('Wari omi');
  });

  it('marks what is past, what will come, and what is not', () => {
    expect(said('Il mange. Il a mangé. Il mangera. Il va manger.')).toBe('Sa namu. Sa ta namu. Sa so namu. Sa so namu.');
    expect(said('Je ne dors pas. Je n’ai pas dormi. Je dors pas.')).toBe('Mi ma sopi. Mi ma ta sopi. Mi ma sopi.');
    expect(said('Le feu ne brûle plus.')).toBe('Pauma ma paura wiri.');
  });

  it('has no word for being, but keeps its time', () => {
    expect(said('Le feu est chaud. Le feu était chaud. Le feu n’est pas chaud.')).toBe('Pauma pasa. Pauma ta pasa. Pauma ma pasa.');
  });

  it('tells a thing from a gesture written the same', () => {
    expect(said('Il porte la porte.')).toBe('Sa tupa turna.');
    expect(said('Cet été, il fera chaud.')).toBe('Salma ko, so pasa.');
  });

  it('moves persons after the verb, and drops the one who acts on himself', () => {
    expect(said('Je te vois. Je me lève. Donne-moi du pain !')).toBe('Mi mira ti. Mi elu. Tona mi tunpa!');
  });

  it('ends a question with its mark, unless a word already asks', () => {
    expect(said('As-tu mangé ?')).toBe('Ti ta namu ka?');
    expect(said('Est-ce que tu viens ?')).toBe('Ti awi ka?');
    expect(said('Où est Awa ?')).toBe('Olo Awa?');
    expect(said('Que fais-tu ?')).toBe('Kara ti kani?');
  });

  it('borrows what it has no word for, and says so', () => {
    const { text, unknown } = translate('Mon ordinateur est vieux.');
    expect(text).toBe('Ortinater mi tanko.');
    expect(unknown).toEqual(['ordinateur']);
  });

  it('always gives words that can be said', () => {
    for (const text of ['', '…', '37 bœufs', 'constructor toString', 'L’Œuvre d’Élodie, à Aÿ !', '— Hé ? «Zut»', 'pas', 'ne', 'qui que quoi', 'a a a été']) {
      for (const { word } of translate(text).words) expect(isSayable(word), `${text}: ${word}`).toBe(true);
    }
  });
});
