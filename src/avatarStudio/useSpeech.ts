import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AFTER, mouthAt, mouthTrack, type Mouth } from '../avatar/mouth';
import { phoneticsOf, retimed, speechOf, type Speech } from '../language/speech';
import { translate } from '../language/translate';
import { askVoice, decodeVoice, loadVoices, openSound } from './voiceClient';

/** Une première phrase à essayer : celle que dit Tor au plan 8 de l’intro. */
const FIRST = 'Il y a de l’eau, du bois et de la pierre. On s’arrête ici.';
/** Le silence entre deux tours, en boucle. */
const BREATH = 0.6;
/** La voix de Tor, réglée par l’auteur à l’oreille, avec « Homme 1 ». */
const PITCH = 0.93;
const SPEED = 0.8;
/** Cette voix a été enregistrée dans une petite pièce : on en retire tout l’écho qu’on peut. */
const DRY = 1;

type Voiced = { readonly speech: Speech; readonly sound: AudioBuffer };
const lengthOf = ({ duration }: Speech): number => duration + AFTER + BREATH;

/** Une phrase en français, sa traduction, ses sons, sa voix, et la lecture qui fait bouger la bouche. */
export function useSpeech(tell: (status: string) => void) {
  const [french, setFrench] = useState(FIRST);
  const [speed, setSpeed] = useState(SPEED);
  const [strength, setStrength] = useState(1);
  const [loop, setLoop] = useState(false);
  const [voices, setVoices] = useState<readonly string[]>([]);
  /** La voix choisie, ou `''` : la bouche bouge en silence. */
  const [voice, setVoice] = useState('');
  const [pitch, setPitch] = useState(PITCH);
  const [dry, setDry] = useState(DRY);
  const [preparing, setPreparing] = useState(false);
  /** Les phrases déjà dites, par texte et réglages. */
  const spoken = useRef(new Map<string, Voiced>());
  const playing = useRef<AudioBufferSourceNode | null>(null);
  /** Ce qui se joue, et l’instant où cela a commencé. Null à l’arrêt. */
  const [run, setRun] = useState<{ since: number; speech: Speech; loop: boolean } | null>(null);

  const said = useMemo(() => translate(french), [french]);
  const plain = useMemo(() => speechOf(said.text, speed), [said, speed]);
  const key = JSON.stringify([said.text, voice, pitch, speed, dry]);
  const latest = useRef(key);
  latest.current = key;

  useEffect(() => {
    loadVoices().then(
      (found) => {
        setVoices(found);
        setVoice(found[0] ?? '');
      },
      () => setVoices([])
    );
  }, []);

  const stop = useCallback(() => {
    playing.current?.stop();
    playing.current = null;
    setRun(null);
  }, []);
  // Un autre texte, une autre voix : ce qui se jouait n’est plus ce qui est écrit.
  useEffect(() => stop, [key, loop, stop]);

  const play = async (): Promise<void> => {
    stop();
    if (!voice) return setRun({ since: performance.now() / 1000, speech: plain, loop });
    const sound = openSound();
    setPreparing(true);
    try {
      let voiced = spoken.current.get(key);
      if (!voiced) {
        const answer = await askVoice({ text: said.text, voice, pitch, speed, dry });
        const speech = retimed(plain, answer.letters.map(([, start, end]) => [start, end]), answer.duration);
        voiced = { speech, sound: await decodeVoice(sound, answer, lengthOf(speech)) };
        spoken.current.set(key, voiced);
      }
      // Le texte a changé pendant l’attente.
      if (latest.current !== key) return;
      const source = new AudioBufferSourceNode(sound, { buffer: voiced.sound, loop });
      source.connect(sound.destination);
      source.start();
      playing.current = source;
      setRun({ since: performance.now() / 1000 + (sound.outputLatency || 0), speech: voiced.speech, loop });
      tell('');
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error));
    } finally {
      setPreparing(false);
    }
  };

  /** Ce qui se dit : avec une voix, les moments sont les siens. */
  const speech = run?.speech ?? spoken.current.get(key)?.speech ?? plain;
  const track = useMemo(() => mouthTrack(speech), [speech]);

  /** Où en est la phrase, en secondes, ou null à l’arrêt. */
  const elapsed = useCallback(
    (now: number): number | null => {
      if (!run) return null;
      const passed = now - run.since;
      return run.loop ? passed % lengthOf(run.speech) : passed;
    },
    [run]
  );
  const mouthNow = useCallback(
    (now: number): Mouth | null => {
      const at = elapsed(now);
      return at === null ? null : mouthAt(track, at);
    },
    [elapsed, track]
  );

  useEffect(() => {
    if (!run || run.loop) return;
    const timer = setTimeout(stop, Math.max(0, (run.since + run.speech.duration + AFTER) * 1000 - performance.now()));
    return () => clearTimeout(timer);
  }, [run, stop]);

  return {
    french,
    setFrench,
    speed,
    setSpeed,
    strength,
    setStrength,
    loop,
    setLoop,
    voices,
    voice,
    setVoice,
    pitch,
    setPitch,
    dry,
    setDry,
    preparing,
    said,
    speech,
    phonetics: useMemo(() => phoneticsOf(speech), [speech]),
    playing: run !== null,
    play: () => void play(),
    stop,
    elapsed,
    mouthNow,
  };
}
