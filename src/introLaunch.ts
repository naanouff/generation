import type { AudioSettings } from './audioSettings';
import type { FirstMorning } from './cinematic/player/dawn';
import type { ReadyIntro } from './cinematic/player/cutScene';
import type { LoadingScreen } from './hud/loadingScreen';
import type { ValleyProject } from './mocup/ValleyProject';

export type IntroLaunch = {
  /** D’avance, pendant que le joueur est au menu. Rien ne se télécharge avant. */
  prepare: () => void;
  play: (options: { audio: AudioSettings; morning: FirstMorning }) => Promise<void>;
};

/** Prépare et joue l’intro. Elle se charge à part : une partie reprise ne la télécharge jamais. */
export function createIntroLaunch(valley: ValleyProject, canvas: HTMLCanvasElement, loading: LoadingScreen): IntroLaunch {
  const load = () => import('./cinematic/player/cutScene');
  let waiting: { skip: AbortController; intro: Promise<ReadyIntro | 'skipped'> } | null = null;
  const prepare = (): NonNullable<typeof waiting> => {
    const skip = new AbortController();
    const intro = load().then(({ prepareIntro }) => prepareIntro(valley, skip.signal));
    // L’échec se dit quand l’intro se joue.
    intro.catch(() => undefined);
    return { skip, intro };
  };
  return {
    prepare() {
      waiting ??= prepare();
    },
    async play({ audio, morning }) {
      const { skip, intro } = waiting ?? prepare();
      waiting = null;
      const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') skip.abort();
      };
      window.addEventListener('keydown', onKey);
      loading.offerSkip(() => skip.abort());
      try {
        const { playIntro } = await load();
        await playIntro(valley, canvas, intro, skip, { audio, morning, onReady: loading.hide });
      } catch (error) {
        console.error(error);
      }
      window.removeEventListener('keydown', onKey);
      loading.offerSkip(null);
    },
  };
}
