import { useCallback, useEffect, useMemo, useState } from 'react';
import { AFTER, mouthAt, mouthTrack, type Mouth } from '../avatar/mouth';
import { phoneticsOf, speechOf } from '../language/speech';
import { translate } from '../language/translate';

/** Une première phrase à essayer : celle que dit Tor au plan 8 de l’intro. */
const FIRST = 'Il y a de l’eau, du bois et de la pierre. On s’arrête ici.';
/** Le silence entre deux tours, en boucle. */
const BREATH = 0.6;

/** Une phrase en français, sa traduction, ses sons, et la lecture qui fait bouger la bouche. */
export function useSpeech() {
  const [french, setFrench] = useState(FIRST);
  const [speed, setSpeed] = useState(1);
  const [strength, setStrength] = useState(1);
  const [loop, setLoop] = useState(false);
  /** L’instant où la lecture a commencé, ou null à l’arrêt. */
  const [since, setSince] = useState<number | null>(null);

  const said = useMemo(() => translate(french), [french]);
  const speech = useMemo(() => speechOf(said.text, speed), [said, speed]);
  const track = useMemo(() => mouthTrack(speech), [speech]);
  const round = speech.duration + AFTER;

  /** Où en est la phrase, en secondes, ou null à l’arrêt. */
  const elapsed = useCallback(
    (now: number): number | null => {
      if (since === null) return null;
      const passed = now - since;
      return loop ? passed % (round + BREATH) : passed;
    },
    [since, loop, round]
  );
  const mouthNow = useCallback(
    (now: number): Mouth | null => {
      const at = elapsed(now);
      return at === null ? null : mouthAt(track, at);
    },
    [elapsed, track]
  );

  useEffect(() => {
    if (since === null || loop) return;
    const timer = setTimeout(() => setSince(null), Math.max(0, (since + round) * 1000 - performance.now()));
    return () => clearTimeout(timer);
  }, [since, loop, round]);

  return {
    french,
    setFrench,
    speed,
    setSpeed,
    strength,
    setStrength,
    loop,
    setLoop,
    said,
    speech,
    phonetics: useMemo(() => phoneticsOf(speech), [speech]),
    playing: since !== null,
    play: () => setSince(performance.now() / 1000),
    stop: () => setSince(null),
    elapsed,
    mouthNow,
  };
}
