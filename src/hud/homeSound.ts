/** La part d’un lecteur audio dont l’accueil se sert. */
export type Tune = Pick<HTMLAudioElement, 'loop' | 'volume' | 'muted' | 'pause'> & {
  play: () => Promise<void>;
  onended: ((...args: never[]) => unknown) | null;
};

export type HomeSound = {
  /** Depuis un geste du joueur : le navigateur refuse le son avant. */
  enter: () => void;
  leave: () => void;
  mute: (muted: boolean) => void;
  muted: () => boolean;
  /** La page passe derrière une autre, ou revient. */
  hide: (hidden: boolean) => void;
};

type ChoiceStorage = Pick<Storage, 'getItem' | 'setItem'>;

const MUTED_KEY = 'tison.muted';
const SONG = { file: 'ecran-titre.opus', volume: 0.8 };
const AMBIENCE = [
  { file: 'banque-foyer.opus', volume: 0.35 },
  { file: 'banque-vent-doux.opus', volume: 0.3 },
];
const FADE_STEP_MS = 50;
const FADE_STEPS = 24;

export function readMuted(storage: ChoiceStorage): boolean {
  try {
    return storage.getItem(MUTED_KEY) === 'yes';
  } catch {
    return false;
  }
}

/** La chanson, une seule fois par visite, puis le feu et le vent : la musique reste rare. */
export function mountHomeSound(
  storage: ChoiceStorage,
  open: (file: string) => Tune = (file) => new Audio(`/sounds/${file}`)
): HomeSound {
  let muted = readMuted(storage);
  let sung = false;
  let playing: Tune[] = [];

  const start = ({ file, volume }: { file: string; volume: number }, loop: boolean): Tune => {
    const tune = open(file);
    Object.assign(tune, { volume, loop, muted });
    playing.push(tune);
    run(tune);
    return tune;
  };
  const ambience = (): void => {
    playing = [];
    for (const noise of AMBIENCE) start(noise, true);
  };
  const fadeOut = (tune: Tune): void => {
    const step = tune.volume / FADE_STEPS;
    tune.onended = null;
    const timer = setInterval(() => {
      tune.volume = Math.max(0, tune.volume - step);
      if (tune.volume > step / 2) return;
      clearInterval(timer);
      tune.pause();
    }, FADE_STEP_MS);
  };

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
    mute(next) {
      muted = next;
      for (const tune of playing) tune.muted = muted;
      try {
        storage.setItem(MUTED_KEY, muted ? 'yes' : 'no');
      } catch {
        // Le choix vaut au moins pour cette visite.
      }
    },
    muted: () => muted,
    hide(hidden) {
      for (const tune of playing) {
        if (hidden) tune.pause();
        else run(tune);
      }
    },
  };
}

/** Un son absent ou refusé manque, sans rien empêcher. */
function run(tune: Tune): void {
  tune.play().catch((error: unknown) => console.warn('Son de l’accueil absent.', error));
}
