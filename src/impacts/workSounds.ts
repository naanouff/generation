import { loudnessOf, type AudioSettings, type AudioStore } from '../audioSettings';
import { readSound } from '../soundPack';
import type { Shock } from './gestures';
import { computedTake } from './noises';
import { WORK_TAKES } from './workTakes';

/** D’où l’on écoute : l’œil de la caméra, et sa droite au sol. */
export type Ear = { x: number; y: number; z: number; right: { x: number; z: number } };
export type Strike = { gesture: Shock; x: number; y: number; z: number; strength: number };
export type WorkSounds = {
  /** À l’entrée dans la partie, après un geste du joueur : le navigateur refuse le son avant. */
  prepare: () => void;
  strike: (strike: Strike, ear: Ear) => void;
};

const VOLUMES: Record<Shock, number> = { axe: 0.9, pick: 0.75, mallet: 0.7, pluck: 0.35, uproot: 0.5, draw: 0.5, hook: 0.45, fall: 1, crumble: 0.8 };
const COMPUTED_TAKES = 4;
/** À cette distance, un geste a perdu la moitié de sa force. */
const HALF_DISTANCE = 18;
const FAINTEST = 0.04;
const MAX_VOICES = 8;
/** Deux coups du même métier plus serrés que cela ne font qu’un seul bruit. */
const APART_SECONDS = 0.06;

export function nearness(distance: number): number {
  return 1 / (1 + (distance / HALF_DISTANCE) ** 2);
}

/** Les bruits du travail, placés dans la vallée. */
export function createWorkSounds(
  audio: AudioStore,
  open: () => AudioContext = () => new AudioContext(),
  read: (file: string) => Promise<ArrayBuffer> = readSound,
  random: () => number = Math.random
): WorkSounds {
  let context: AudioContext | null = null;
  let bus: GainNode | null = null;
  let voices = 0;
  const takes = new Map<Shock, AudioBuffer[]>();
  const last = new Map<Shock, { take: number; at: number }>();
  const level = (settings: AudioSettings): number => settings.noise * loudnessOf(settings);
  audio.onChange((settings) => {
    if (bus) bus.gain.value = level(settings);
  });

  const load = async (from: AudioContext, gesture: Shock): Promise<void> => {
    const bank = await Promise.all(
      WORK_TAKES[gesture].map((file) => read(file).then((bytes) => from.decodeAudioData(bytes)).catch(() => null))
    );
    const found = bank.filter((take) => take !== null);
    takes.set(gesture, found.length > 0 ? found : Array.from({ length: COMPUTED_TAKES }, (_, take) => computed(from, gesture, take)));
  };

  return {
    prepare() {
      if (context) return;
      try {
        context = open();
      } catch {
        // Un navigateur sans son : la partie se joue en silence.
        return;
      }
      bus = context.createGain();
      bus.gain.value = level(audio.get());
      bus.connect(context.destination);
      for (const gesture of Object.keys(WORK_TAKES) as Shock[]) void load(context, gesture);
    },
    strike({ gesture, x, y, z, strength }, ear) {
      const choices = takes.get(gesture);
      if (!context || !bus || !choices || voices >= MAX_VOICES || level(audio.get()) === 0) return;
      const [dx, dy, dz] = [x - ear.x, y - ear.y, z - ear.z];
      const distance = Math.hypot(dx, dy, dz);
      const volume = nearness(distance) * VOLUMES[gesture] * strength;
      const before = last.get(gesture);
      if (volume < FAINTEST || (before && context.currentTime - before.at < APART_SECONDS)) return;
      if (context.state === 'suspended') void context.resume();

      // Jamais deux fois de suite la même prise, quand il y en a plusieurs.
      const step = 1 + Math.floor(random() * Math.max(1, choices.length - 1));
      const take = ((before?.take ?? 0) + step) % choices.length;
      last.set(gesture, { take, at: context.currentTime });
      const [source, gain, pan] = [context.createBufferSource(), context.createGain(), context.createStereoPanner()];
      source.buffer = choices[take]!;
      source.playbackRate.value = 0.92 + random() * 0.16;
      gain.gain.value = volume;
      pan.pan.value = (0.7 * (dx * ear.right.x + dz * ear.right.z)) / Math.max(distance, 1);
      source.connect(gain).connect(pan).connect(bus);
      voices += 1;
      source.onended = () => {
        voices -= 1;
        pan.disconnect();
      };
      source.start();
    },
  };
}

function computed(context: AudioContext, gesture: Shock, take: number): AudioBuffer {
  const sound = computedTake(gesture, take, context.sampleRate);
  const buffer = context.createBuffer(1, sound.length, context.sampleRate);
  buffer.copyToChannel(sound, 0);
  return buffer;
}
