import { HOOK_SHARE } from '../mocup/blockout/fishClip';

/** Les gestes dont le contact s’entend et se voit. */
export type Gesture = 'axe' | 'pick' | 'mallet' | 'pluck' | 'uproot' | 'draw' | 'hook';
/** Tout ce qui s’entend et se voit : les gestes, l’arbre qui touche le sol et le rocher qui s’effrite. */
export type Shock = Gesture | 'fall' | 'crumble';

/** Un contact dans un clip : son instant, en secondes ou en part du clip, et sa force de 0 à 1. */
type Contact = { at: number; strength: number };
/** Où en est un clip. */
export type Playing = { clip: string; time: number; duration: number };

/** Instants mesurés sur la tête de l’outil, ou sur la main nue : là où elle s’arrête net. */
const CONTACTS: Record<Exclude<Gesture, 'hook'>, readonly Contact[]> = {
  axe: [{ at: 0.75, strength: 1 }, { at: 1.95, strength: 0.6 }, { at: 2.85, strength: 0.8 }],
  pick: [{ at: 1.6, strength: 1 }],
  mallet: [{ at: 1.12, strength: 1 }],
  pluck: [{ at: 1.2, strength: 0.8 }, { at: 2.75, strength: 1 }],
  uproot: [{ at: 2.4, strength: 1 }],
  draw: [{ at: 1.2, strength: 1 }],
};

/** Le métier dit le geste : ramasser, puiser et coudre se jouent avec le même clip. */
export function gestureOf(activity: string | undefined, clip: string): Gesture | null {
  switch (activity) {
    case 'wood':
      return clip === 'coupe_arbre_hache' ? 'axe' : null;
    case 'stone':
      return clip === 'Heavy_Hammer_Swing' ? 'pick' : null;
    case 'building':
      return clip === 'Attack' ? 'mallet' : null;
    case 'gathering':
      if (clip === 'Pull_Radish') return 'uproot';
      return clip === 'Collect_Object' ? 'pluck' : null;
    case 'water':
      return clip === 'Collect_Object' ? 'draw' : null;
    case 'fishing':
      return clip === 'Fish_Rod' ? 'hook' : null;
    default:
      return null;
  }
}

/** Les forces des contacts franchis entre deux images du même clip, qui tourne en boucle. */
export function contactsBetween(gesture: Gesture, before: Playing | undefined, now: Playing): number[] {
  if (!before || before.clip !== now.clip) return [];
  const contacts = gesture === 'hook' ? [{ at: HOOK_SHARE * now.duration, strength: 1 }] : CONTACTS[gesture];
  const looped = now.time < before.time;
  return contacts
    .filter(({ at }) => (looped ? at > before.time || at <= now.time : at > before.time && at <= now.time))
    .map(({ strength }) => strength);
}
