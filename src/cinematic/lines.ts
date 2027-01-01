import written from '../../cinematics/lines.json';
import { AFTER, BEFORE, mouthAt, mouthTrack, type Mouth, type MouthTrack } from '../avatar/mouth';
import { retimed, speechOf } from '../language/speech';
import type { ActorId, Sequence } from './sequence';

/** Une réplique enregistrée : qui la dit, dans la langue puis en français, et quand s’entend chaque lettre. */
type Line = { actor: ActorId; text: string; french: string; duration: number; letters: readonly (readonly [number, number])[] };
export type Spoken = {
  actor: ActorId;
  mouth: Mouth;
};
/** Une phrase courte se dit plus vite qu’elle ne se lit deux fois : son sous-titre reste, en secondes. */
const LINGER = 1.6;

/** Par fichier de `public/sounds/`. `scripts/prepare-sounds.py` écrit cette liste en même temps que les voix. */
export const LINES = written as unknown as Readonly<Record<string, Line>>;

const tracks = new Map<string, MouthTrack>();
function mouthsOf(file: string, { text, letters, duration }: Line): MouthTrack {
  let track = tracks.get(file);
  if (!track) tracks.set(file, (track = mouthTrack(retimed(speechOf(text), letters, duration))));
  return track;
}

/** Ce qui se dit à cet instant de la séquence. Les lèvres suivent la voix posée, même déplacée ou raccourcie. */
export function spokenAt(sequence: Sequence, time: number): Spoken | null {
  let from = 0;
  for (const shot of sequence.shots) {
    for (const { file, track, t, offset, length } of shot.sounds) {
      const line = track === 'voice' ? LINES[file] : undefined;
      const into = time - from - t;
      if (!line || into < -BEFORE || into > length + AFTER) continue;
      return { actor: line.actor, mouth: mouthAt(mouthsOf(file, line), offset + into) };
    }
    from += shot.duration;
  }
  return null;
}

/** Ce qui s’écrit à cet instant : la dernière réplique commencée, jusqu’un peu après sa fin, même au plan suivant. */
export function subtitleAt(sequence: Sequence, time: number): Pick<Line, 'text' | 'french'> | null {
  let from = 0;
  let written: Line | null = null;
  for (const shot of sequence.shots) {
    for (const { file, track, t, length } of shot.sounds) {
      const line = track === 'voice' ? LINES[file] : undefined;
      const into = time - from - t;
      if (line && into >= 0 && into <= length + LINGER) written = line;
    }
    from += shot.duration;
  }
  return written;
}
