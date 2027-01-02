import type { SoundTrack } from './cinematic/sequence';

/** Ce que le joueur règle du son. Les volumes vont de 0 à 1. */
export type AudioSettings = {
  muted: boolean;
  master: number;
  music: number;
  noise: number;
  voice: number;
  subtitles: boolean;
};

export type AudioStore = {
  get: () => AudioSettings;
  change: (patch: Partial<AudioSettings>) => void;
  onChange: (listener: (settings: AudioSettings) => void) => void;
};

type AudioStorage = Pick<Storage, 'getItem' | 'setItem'>;

export const AUDIO_KEY = 'tison.audio';
export const DEFAULT_AUDIO: AudioSettings = { muted: false, master: 1, music: 1, noise: 1, voice: 1, subtitles: true };

/** Une valeur absente ou abîmée reprend celle par défaut : un réglage ne doit jamais empêcher de jouer. */
export function readAudio(storage: AudioStorage): AudioSettings {
  let saved: Record<string, unknown> = {};
  try {
    const raw: unknown = JSON.parse(storage.getItem(AUDIO_KEY) ?? '{}');
    if (typeof raw === 'object' && raw !== null) saved = raw as Record<string, unknown>;
  } catch {
    // Illisible, ou stockage fermé.
  }
  const entries = Object.entries(DEFAULT_AUDIO).map(([name, fallback]) => {
    const value = saved[name];
    if (typeof fallback === 'boolean') return [name, typeof value === 'boolean' ? value : fallback];
    return [name, typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback];
  });
  return Object.fromEntries(entries) as AudioSettings;
}

export function createAudioStore(storage: AudioStorage): AudioStore {
  let settings = readAudio(storage);
  const listeners: ((settings: AudioSettings) => void)[] = [];
  return {
    get: () => settings,
    change(patch) {
      settings = { ...settings, ...patch };
      try {
        storage.setItem(AUDIO_KEY, JSON.stringify(settings));
      } catch {
        // Le choix vaut au moins pour cette visite.
      }
      for (const listener of listeners) listener(settings);
    },
    onChange: (listener) => void listeners.push(listener),
  };
}

export function loudnessOf({ muted, master }: AudioSettings): number {
  return muted ? 0 : master;
}

/** Les fonds et les effets sont des bruits : le joueur n’a pas à les distinguer. */
export function trackLevels({ music, noise, voice }: AudioSettings): Record<SoundTrack, number> {
  return { music, voice, ambience: noise, sfx: noise };
}
