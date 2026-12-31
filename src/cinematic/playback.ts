import { locateShot, sequenceDuration, shotStart } from './evaluate';
import type { Sequence } from './sequence';

/** Avance la tête de lecture. En boucle, elle reste dans le plan courant ; sinon elle s’arrête à la fin. */
export function advancePlayhead(
  sequence: Sequence,
  time: number,
  elapsed: number,
  loopShot: boolean
): { time: number; playing: boolean } {
  if (loopShot) {
    const { shotIndex, local } = locateShot(sequence, time);
    const duration = sequence.shots[shotIndex]!.duration;
    return { time: shotStart(sequence, shotIndex) + ((local + elapsed) % duration), playing: true };
  }
  const end = sequenceDuration(sequence);
  const next = time + elapsed;
  return next >= end ? { time: end, playing: false } : { time: next, playing: true };
}
