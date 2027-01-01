import written from '../../cinematics/lines.json';
import { AFTER, BEFORE, mouthAt, mouthTrack, type Mouth, type MouthTrack } from '../avatar/mouth';
import { retimed, speechOf } from '../language/speech';
import type { ActorId, Sequence } from './sequence';

/** Une réplique enregistrée : qui la dit, dans la langue puis en français, et quand s’entend chaque lettre. */
type Line = { actor: ActorId; text: string; french: string; duration: number; letters: readonly (readonly [number, number])[] };
export type Spoken = {
  actor: ActorId;
  mouth: Mouth;
  /** Nul quand la bouche se prépare ou se referme, sans rien dire. */
  subtitle: Pick<Line, 'text' | 'french'> | null;
};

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
      return { actor: line.actor, mouth: mouthAt(mouthsOf(file, line), offset + into), subtitle: into >= 0 && into <= length ? line : null };
    }
    from += shot.duration;
  }
  return null;
}
