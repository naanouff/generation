import { LEXICON, type Entry } from './lexicon';

export type Tense = 'now' | 'past' | 'future' | 'infinitive' | 'participle';
/** Ce que peut être un mot français : le même s’écrit parfois pour deux choses, comme « la porte » et « il porte ». */
export type Reading = { readonly entry: Entry; readonly lemma: string; readonly tense?: Tense; readonly plural?: boolean };

/** Au présent, tout ce qui ne suit pas la règle. Puis le début de l’imparfait, celui du futur, et le participe. */
const IRREGULAR = `
être: suis es est sommes êtes sont sois soit soyons soyez soient | ét | ser | été
avoir: ai as a avons avez ont aie aies ait ayons ayez aient | av | aur | eu
aller: vais vas va allons allez vont aille ailles aillent | all | ir | allé
faire: fais fait faisons faites font fasse fasses fassent | fais | fer | fait
dire: dis dit disons dites disent dise dises | dis | dir | dit
venir: viens vient venons venez viennent vienne viennes | ven | viendr | venu
revenir: reviens revient revenons revenez reviennent revienne | reven | reviendr | revenu
devenir: deviens devient devenons devenez deviennent devienne | deven | deviendr | devenu
souvenir: souviens souvient souvenons souvenez souviennent | souven | souviendr | souvenu
tenir: tiens tient tenons tenez tiennent tienne | ten | tiendr | tenu
partir: pars part partons partez partent parte | part | partir | parti
dormir: dors dort dormons dormez dorment dorme | dorm | dormir | dormi
sentir: sens sent sentons sentez sentent sente | sent | sentir | senti
courir: cours court courons courez courent coure | cour | courr | couru
mourir: meurs meurt mourons mourez meurent meure | mour | mourr | mort
ouvrir: ouvre ouvres ouvrons ouvrez ouvrent | ouvr | ouvrir | ouvert
offrir: offre offres offrons offrez offrent | offr | offrir | offert
cueillir: cueille cueilles cueillons cueillez cueillent | cueill | cueiller | cueilli
accueillir: accueille accueilles accueillons accueillez accueillent | accueill | accueiller | accueilli
prendre: prends prend prenons prenez prennent prenne prennes | pren | prendr | pris
apprendre: apprends apprend apprenons apprenez apprennent apprenne | appren | apprendr | appris
comprendre: comprends comprend comprenons comprenez comprennent comprenne | compren | comprendr | compris
mettre: mets met mettons mettez mettent mette | mett | mettr | mis
battre: bats bat battons battez battent batte | batt | battr | battu
combattre: combats combat combattons combattez combattent | combatt | combattr | combattu
abattre: abats abat abattons abattez abattent abatte | abatt | abattr | abattu
suivre: suis suit suivons suivez suivent suive | suiv | suivr | suivi
vivre: vis vit vivons vivez vivent vive vives | viv | vivr | vécu
survivre: survis survit survivons survivez survivent survive | surviv | survivr | survécu
boire: bois boit buvons buvez boivent boive | buv | boir | bu
croire: crois croit croyons croyez croient croie | croy | croir | cru
voir: vois voit voyons voyez voient voie | voy | verr | vu
savoir: sais sait savons savez savent sache saches sachent sachez sachons | sav | saur | su
connaître: connais connaît connait connaissons connaissez connaissent connaisse | connaiss | connaîtr | connu
naître: nais naît nait naissons naissez naissent naisse | naiss | naîtr | né
vouloir: veux veut voulons voulez veulent veuille veuillez | voul | voudr | voulu
pouvoir: peux peut pouvons pouvez peuvent puisse puisses puissent | pouv | pourr | pu
devoir: dois doit devons devez doivent doive | dev | devr | dû
falloir: faut faille | fall | faudr | fallu
pleuvoir: pleut pleuve pleuvent | pleuv | pleuvr | plu
asseoir: assieds assied asseyons asseyez asseyent assois assoit | assey | assiér | assis
craindre: crains craint craignons craignez craignent craigne | craign | craindr | craint
éteindre: éteins éteint éteignons éteignez éteignent éteigne | éteign | éteindr | éteint
construire: construis construit construisons construisez construisent construise | construis | construir | construit
cuire: cuis cuit cuisons cuisez cuisent cuise | cuis | cuir | cuit
rire: ris rit rions riez rient rie | ri | rir | ri
perdre: perds perd perdons perdez perdent perde | perd | perdr | perdu
descendre: descends descend descendons descendez descendent descende | descend | descendr | descendu
attendre: attends attend attendons attendez attendent attende | attend | attendr | attendu
entendre: entends entend entendons entendez entendent entende | entend | entendr | entendu
répondre: réponds répond répondons répondez répondent réponde | répond | répondr | répondu
`;

const PAST_ENDINGS = ['ais', 'ait', 'ions', 'iez', 'aient'];
const FUTURE_ENDINGS = ['ai', 'as', 'a', 'ons', 'ez', 'ont', ...PAST_ENDINGS];

type Forms = [string, Tense][];

const genders = (participle: string): string[] => [participle, `${participle}e`, participle.endsWith('s') ? participle : `${participle}s`, `${participle}es`];

function built(now: readonly string[], past: string, future: string, participle: string): Forms {
  return [
    ...now.map((form): [string, Tense] => [form, 'now']),
    ...PAST_ENDINGS.map((end): [string, Tense] => [past + end, 'past']),
    [`${past}ant`, 'now'],
    ...FUTURE_ENDINGS.map((end): [string, Tense] => [future + end, 'future']),
    ...genders(participle).map((form): [string, Tense] => [form, 'participle']),
  ];
}

const irregulars = new Map(
  IRREGULAR.trim()
    .split('\n')
    .map((line): [string, Forms] => {
      const [verb, rest] = line.split(': ') as [string, string];
      const [now, past, future, participle] = rest.split(' | ') as [string, string, string, string];
      return [verb, built(now.split(' '), past, future, participle)];
    })
);

/** « lever » donne « lève », « protéger » « protège », « appeler » « appelle », « nettoyer » « nettoie ». */
function beforeSilentE(stem: string): string {
  if (/pel$/.test(stem)) return `${stem}l`;
  if (/[ou]y$/.test(stem)) return `${stem.slice(0, -1)}i`;
  return stem.replace(/[eé]([^aeiouyéè]|[cq]h|gu)$/, 'è$1');
}

function regular(verb: string): Forms {
  if (verb.endsWith('ir')) {
    const stem = verb.slice(0, -1);
    return built(['s', 't', 'ssons', 'ssez', 'ssent', 'sse', 'sses'].map((end) => stem + end), `${stem}ss`, verb, stem);
  }
  const stem = verb.slice(0, -2);
  const light = beforeSilentE(stem);
  // « mangeons », « commençons » : le son reste devant a et o.
  const soft = stem.replace(/g$/, 'ge').replace(/c$/, 'ç');
  return [
    ...built([`${light}e`, `${light}es`, `${light}ent`, `${soft}ons`, `${stem}ez`], soft, `${light}er`, `${stem}é`),
    [`${stem}ions`, 'past'],
    [`${stem}iez`, 'past'],
    ...FUTURE_ENDINGS.map((end): [string, Tense] => [verb + end, 'future']),
  ];
}

export function formsOf(verb: string): Forms {
  return [[verb, 'infinitive'], ...(irregulars.get(verb) ?? regular(verb))];
}

const PLURALS: Readonly<Record<string, string>> = { œil: 'yeux', tout: 'tous' };
const FEMININES: Readonly<Record<string, string>> = {
  beau: 'belle', nouveau: 'nouvelle', vieux: 'vieille', sec: 'sèche', blanc: 'blanche', doux: 'douce', long: 'longue', bon: 'bonne',
  gros: 'grosse', las: 'lasse', bas: 'basse', faux: 'fausse', ancien: 'ancienne', gentil: 'gentille', pareil: 'pareille', quel: 'quelle',
};
const BEFORE_VOWEL: Readonly<Record<string, string>> = { beau: 'bel', nouveau: 'nouvel', vieux: 'vieil' };

function pluralOf(word: string): string {
  if (PLURALS[word]) return PLURALS[word];
  if (/[sxz]$/.test(word)) return word;
  if (/(eau|eu|œu)$/.test(word) && word !== 'bleu') return `${word}x`;
  return word.endsWith('al') ? `${word.slice(0, -1)}ux` : `${word}s`;
}

function feminineOf(word: string): string {
  if (FEMININES[word]) return FEMININES[word];
  if (word.endsWith('e')) return word;
  if (word.endsWith('eux')) return `${word.slice(0, -1)}se`;
  if (word.endsWith('if')) return `${word.slice(0, -1)}ve`;
  return word.endsWith('er') ? `${word.slice(0, -2)}ère` : `${word}e`;
}

/** « œ » et « oe », les apostrophes, les majuscules : une seule écriture. */
export function plain(word: string): string {
  return word.toLowerCase().normalize('NFC').replace(/œ/g, 'oe').replace(/’/g, "'");
}

function readAll(): Map<string, Reading[]> {
  const index = new Map<string, Reading[]>();
  const add = (form: string, reading: Reading): void => {
    const held = index.get(plain(form)) ?? [];
    // « finis » est au présent avant d’être un participe : chaque verbe ne se lit qu’une fois par temps.
    if (!held.some(({ entry, tense }) => entry === reading.entry && tense === reading.tense)) held.push(reading);
    index.set(plain(form), held);
  };
  for (const entry of LEXICON) {
    for (const lemma of entry.meanings) {
      if (entry.nature === 'verb') for (const [form, tense] of formsOf(lemma)) add(form, { entry, lemma, tense });
      else add(lemma, { entry, lemma });
      if (entry.nature === 'noun') add(pluralOf(lemma), { entry, lemma, plural: true });
      if (entry.nature === 'adjective' || lemma === 'quel') {
        const feminine = feminineOf(lemma);
        for (const form of [pluralOf(lemma), feminine, `${feminine}s`, BEFORE_VOWEL[lemma]]) if (form) add(form, { entry, lemma });
      }
    }
  }
  return index;
}

const READINGS = readAll();
const NONE: readonly Reading[] = [];

export function readingsOf(form: string): readonly Reading[] {
  return READINGS.get(plain(form)) ?? NONE;
}

const BEING = new Map(irregulars.get('être')!);
/** Le temps du verbe être, qui n’a pas de mot dans la langue. */
export function beingTense(form: string): Tense | null {
  return plain(form) === 'être' ? 'infinitive' : (BEING.get(plain(form)) ?? null);
}
