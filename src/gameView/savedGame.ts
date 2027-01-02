import { BALANCE } from '../game/balance';
import { addStock, assignJob, createColony, emptyAssignments, emptyToll, type Colony, type Person } from '../game/colony';
import { ANIMAL_DEFS } from '../game/model/animals';
import { newOutfit } from '../game/model/clothing';
import { ILLNESSES } from '../game/model/illness';
import { startingKnowledge } from '../game/model/knowledge';
import { FOOD_IDS } from '../game/model/resources';
import { RESOURCE_NODE_DEFS } from '../game/model/resourceNodes';
import { structureDef } from '../game/model/structures';
import { woundsFor } from '../game/systems/needs';
import { takenGround } from '../game/systems/placement';
import { EMPTY_VALLEY_YEAR } from '../game/systems/valleyTally';
import type { Journal, JournalState } from './journal';

/** À augmenter dès qu’une partie d’hier ne se lirait plus telle quelle. */
export const SAVE_FORMAT = 17;
export const SAVE_KEY = 'tison.save';

const HIDE_PILE_RADIUS = 0.8;

/** Jusqu’au format 10, la tenue se lisait à sa seule chaleur. */
type OldPerson = Person & { clothingWarmthC?: number };

export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type SaveRead =
  | { status: 'none' }
  /** Abîmée, ou d’un autre format : elle n’est ni jouée, ni effacée sans l’accord du joueur. */
  | { status: 'unreadable' }
  /** `trails` : les chemins du sol, ou null si la partie a été rangée sans eux. */
  | { status: 'ready'; colony: Colony; journal: JournalState; trails: string | null };

/** Faux quand le navigateur refuse d’écrire : le joueur doit le savoir. */
export function writeGame(storage: SaveStorage, colony: Colony, journal: Journal, trails: string): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify({ format: SAVE_FORMAT, colony, journal: journal.state(), trails }));
    return true;
  } catch {
    return false;
  }
}

export function readGame(storage: SaveStorage): SaveRead {
  let text: string | null = null;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return { status: 'none' };
  }
  if (text === null) return { status: 'none' };
  try {
    const saved = upgraded(JSON.parse(text));
    if (!isRecord(saved) || saved.format !== SAVE_FORMAT) return { status: 'unreadable' };
    const { colony, journal, trails } = saved;
    if (!isColony(colony) || !isJournalState(journal)) return { status: 'unreadable' };
    return { status: 'ready', colony, journal, trails: typeof trails === 'string' ? trails : null };
  } catch {
    return { status: 'unreadable' };
  }
}

export function eraseGame(storage: SaveStorage): void {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    // Un stockage fermé n’a rien gardé.
  }
}

/** Une partie reprend en pause, comme elle s’ouvre. Une ancienne partie pouvait garder la pause comme une vitesse nulle. */
export function resumeColony(colony: Colony): Colony {
  return { ...colony, paused: true, speed: colony.speed || 1 };
}

/** Une vallée ouverte puis refermée sans y toucher ne mérite pas de question au retour. */
export function hasBegun(colony: Colony, journal: Journal): boolean {
  return colony.day > 1 || colony.hour > BALANCE.startHour || journal.entries.length > 1;
}

function upgraded(saved: unknown): unknown {
  return withOneColdSnap(withHighlights(withDepartures(withIllness(withMeals(withFatigue(withOutfits(withSeeds(withSewingShelter(withFishing(withHides(withWounds(withKnowledge(withDeathDays(withValley(withFamilies(saved))))))))))))))));
}

/** Format 16 : le coup de froid se gardait deux fois. Celui de la colonie faisait foi. */
function withOneColdSnap(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 16 || !isRecord(saved.colony) || !isRecord(saved.colony.events)) return saved;
  const { events, coldSnap = events.coldSnap, ...colony } = saved.colony as Record<string, unknown> & { events: Record<string, unknown> };
  return { ...saved, format: 17, colony: { ...colony, events: { ...events, coldSnap } } };
}

/** Format 15 : les moments forts ne se notaient pas. Le récit part de la reprise. */
function withHighlights(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 15 || !isRecord(saved.journal)) return saved;
  return { ...saved, format: 16, journal: { ...saved.journal, highlights: [] } };
}

/** Format 14 : personne ne quittait le camp. */
function withDepartures(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 14 || !isRecord(saved.colony) || !Array.isArray(saved.colony.people)) return saved;
  const people = (saved.colony.people as Person[]).map((person) => ({ ...person, hardDays: 0, leftOn: null }));
  return { ...saved, format: 15, colony: { ...saved.colony, people } };
}

/** Format 13 : ni maladies, ni métier Soin. Le bilan de la journée en cours compte aussi la santé perdue par cause. */
function withIllness(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 13 || !isRecord(saved.colony) || !Array.isArray(saved.colony.people)) return saved;
  const colony = saved.colony as Colony;
  const model = createColony(colony.seed);
  const missing = model.structures.filter(({ id }) => id === 'post:care' && !colony.structures.some((structure) => structure.id === id));
  const healthy = (people: readonly Person[]): Person[] =>
    people.map((person) => ({
      ...person,
      illness: null,
      recoveredOn: null,
      toll: { ...emptyToll(), ...person.toll },
      wounds: { ...emptyToll(), ...person.wounds },
    }));
  const journal = saved.journal as JournalState;
  return {
    ...saved,
    format: 14,
    colony: {
      ...colony,
      people: healthy(colony.people),
      structures: [...colony.structures, ...missing],
      assignments: { ...model.assignments, ...colony.assignments },
    },
    journal: Array.isArray(journal?.tally?.opening) ? { ...journal, tally: { ...journal.tally, opening: healthy(journal.tally.opening) } } : journal,
  };
}

/** Format 12 : les repas ne se notaient pas. Le compte part de la reprise. */
function withMeals(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 12 || !isRecord(saved.colony)) return saved;
  return { ...saved, format: 13, colony: { ...saved.colony, meals: [] } };
}

/** Format 11 : pas de fatigue. Tout le monde repart reposé. */
function withFatigue(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 11 || !isRecord(saved.colony) || !Array.isArray(saved.colony.people)) return saved;
  const people = (saved.colony.people as Person[]).map((person) => ({ ...person, fatigue: 0 }));
  return { ...saved, format: 12, colony: { ...saved.colony, people } };
}

/** Format 10 : une tenue n’était qu’une chaleur, sans usure. Celles des vivants repartent neuves. */
function withOutfits(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 10 || !isRecord(saved.colony) || !Array.isArray(saved.colony.people)) return saved;
  const people = (saved.colony.people as OldPerson[]).map(({ clothingWarmthC = 0, ...person }) => ({
    ...person,
    outfit: person.alive && clothingWarmthC > 0 ? newOutfit() : null,
  }));
  return { ...saved, format: 11, colony: { ...saved.colony, people, usedOutfits: [] } };
}

/** Format 9 : pas de graines. La prochaine venue en apporte. */
function withSeeds(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 9 || !isRecord(saved.colony)) return saved;
  return { ...saved, format: 10, colony: { ...saved.colony, seedsOn: null } };
}

/** Format 8 : on cousait dehors, sans atelier. Qui cousait redevient libre, le temps de le bâtir. */
function withSewingShelter(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 8 || !isRecord(saved.colony)) return saved;
  const colony = saved.colony as Colony;
  return { ...saved, format: 9, colony: assignJob({ ...colony, assignments: { ...emptyAssignments(), ...colony.assignments } }, 'sewing', 0) };
}

/** Format 7 : ni pêche, ni os. Chaque bête à peau a laissé un os, chaque canard un guet sur la berge. */
function withFishing(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 7 || !isRecord(saved.colony)) return saved;
  const colony = saved.colony as Colony;
  const model = createColony(colony.seed);
  const { work } = colony.knowledge;
  const killed = Object.values(colony.valley).reduce((sum, { gameKilled }) => sum + gameKilled, 0);
  const bankDays = Math.max(0, killed - work.hides) * ANIMAL_DEFS.duck.trackDays;
  const missing = model.structures.filter(({ id }) => !colony.structures.some((structure) => structure.id === id));
  return {
    ...saved,
    format: 8,
    colony: {
      ...colony,
      knowledge: { ...colony.knowledge, work: { ...work, bones: work.hides, bankDays } },
      structures: [...colony.structures, ...missing],
      assignments: { ...model.assignments, ...colony.assignments },
    },
  };
}

/**
 * Format 6 : les peaux n’étaient qu’un compte, et le savoir Peaux couvrait tout le monde.
 * Chacun garde sa chaleur en portant une tenue ; les peaux qui restent vont dans leur réserve.
 */
function withHides(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 6 || !isRecord(saved.colony)) return saved;
  const colony = saved.colony as Colony;
  const model = createColony(colony.seed);
  const clothed = colony.knowledge.opened.hides !== undefined;
  const people = colony.people.map((person) => (clothed && person.alive ? { ...person, clothingWarmthC: BALANCE.outfitWarmthC } : person));
  const worn = clothed ? people.filter(({ alive }) => alive).length * BALANCE.hidesPerOutfit : 0;
  const missing = model.structures
    .filter(({ id }) => !colony.structures.some((structure) => structure.id === id))
    .map((structure) => (structure.kind === 'hide_pile' ? { ...structure, position: freeSpotNear(colony, structure.position) } : structure));
  const upgradedColony: Colony = {
    ...colony,
    people,
    structures: [...colony.structures, ...missing],
    assignments: { ...model.assignments, ...colony.assignments },
  };
  return { ...saved, format: 7, colony: addStock(upgradedColony, 'hide', colony.knowledge.work.hides - worn) };
}

/** Le premier endroit libre en s’écartant du point voulu : le joueur a pu bâtir dessus. */
function freeSpotNear(colony: Colony, wanted: { x: number; z: number }): { x: number; z: number } {
  for (let radius = 0; radius <= 10; radius += 0.5) {
    for (let step = 0; step < 16; step += 1) {
      const angle = (step / 16) * Math.PI * 2;
      const spot = { x: wanted.x + Math.cos(angle) * radius, z: wanted.z + Math.sin(angle) * radius };
      if (!takenGround(colony, spot, HIDE_PILE_RADIUS)) return spot;
    }
  }
  return wanted;
}

/** Format 5 : seul le total perdu depuis le début était gardé. Il répartit la santé qui manque. */
function withWounds(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 5 || !isRecord(saved.colony) || !Array.isArray(saved.colony.people)) return saved;
  const people = (saved.colony.people as Person[]).map((person) => ({ ...person, wounds: woundsFor(person.health, person.toll) }));
  return { ...saved, format: 6, colony: { ...saved.colony, people } };
}

/** Format 4 : aucun savoir. Le journal et la vallée disent le travail déjà fait ; il compte. */
function withKnowledge(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 4 || !isRecord(saved.colony) || !isRecord(saved.journal)) return saved;
  const days = Array.isArray(saved.journal.days) ? (saved.journal.days as JournalState['days']) : [];
  const harvested = (id: 'wood' | 'stone'): number => days.reduce((sum, { flows }) => sum + (flows[`${id}:harvest`] ?? 0), 0);
  const years = Object.values((saved.colony.valley ?? {}) as Colony['valley']);
  const hides = years.reduce((sum, { gameKilled }) => sum + gameKilled, 0);
  const knowledge = { ...startingKnowledge(), work: { wood: harvested('wood'), stone: harvested('stone'), hides } };
  return { ...saved, format: 5, colony: { ...saved.colony, knowledge } };
}

/** Format 3 : le jour des morts n’était pas noté. */
function withDeathDays(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 3 || !isRecord(saved.colony) || !Array.isArray(saved.colony.people)) return saved;
  const people = saved.colony.people.map((person: Record<string, unknown>) => ({ ...person, diedOn: null }));
  return { ...saved, format: 4, colony: { ...saved.colony, people } };
}

/** Format 2 : la vallée n’était pas comptée. Le compte part de la reprise, le passé reste inconnu. */
function withValley(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 2 || !isRecord(saved.colony)) return saved;
  return { ...saved, format: 3, colony: { ...saved.colony, valley: {} } };
}

/** Format 1 : Awa et Tor seuls, sans sexe, année de naissance ni parents. */
function withFamilies(saved: unknown): unknown {
  if (!isRecord(saved) || saved.format !== 1 || !isRecord(saved.colony) || !Array.isArray(saved.colony.people)) return saved;
  const starters = createColony(1).people;
  const people = saved.colony.people.map((person: Record<string, unknown>) => ({
    ...starters.find(({ id }) => id === person.id),
    ...person,
  }));
  return { ...saved, format: 2, colony: { ...saved.colony, people } };
}

function isColony(value: unknown): value is Colony {
  if (!isRecord(value) || typeof value.seed !== 'number') return false;
  const model = createColony(value.seed);
  return (
    hasShapeOf(value, model) &&
    everyItem(Object.values(value.valley as object), (year) => hasShapeOf(year, EMPTY_VALLEY_YEAR)) &&
    (value.meals as unknown[]).every((meal) => Array.isArray(meal) && meal.every((food) => FOOD_IDS.includes(food))) &&
    everyItem(value.people, (person) => hasShapeOf(person, model.people[0]!) && isIllness(person.illness)) &&
    everyItem(
      value.structures,
      (structure) =>
        typeof structure.id === 'string' &&
        typeof structure.kind === 'string' &&
        structureDef(structure.kind) !== undefined &&
        isPoint(structure.position)
    ) &&
    everyItem(
      value.resourceNodes,
      (node) => hasShapeOf(node, model.resourceNodes[0]!) && String(node.kind) in RESOURCE_NODE_DEFS && isPoint(node.position)
    ) &&
    everyItem(
      value.animals,
      (animal) => hasShapeOf(animal, model.animals[0]!) && String(animal.kind) in ANIMAL_DEFS && isPoint(animal.home)
    )
  );
}

function isJournalState(value: unknown): value is JournalState {
  if (!isRecord(value)) return false;
  const { tally } = value;
  return (
    everyItem(value.entries, (entry) => typeof entry.text === 'string' && Array.isArray(entry.details)) &&
    everyItem(value.days, (day) => typeof day.day === 'number' && isRecord(day.flows)) &&
    everyItem(value.highlights, (told) => typeof told.day === 'number' && [told.icon, told.title, told.text].every((text) => typeof text === 'string')) &&
    isRecord(tally) &&
    Array.isArray(tally.opening) &&
    isRecord(tally.flows) &&
    isRecord(tally.jobHours) &&
    isRecord(tally.felt) &&
    isRecord(tally.outdoor)
  );
}

/** Chaque champ du modèle est là, du même type. Un champ vide au départ peut s’être rempli depuis. */
function hasShapeOf(value: Record<string, unknown>, model: object): boolean {
  return Object.entries(model).every(([key, expected]) => {
    const actual = value[key];
    if (expected === undefined) return true;
    if (expected === null) return actual !== undefined;
    if (Array.isArray(expected)) return Array.isArray(actual);
    if (isRecord(expected)) return isRecord(actual) && (Object.keys(expected).length === 0 || hasShapeOf(actual, expected));
    return typeof actual === typeof expected;
  });
}

function isIllness(value: unknown): boolean {
  return value === null || (isRecord(value) && ILLNESSES.some((kind) => kind === value.kind) && typeof value.daysLeft === 'number' && typeof value.care === 'number');
}

function everyItem(value: unknown, check: (item: Record<string, unknown>) => boolean): boolean {
  return Array.isArray(value) && value.every((item) => isRecord(item) && check(item));
}

function isPoint(value: unknown): boolean {
  return isRecord(value) && typeof value.x === 'number' && typeof value.z === 'number';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
