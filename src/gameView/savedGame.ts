import { BALANCE } from '../game/balance';
import { createColony, type Colony, type Person } from '../game/colony';
import { ANIMAL_DEFS } from '../game/model/animals';
import { startingKnowledge } from '../game/model/knowledge';
import { RESOURCE_NODE_DEFS } from '../game/model/resourceNodes';
import { structureDef } from '../game/model/structures';
import { woundsFor } from '../game/systems/needs';
import { EMPTY_VALLEY_YEAR } from '../game/systems/valleyTally';
import type { Journal, JournalState } from './journal';

/** À augmenter dès qu’une partie d’hier ne se lirait plus telle quelle. */
export const SAVE_FORMAT = 6;
export const SAVE_KEY = 'tison.save';

type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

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

/** Une partie reprend en pause, comme elle s’ouvre. */
export function resumeColony(colony: Colony): Colony {
  return { ...colony, paused: true };
}

/** Une vallée ouverte puis refermée sans y toucher ne mérite pas de question au retour. */
export function hasBegun(colony: Colony, journal: Journal): boolean {
  return colony.day > 1 || colony.hour > BALANCE.startHour || journal.entries.length > 1;
}

function upgraded(saved: unknown): unknown {
  return withWounds(withKnowledge(withDeathDays(withValley(withFamilies(saved)))));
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
    everyItem(value.people, (person) => hasShapeOf(person, model.people[0]!)) &&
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

function everyItem(value: unknown, check: (item: Record<string, unknown>) => boolean): boolean {
  return Array.isArray(value) && value.every((item) => isRecord(item) && check(item));
}

function isPoint(value: unknown): boolean {
  return isRecord(value) && typeof value.x === 'number' && typeof value.z === 'number';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
