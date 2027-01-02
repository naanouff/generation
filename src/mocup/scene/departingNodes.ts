import type { Colony } from '../../game/colony';
import { isTree, plantStage } from '../../game/model/plants';
import type { ResourceNodeInstance, ResourceNodeKind } from '../../game/model/resourceNodes';

type Place = { x: number; z: number };
type Departure = { node: ResourceNodeInstance; away: Place; age: number };
/** Ce que l’arbre montre pendant sa chute. `drop` : ce qu’il s’est enfoncé, en mètres. */
export type Falling = { at: Place; away: Place; lean: number; drop: number };
/** Un arbre qui touche le sol, ou un rocher qui s’effrite. */
export type Departed = { node: ResourceNodeInstance; away: Place };

const FALL_SECONDS = 1.5;
const LIE_SECONDS = 1.6;
const SINK_SECONDS = 0.9;
const TREE_SECONDS = FALL_SECONDS + LIE_SECONDS + SINK_SECONDS;
/** Ses branches l’empêchent de se coucher tout à fait. */
const LYING = 1.45;
const SINK_METERS = 1.6;
/** Le rocher reste le temps que la poussière le cache. */
const CRUMBLE_SECONDS = 0.35;
/** À la fin d’un défrichage, plusieurs arbres partent ensemble : ils tombent l’un après l’autre. */
const APART_SECONDS = 0.35;
/** Un plus grand saut du temps est une autre partie, ou une partie reprise : rien n’y tombe. */
const LONGEST_STEP_HOURS = 3;

export type Departures = {
  /** Ce qu’il faut dessiner : les gisements de la partie, et ceux qui s’en vont. Le même tableau tant que rien ne bouge. */
  drawn: (colony: Colony) => readonly ResourceNodeInstance[];
  /** Un arbre frappé tombera du côté opposé au bûcheron. */
  struck: (at: Place, away: Place) => void;
  step: (seconds: number) => { falling: Falling[]; departed: Departed[] };
  clear: () => void;
};

/** L’arbre part lentement, puis s’abat. */
export function fallAt(age: number): { lean: number; drop: number } {
  const fallen = Math.min(1, Math.max(0, age / FALL_SECONDS));
  const sunk = Math.min(1, Math.max(0, (age - FALL_SECONDS - LIE_SECONDS) / SINK_SECONDS));
  return { lean: LYING * fallen ** 3, drop: SINK_METERS * sunk ** 2 };
}

export function createDepartures(): Departures {
  let leaving: Departure[] = [];
  let seen: { colony: Colony; list: readonly ResourceNodeInstance[]; leaving: readonly Departure[] } | null = null;
  const blows = new Map<string, Place>();

  const gone = (before: Colony, now: Colony): ResourceNodeInstance[] => {
    const hours = (now.day - before.day) * 24 + now.hour - before.hour;
    if (now.seed !== before.seed || hours < 0 || hours > LONGEST_STEP_HOURS) return [];
    const kinds = new Map(now.resourceNodes.map(({ id, kind }) => [id, kind]));
    return before.resourceNodes.filter((node) => kinds.get(node.id) !== node.kind && leavesSlowly(node));
  };

  return {
    drawn(colony) {
      if (seen && seen.colony.resourceNodes !== colony.resourceNodes) {
        const left = gone(seen.colony, colony);
        if (left.length > 0) {
          leaving = [...leaving, ...left.map((node, index) => ({ node, away: blows.get(keyOf(node.position)) ?? sideOf(node), age: -index * APART_SECONDS }))];
          for (const { position } of left) blows.delete(keyOf(position));
        }
      }
      const same = seen?.colony.resourceNodes === colony.resourceNodes && seen.leaving === leaving;
      const list = same ? seen!.list : leaving.length === 0 ? colony.resourceNodes : [...colony.resourceNodes, ...leaving.map(({ node }) => node)];
      seen = { colony, list, leaving };
      return list;
    },
    struck(at, away) {
      blows.set(keyOf(at), away);
    },
    step(seconds) {
      const falling: Falling[] = [];
      const departed: Departed[] = [];
      for (const departure of leaving) {
        const { node, away } = departure;
        const before = departure.age;
        departure.age += seconds;
        const tree = isTree(node.kind);
        const shock = tree ? FALL_SECONDS : 0;
        if (seconds > 0 && before <= shock && departure.age > shock) departed.push({ node, away });
        if (tree && departure.age > 0) falling.push({ at: node.position, away, ...fallAt(departure.age) });
      }
      const left = leaving.filter(({ node, age }) => age < (isTree(node.kind) ? TREE_SECONDS : CRUMBLE_SECONDS));
      if (left.length < leaving.length) leaving = left;
      return { falling, departed };
    },
    clear() {
      if (leaving.length > 0) leaving = [];
      blows.clear();
    },
  };
}

export const isRock = (kind: ResourceNodeKind): boolean => kind === 'stone_boulder' || kind === 'stone_outcrop';

/** Une pousse, un champignon ou une carotte s’en vont sans bruit. */
function leavesSlowly(node: ResourceNodeInstance): boolean {
  return isRock(node.kind) || (isTree(node.kind) && plantStage(node) !== 'shoot');
}

const keyOf = ({ x, z }: Place): string => `${x},${z}`;

/** Personne ne l’a frappé : il tombe d’un côté qui lui est propre. */
function sideOf({ yaw }: ResourceNodeInstance): Place {
  return { x: Math.cos(yaw), z: Math.sin(yaw) };
}
