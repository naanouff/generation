import type { Person } from '../game/colony';
import { rollFor } from '../game/rng';
import castFile from '../../avatars/cast.json';
import { parseCast, type CastMember } from './cast';
import { LOWEST_AVATAR, PLAIN_AVATAR, TRAITS, type Avatar } from './traits';

export type Tint = readonly [number, number, number];

export const STATURE_SPAN = 0.05;

/** Ceux dont l’histoire fixe le visage, tels que le studio d’avatar les a réglés. Le jeu et les cut scenes lisent la même fiche. */
export const CAST: ReadonlyMap<string, CastMember> = readCast();

function readCast(): Map<string, CastMember> {
  const parsed = parseCast(castFile);
  if (!parsed.ok) throw new Error(parsed.error);
  return new Map(parsed.cast.map((person) => [person.id, person]));
}

/** L’écart possible entre un enfant et le mélange de ses parents. */
const DRIFT = 0.4;

type Kin = Pick<Person, 'id' | 'parents'>;

/** L’avatar d’une personne, le même à chaque lecture : rien ne s’enregistre dans la partie. */
export function avatarOf(person: Kin, people: readonly Kin[], seed: number): Avatar {
  return born(person, people, seed, new Map());
}

/** `known` évite de remonter deux fois la même branche d’une longue lignée. */
function born(person: Kin, people: readonly Kin[], seed: number, known: Map<string, Avatar>): Avatar {
  const found = CAST.get(person.id)?.avatar ?? known.get(person.id);
  if (found) return found;
  const avatar = inherited(person, people, seed, known);
  known.set(person.id, avatar);
  return avatar;
}

function inherited(person: Kin, people: readonly Kin[], seed: number, known: Map<string, Avatar>): Avatar {
  const roll = (trait: string): number => rollFor(seed, `${person.id}:avatar:${trait}`);
  const parents = [person.parents?.mother, person.parents?.father].flatMap((id) => people.find((one) => one.id === id) ?? []);
  const [mother, father] = parents.map((parent) => born(parent, people, seed, known));
  if (!mother || !father) return traits((trait) => between(LOWEST_AVATAR[trait], 1, roll(trait)));
  return traits((trait) => {
    const mixed = between(mother[trait], father[trait], roll(trait));
    const drift = between(-DRIFT, DRIFT, roll(`${trait}:drift`));
    return Math.min(1, Math.max(LOWEST_AVATAR[trait], mixed + drift));
  });
}

export function statureScale({ stature }: Avatar): number {
  return 1 + stature * STATURE_SPAN;
}

const PALE: Tint = [1.12, 1.17, 1.22];
const DARK: Tint = [0.36, 0.25, 0.2];
const BLACK: Tint = [0.3, 0.34, 0.42];
const BLOND: Tint = [4, 5.2, 5];
const RED: Tint = [2.1, 1.05, 0.7];

/** Ce qui multiplie la couleur peinte de la peau. */
export function skinTint({ skin }: Avatar): Tint {
  return toward(skin < 0 ? PALE : DARK, Math.abs(skin));
}

/** Ce qui multiplie la couleur peinte des cheveux. Le roux s’efface sur les cheveux noirs. */
export function hairTint({ hair, red }: Avatar): Tint {
  const shade = toward(hair < 0 ? BLACK : BLOND, Math.abs(hair));
  const copper = toward(RED, red * Math.min(1, 1 + hair) * 0.6);
  return [shade[0] * copper[0], shade[1] * copper[1], shade[2] * copper[2]];
}

/** Du plus foncé au plus clair : brun noir, brun, noisette, vert, gris, bleu. En lumière linéaire. */
const EYES: readonly (readonly [number, Tint])[] = [
  [-1, [0.022, 0.009, 0.004]],
  [-0.3, [0.16, 0.06, 0.018]],
  [0.2, [0.27, 0.14, 0.03]],
  [0.5, [0.13, 0.17, 0.07]],
  [0.75, [0.16, 0.24, 0.27]],
  [1, [0.09, 0.2, 0.37]],
];

/** La couleur de l’iris, et la part qu’elle prend sur celle du modèle : rien à zéro. */
export function eyeTint({ eyes }: Avatar): readonly [number, number, number, number] {
  const next = Math.max(1, EYES.findIndex(([at]) => at >= eyes));
  const [[from, low], [to, high]] = [EYES[next - 1]!, EYES[next]!];
  const mix = (axis: 0 | 1 | 2): number => between(low[axis], high[axis], (eyes - from) / (to - from));
  return [mix(0), mix(1), mix(2), Math.min(1, Math.abs(eyes) * 8)];
}

function toward(tint: Tint, share: number): Tint {
  return [tint[0] ** share, tint[1] ** share, tint[2] ** share];
}

function between(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

function traits(read: (trait: keyof Avatar) => number): Avatar {
  return Object.fromEntries(TRAITS.map((trait) => [trait, read(trait)])) as Avatar;
}
