import { shotStart } from './evaluate';
import type { Sequence, Shot } from './sequence';

/** Secondes que met le titre à s’effacer, avant la fin du plan. */
const TITLE_OUT = 1;
/** Un peu avant un fondu enchaîné, chaque image se garde : la dernière sera celle qui s’efface. */
const KEEP_BEFORE = 0.15;

/** Ce qui recouvre l’image : du noir, du blanc, ou la dernière image du plan `from`. `amount` va de 0 à 1. */
export type Veil = { kind: 'black' | 'white'; amount: number } | { kind: 'dissolve'; amount: number; from: number };

/** Le noir et le blanc montent puis redescendent autour de la coupe. Le fondu enchaîné part de la coupe. */
export function veilAt(sequence: Sequence, time: number): Veil | null {
  let cut = 0;
  for (const [index, { entry, duration }] of sequence.shots.entries()) {
    if (entry) {
      const since = time - cut;
      if (entry.kind === 'dissolve') {
        if (index > 0 && since >= 0 && since < entry.duration) return { kind: 'dissolve', amount: 1 - smooth(since / entry.duration), from: index - 1 };
      } else if (Math.abs(since) < entry.duration / 2) {
        return { kind: entry.kind, amount: smooth(1 - Math.abs(since) / (entry.duration / 2)) };
      }
    }
    cut += duration;
  }
  return null;
}

/** Le plan dont la dernière image va servir à un fondu enchaîné, juste avant la coupe. */
export function shotToKeep(sequence: Sequence, time: number): number | null {
  const next = sequence.shots.findIndex(({ entry }, index) => {
    const left = shotStart(sequence, index) - time;
    return index > 0 && entry?.kind === 'dissolve' && left > 0 && left <= KEEP_BEFORE;
  });
  return next < 0 ? null : next - 1;
}

/** Où en est le titre : les secondes depuis son début, et ce qu’il en reste à voir, de 0 à 1. Il laisse l’image nue à la fin du plan. */
export type Title = { into: number; amount: number };
export function titleAt({ title, duration }: Pick<Shot, 'title' | 'duration'>, local: number): Title | null {
  if (title === undefined || local < title) return null;
  return { into: local - title, amount: smooth((duration - local) / TITLE_OUT) };
}

function smooth(share: number): number {
  const u = Math.min(1, Math.max(0, share));
  return u * u * (3 - 2 * u);
}
