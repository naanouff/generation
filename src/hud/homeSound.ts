import { packOf, readSound } from '../soundPack';
import { loudnessOf, type AudioSettings, type AudioStore } from '../audioSettings';

/** La part d’un lecteur audio dont l’accueil se sert. */
export type Tune = Pick<HTMLAudioElement, 'loop' | 'volume' | 'pause'> & {
  play: () => Promise<void>;
  onended: ((...args: never[]) => unknown) | null;
};

export type HomeSound = {
  /** Depuis un geste du joueur : le navigateur refuse le son avant. */
  enter: () => void;
  leave: () => void;
  /** La page passe derrière une autre, ou revient. */
  hide: (hidden: boolean) => void;
};

type Track = { file: string; volume: number; kind: 'music' | 'noise' };

const SONG: Track = { file: 'ecran-titre.opus', volume: 0.8, kind: 'music' };
const AMBIENCE: readonly Track[] = [
  { file: 'banque-foyer.opus', volume: 0.35, kind: 'noise' },
  { file: 'banque-vent-doux.opus', volume: 0.3, kind: 'noise' },
];
export const HOME_SOUNDS: readonly string[] = [SONG, ...AMBIENCE].map(({ file }) => file);
const FADE_STEP_MS = 50;
const FADE_STEPS = 24;

function volumeOf({ volume, kind }: Track, settings: AudioSettings): number {
  return volume * settings[kind] * loudnessOf(settings);
}

/** La chanson, une seule fois par visite, puis le feu et le vent : la musique reste rare. */
export function mountHomeSound(audio: AudioStore, open: (file: string) => Tune = openTune): HomeSound {
  let sung = false;
  let playing: { tune: Tune; track: Track }[] = [];

  const start = (track: Track, loop: boolean): Tune => {
    const tune = open(track.file);
    Object.assign(tune, { volume: volumeOf(track, audio.get()), loop });
    playing.push({ tune, track });
    run(tune);
    return tune;
  };
  const ambience = (): void => {
    playing = [];
    for (const noise of AMBIENCE) start(noise, true);
  };
  const fadeOut = ({ tune }: { tune: Tune }): void => {
    const step = tune.volume / FADE_STEPS;
    tune.onended = null;
    const timer = setInterval(() => {
      tune.volume = Math.max(0, tune.volume - step);
      if (tune.volume > step / 2) return;
      clearInterval(timer);
      tune.pause();
    }, FADE_STEP_MS);
  };
  audio.onChange((settings) => {
    for (const { tune, track } of playing) tune.volume = volumeOf(track, settings);
  });

  return {
    enter() {
      if (playing.length > 0) return;
      if (sung) return ambience();
      sung = true;
      start(SONG, false).onended = ambience;
    },
    leave() {
      playing.forEach(fadeOut);
      playing = [];
    },
    hide(hidden) {
      for (const { tune } of playing) {
        if (hidden) tune.pause();
        else run(tune);
      }
    },
  };
}

/** La chanson se lit en arrivant. Un bruit de la banque sort de son paquet au premier appel. */
function openTune(file: string): Tune {
  if (!packOf(file)) return new Audio(`/sounds/${file}`);
  const audio = new Audio();
  const [play, pause] = [audio.play.bind(audio), audio.pause.bind(audio)];
  let [wanted, url] = [false, ''];
  audio.play = async () => {
    wanted = true;
    if (!url) audio.src = url = URL.createObjectURL(new Blob([await readSound(file)], { type: 'audio/ogg' }));
    // Le joueur a pu partir pendant la lecture.
    if (wanted) await play();
  };
  audio.pause = () => {
    wanted = false;
    pause();
  };
  return audio;
}

/** Un son absent ou refusé manque, sans rien empêcher. */
function run(tune: Tune): void {
  tune.play().catch((error: unknown) => console.warn('Son de l’accueil absent.', error));
}
