import { locateShot, sequenceDuration, shotStart } from './evaluate';
import type { Sequence } from './sequence';

/** Secondes à avancer depuis l’image précédente. Le son n’attend pas : après une saccade, l’image le rattrape. */
export function elapsedFrame(last: number, now: number, sounding: boolean): number {
  return Math.min(sounding ? 1 : 0.1, (now - last) / 1000);
}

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
