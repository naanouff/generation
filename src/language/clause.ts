import { borrowed, isSayable } from './alphabet';
import { beingTense, plain, readingsOf, type Reading, type Tense } from './frenchForms';
import type { Token } from './frenchTokens';
import { LEXICON } from './lexicon';
import { GRAMMAR, NAMES } from './neolithic';

/** Un mot traduit, avec ce qu’il veut dire. */
export type Said = {
  readonly word: string;
  readonly meaning: string;
  /** Le mot français n’est pas au vocabulaire : il est prononcé à la façon de la montagne. */
  readonly unknown?: true;
};

/** `apart` : un article le précède. Un adjectif ne saute pas par-dessus. */
type Part = Said & { readonly role: 'noun' | 'adjective' | 'owner' | 'count' | 'verb' | 'other'; readonly apart?: boolean };
type Person = 'me' | 'you' | 'one' | 'we' | 'all' | 'they';

const PERSONS: Readonly<Record<Person, Said>> = {
  me: { word: GRAMMAR.me, meaning: 'je' },
  you: { word: GRAMMAR.you, meaning: 'tu' },
  one: { word: GRAMMAR.one, meaning: 'il, elle' },
  we: { word: GRAMMAR.me + GRAMMAR.many, meaning: 'nous' },
  all: { word: GRAMMAR.you + GRAMMAR.many, meaning: 'vous' },
  they: { word: GRAMMAR.one + GRAMMAR.many, meaning: 'ils, elles' },
};
const table = <Value>(rows: readonly [string, Value][]): ReadonlyMap<string, Value> =>
  new Map(rows.flatMap(([words, value]) => words.split(' ').map((word): [string, Value] => [word, value])));

const SUBJECTS = table<Person>([["je j'", 'me'], ['tu', 'you'], ['il elle', 'one'], ['on nous', 'we'], ['vous', 'all'], ['ils elles', 'they']]);
/** Devant le verbe en français, après lui dans la langue. `null` : le mot disparaît. */
const OBJECTS = table<Person | null>([["me m'", 'me'], ["te t'", 'you'], ["le la l' lui", 'one'], ['nous', 'we'], ['vous', 'all'], ['les leur', 'they'], ["se s' y en", null]]);
const ALONE = table<Person>([['moi', 'me'], ['toi', 'you'], ['lui', 'one'], ['eux', 'they']]);
const OWNERS = table<Person>([['mon ma mes', 'me'], ['ton ta tes', 'you'], ['son sa ses', 'one'], ['notre nos', 'we'], ['votre vos', 'all'], ['leur leurs', 'they']]);

const ARTICLES = new Set(['le', 'la', 'les', "l'", 'un', 'une', 'du', 'des']);
const POINTING = new Set(['ce', 'cet', 'cette', 'ces']);
const THIS = new Set(['ce', "c'", 'ça', 'cela', 'ceci']);
/** Après eux vient une chose, pas un geste. */
const BEFORE_NOUN = new Set(['de', "d'", 'en', 'à', 'sans', 'par', 'avec', 'dans', 'sur', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix']);
const ASKING = new Set(['qui', 'quoi', 'où', 'quand', 'comment', 'pourquoi', 'combien', 'quel']);
const JOINING = new Set(['et', 'ou', 'mais', 'si', 'car', 'parce-que', 'donc', 'alors', 'puis', 'ensuite', 'comme', 'quand', 'lorsque']);
/** « il faut », « il pleut » : personne ne fait rien. */
const NOBODY = new Set(['falloir', 'pleuvoir', 'neiger', 'geler']);
const TENSES: ReadonlyMap<string, Tense> = table([['a fait', 'now'], ['avait faisait', 'past'], ['aura aurait fera', 'future']]);

const known = (lemma: string, meaning = lemma): Said => ({ word: LEXICON.find(({ meanings }) => meanings.includes(lemma))!.word, meaning });
const THING = known('chose');
const PEOPLE = known('gens');
const DIGITS = ['un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];

/** 37 se dit « trois dix sept ». */
function counted(count: number): Said[] {
  if (count >= 1000) return [];
  const many = (times: number, unit: string): Said[] => (times === 0 ? [] : [...(times > 1 ? [known(DIGITS[times - 1]!)] : []), known(unit)]);
  const units = count % 10;
  return [...many(Math.floor(count / 100), 'cent'), ...many(Math.floor(count / 10) % 10, 'dix'), ...(units > 1 ? [known(DIGITS[units - 1]!)] : [])];
}

/** Lit une proposition française, de gauche à droite, et la redit dans l’ordre de la langue. */
class Clause {
  private readonly parts: Part[] = [];
  private subject: Person | null = null;
  /** Où commence le dernier verbe dit, marques comprises. */
  private verbAt = -1;
  private negated = false;
  /** Un « ne » attend son verbe. */
  private not = false;
  private asked = false;
  /** L’auxiliaire, ou « aller », tant qu’on ne sait pas s’il vaut pour lui-même. */
  private waiting: { kind: 'have' | 'be' | 'go'; tense: Tense; said: Said | null } | null = null;
  private objects: Said[] = [];
  private apart = false;

  public constructor(
    private readonly tokens: readonly Token[],
    private readonly asks: boolean
  ) {}

  public read(): Said[] {
    this.tokens.forEach((token, at) => this.hear(token, at));
    this.settle();
    const said = nounsFirst(this.parts);
    if (this.asks && !this.asked && said.length > 0) said.push({ word: GRAMMAR.question, meaning: 'question' });
    return said;
  }

  private hear(token: Token, at: number): void {
    const { text } = token;
    const next = this.tokens[at + 1]?.text ?? '';
    const name = NAMES.find((one) => plain(one) === text);
    if (name) this.thing({ word: name, meaning: name });
    else if (this.refuses(text) || this.hearPerson(token, at) || this.hearSmallWord(text, next)) return;
    else if (/^\d+$/.test(text)) for (const said of counted(Number(text))) this.push('count', said);
    else if (text.includes('_')) {
      const [verb, form] = text.split('_') as [string, string];
      this.act(verb === 'être' ? null : known('exister', 'il y a'), TENSES.get(form)!);
    } else if (!this.isBeing(text)) this.hearWord(token, at);
  }

  private refuses(text: string): boolean {
    if (text === 'ne' || text === "n'") this.not = true;
    else if (text === 'non') this.push('other', { word: GRAMMAR.not, meaning: 'non' });
    else if (['pas', 'point', 'aucun', 'aucune'].includes(text)) this.refuse();
    else if (text === 'jamais') this.refuse(known('toujours'));
    else if (text === 'rien') this.refuse(THING);
    else if (text === 'plus' && (this.not || this.negated)) this.refuse(known('encore'));
    else if (text === 'personne') this.refuse(PEOPLE);
    else return false;
    return true;
  }

  /** « pas » nie le verbe d’avant, même quand « ne » n’a pas été dit. */
  private refuse(also?: Said): void {
    if (!this.negated) {
      if (this.waiting || this.verbAt < 0) this.not = true;
      else this.parts.splice(this.verbAt, 0, { word: GRAMMAR.not, meaning: 'ne pas', role: 'other' });
      this.negated = true;
    }
    if (also) this.parts.push({ ...also, role: 'other' });
  }

  private hearPerson({ text, tied }: Token, at: number): boolean {
    const beforeVerb = this.subject !== null && this.verbAt < 0;
    const subject = SUBJECTS.get(text);
    if (tied) {
      const after = ALONE.get(text) ?? OBJECTS.get(text);
      if (after) this.settle();
      if (after) this.parts.push({ ...PERSONS[after], role: 'other' });
      else if (subject) this.askWith(subject);
      return Boolean(after || subject);
    }
    if (subject && !(beforeVerb && OBJECTS.has(text))) {
      this.settle();
      if (text !== 'il' || !this.isNobody(at)) this.push('other', PERSONS[subject]);
      this.subject = subject;
      this.verbAt = -1;
      return true;
    }
    if (OBJECTS.has(text) && this.isVerbNext(at) && (!ARTICLES.has(text) || this.leadsToVerb(at))) {
      const person = OBJECTS.get(text);
      // « je me lève », « on s’arrête » : la langue ne redit pas la même personne.
      if (person && (person !== this.subject || person === 'one')) this.objects.push(PERSONS[person]);
      return true;
    }
    const alone = ALONE.get(text);
    if (alone) this.push('other', PERSONS[alone]);
    return alone !== undefined;
  }

  /** « viens-tu ? » : la personne passe devant son verbe. */
  private askWith(person: Person): void {
    const said: Part = { ...PERSONS[person], role: 'other' };
    if (this.waiting || this.verbAt < 0) this.parts.push(said);
    else this.parts.splice(this.verbAt++, 0, said);
    this.subject = person;
  }

  private hearSmallWord(text: string, next: string): boolean {
    if (['de', "d'", 'du', 'des'].includes(text)) {
      this.settle();
      // Entre deux noms, « de » dit à qui est la chose. Ailleurs, « de l’eau » n’est que de l’eau.
      const owns = ['noun', 'adjective', 'owner'].includes(this.parts.at(-1)?.role ?? '') && !isInfinitive(next);
      if (owns) this.push('other', { word: GRAMMAR.of, meaning: 'de' });
      this.apart = true;
    } else if (ARTICLES.has(text)) {
      this.settle();
      this.apart = true;
    } else if (POINTING.has(text) && (beingTense(next) ?? 'participle') === 'participle') this.push('owner', { word: GRAMMAR.this, meaning: 'ce' });
    else if (THIS.has(text)) {
      this.push('other', { word: GRAMMAR.this, meaning: 'cela' });
      this.subject = 'one';
    } else if (OWNERS.has(text)) this.push('owner', PERSONS[OWNERS.get(text)!]);
    else if (text === 'que' || text === "qu'" || (text === 'qui' && this.parts.at(-1)?.role === 'noun')) {
      if (this.parts.length === 0 && this.asks) return this.hearWord({ text: 'quoi', capital: false, tied: false }, 0), true;
      const starts = this.parts.length === 0;
      if (!starts) this.push('other', { word: GRAMMAR.that, meaning: 'que' });
      this.begin();
      // « le feu qui brûle » : le verbe arrive tout de suite.
      if (text === 'qui') this.subject = 'one';
    } else return text === 'à' && isInfinitive(next);
    return true;
  }

  private isBeing(text: string): boolean {
    const tense = beingTense(text);
    // « été » est d’abord une saison.
    if (!tense || (tense === 'participle' && this.waiting?.kind !== 'have')) return false;
    if (tense !== 'participle') this.settle();
    this.waiting = { kind: 'be', tense: tense === 'participle' ? 'past' : tense, said: null };
    return true;
  }

  private hearWord({ text, capital }: Token, at: number): void {
    const reading = this.choose(readingsOf(text), this.tokens[at - 1]?.text ?? '');
    if (!reading) {
      const word = borrowed(text);
      if (isSayable(word)) this.thing({ word: capital ? word[0]!.toUpperCase() + word.slice(1) : word, meaning: text, unknown: true });
      return;
    }
    if (reading.entry.nature === 'verb') return this.hearVerb(reading);
    const { entry, lemma, plural } = reading;
    // « il a bien dormi » : l’auxiliaire attend encore son verbe.
    const later = entry.nature === 'other' && this.tokens.slice(at + 1, at + 3).some((token) => readingsOf(token.text).some(({ tense }) => tense === 'participle'));
    if (!later) this.settle();
    if (ASKING.has(lemma)) this.asked = true;
    const word = plural && entry.word !== PEOPLE.word ? entry.word + GRAMMAR.many : entry.word;
    if (entry.nature === 'noun') return this.thing({ word, meaning: lemma });
    this.parts.push({ word, meaning: lemma, role: DIGITS.includes(lemma) || lemma === 'dix' || lemma === 'cent' ? 'count' : entry.nature, apart: this.apart });
    this.apart = false;
    if (JOINING.has(lemma)) this.begin();
  }

  private hearVerb({ entry, lemma, tense }: Reading): void {
    const said = { word: entry.word, meaning: lemma };
    const { waiting } = this;
    if (lemma === 'avoir' && tense !== 'infinitive' && tense !== 'participle') {
      this.settle();
      this.waiting = { kind: 'have', tense: tense!, said };
    } else if (lemma === 'aller' && tense === 'now' && this.subject) {
      this.settle();
      this.waiting = { kind: 'go', tense, said };
    } else if (waiting?.kind === 'go' && tense === 'infinitive') this.act(said, 'future');
    else if (waiting && waiting.kind !== 'go' && tense === 'participle') this.act(said, 'past');
    else {
      this.settle();
      if (tense === 'participle') this.push('adjective', said);
      else this.act(said, tense!);
    }
  }

  private thing(said: Said): void {
    this.push('noun', said);
    if (this.verbAt < 0) this.subject ??= 'one';
  }

  private push(role: Part['role'], said: Said): void {
    this.settle();
    this.parts.push({ ...said, role, apart: this.apart });
    this.apart = false;
  }

  /** Dit un verbe, ses marques devant et les personnes derrière. Le verbe être n’a pas de mot : il ne laisse que ses marques. */
  private act(verb: Said | null, tense: Tense): void {
    this.waiting = null;
    this.verbAt = this.parts.length;
    this.negated = this.not;
    if (this.not) this.parts.push({ word: GRAMMAR.not, meaning: 'ne pas', role: 'other' });
    if (tense === 'past') this.parts.push({ word: GRAMMAR.past, meaning: 'passé', role: 'other' });
    if (tense === 'future') this.parts.push({ word: GRAMMAR.future, meaning: 'à venir', role: 'other' });
    if (verb) this.parts.push({ ...verb, role: 'verb' });
    this.parts.push(...this.objects.map((said): Part => ({ ...said, role: 'other' })));
    this.objects = [];
    this.not = false;
  }

  /** Rien n’est venu après l’auxiliaire : il vaut pour lui-même. */
  private settle(): void {
    if (this.waiting) this.act(this.waiting.said, this.waiting.tense);
  }

  private begin(): void {
    this.subject = null;
    this.verbAt = -1;
    this.negated = false;
  }

  private isNobody(at: number): boolean {
    const verb = this.tokens.slice(at + 1).find(({ text }) => !OBJECTS.has(text) && text !== 'ne' && text !== "n'");
    return NOBODY.has(readingsOf(verb?.text ?? '')[0]?.lemma ?? '');
  }

  private isVerbNext(at: number): boolean {
    const next = this.tokens.slice(at + 1).find(({ text }) => !OBJECTS.has(text))?.text ?? '';
    return beingTense(next) !== null || readingsOf(next).some(({ entry, tense }) => entry.nature === 'verb' && tense !== 'participle');
  }

  /** « il la porte » ou « la porte » : devant un mot double, il faut déjà quelqu’un qui agit. */
  private leadsToVerb(at: number): boolean {
    if ((this.subject && this.verbAt < 0 && !this.waiting) || this.not || this.objects.length > 0) return true;
    return readingsOf(this.tokens[at + 1]?.text ?? '').every(({ entry }) => entry.nature === 'verb');
  }

  private choose(readings: readonly Reading[], before: string): Reading | undefined {
    const order = this.expected(before);
    const rank = ({ entry, tense }: Reading): number => {
      const place = order.indexOf(tense === 'participle' ? 'participle' : entry.nature);
      return place < 0 ? order.length : place;
    };
    return [...readings].sort((one, other) => rank(one) - rank(other))[0];
  }

  /** Ce qui a le plus de chances de venir ici. */
  private expected(before: string): readonly string[] {
    const last = this.parts.at(-1)?.role;
    if (this.waiting?.kind === 'have') return ['participle', 'noun', 'other', 'adjective'];
    if (this.waiting?.kind === 'be') return ['adjective', 'other', 'participle', 'noun'];
    if (this.apart || last === 'owner' || BEFORE_NOUN.has(before)) return ['noun', 'adjective', 'other', 'verb'];
    if (this.not || this.objects.length > 0) return ['verb', 'noun', 'adjective'];
    if (this.subject && this.verbAt < 0) return last === 'noun' ? ['verb', 'adjective', 'other', 'participle'] : ['verb', 'other', 'noun', 'adjective'];
    if (last === 'noun') return ['adjective', 'other', 'participle', 'verb'];
    if (last === 'adjective') return ['noun', 'adjective', 'other', 'verb'];
    return ['other', 'verb', 'noun', 'adjective'];
  }
}

function isInfinitive(text: string): boolean {
  const readings = readingsOf(text);
  return readings.length > 0 && readings.every(({ tense }) => tense === 'infinitive');
}

/** « un autre hiver », « mon feu » : dans la langue, la chose d’abord, ce qu’on en dit ensuite, à qui elle est pour finir. */
function nounsFirst(parts: readonly Part[]): Said[] {
  const ordered: Part[] = [];
  const all = LEXICON.find(({ meanings }) => meanings.includes('tout'))!.word;
  for (const part of parts) {
    let from = ordered.length;
    let { apart } = part;
    while (part.role === 'noun' && from > 0) {
      const before = ordered[from - 1]!;
      // « tous les gens » : seul « tout » passe par-dessus l’article.
      if (!['adjective', 'owner', 'count'].includes(before.role) || (apart && before.word !== all)) break;
      apart = before.apart;
      from -= 1;
    }
    const about = ordered.splice(from);
    ordered.push(...about.filter(({ role }) => role === 'count'), part, ...about.filter(({ role }) => role === 'adjective'), ...about.filter(({ role }) => role === 'owner'));
  }
  return ordered.map(({ word, meaning, unknown }) => ({ word, meaning, ...(unknown ? { unknown } : {}) }));
}

export function readClause(tokens: readonly Token[], asks: boolean): Said[] {
  return new Clause(tokens, asks).read();
}
