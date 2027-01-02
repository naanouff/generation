import type { ValleyProject } from '../../mocup/ValleyProject';
import type { CameraPose } from '../evaluate';
import { applyShotCamera } from '../stage/shotCamera';
import { DAWN, dawnAt, glideView } from './nightfall';
import './dawn.css';

export type GameView = Omit<CameraPose, 'focus'>;

/** Le premier matin de la partie. */
export type FirstMorning = {
  hour: number;
  /** Montre la partie à cette heure, sans que son temps avance. */
  show: (hour: number) => void;
};

/** Le noir couvre toute la fenêtre : il cache l’échange des modèles et la fin du cadre de cinéma. */
export type NightLayer = { root: HTMLElement; darken: (amount: number) => void; remove: () => void };

/** Le temps, dans le noir, de lire « Jour 1 ». */
const DARK_LEAST = 0.9;
/** Une machine lente n’attend pas indéfiniment que la partie soit posée. */
const DARK_MOST = 4;
/** Images tranquilles avant de relever le noir. */
const CALM_FRAMES = 6;

export function mountNight(): NightLayer {
  const root = Object.assign(document.createElement('div'), { className: 'cut-night' });
  const veil = Object.assign(document.createElement('div'), { className: 'cut-night-veil' });
  const day = Object.assign(document.createElement('p'), { className: 'cut-night-day', textContent: 'Jour 1' });
  root.append(veil, day);
  document.body.append(root);
  const darken = (amount: number): void => {
    veil.style.opacity = String(amount);
    // Le texte ne paraît que dans le noir presque complet.
    day.style.opacity = String(Math.max(0, (amount - 0.8) / 0.2));
  };
  darken(0);
  return { root, darken, remove: () => root.remove() };
}

/** L’aube : la partie est déjà là, dans le noir. La caméra finit son trajet et rend la main exactement sur la vue du jeu. */
export async function breakDawn(valley: ValleyProject, night: NightLayer, views: { from: GameView; to: GameView }, morning: FirstMorning, skip: AbortSignal): Promise<void> {
  const { engine } = valley.grounds();
  const pose = (glide: number): void => applyShotCamera(engine, glideView(views.from, views.to, glide));
  document.body.classList.add('is-dawn');
  valley.setCameraGuided(false);
  try {
    let waited = 0;
    let calm = 0;
    await eachFrame(skip, (elapsed) => {
      const { hour, glide } = dawnAt(0, morning.hour);
      night.darken(1);
      morning.show(hour);
      pose(glide);
      waited += elapsed;
      calm = valley.isSceneSettled() && !engine.pipelineManager.hasPendingCompilations() ? calm + 1 : 0;
      return waited >= DARK_MOST || (waited >= DARK_LEAST && calm >= CALM_FRAMES);
    });
    let risen = 0;
    await eachFrame(skip, (elapsed) => {
      risen += elapsed;
      const { hour, dark, glide } = dawnAt(risen, morning.hour);
      night.darken(dark);
      morning.show(hour);
      pose(glide);
      return risen >= DAWN;
    });
  } finally {
    pose(1);
    valley.setCameraGuided(true);
    document.body.classList.remove('is-dawn');
  }
}

/** Jusqu’à ce que `draw` dise que c’est fini, ou que le joueur passe. */
function eachFrame(skip: AbortSignal, draw: (elapsed: number) => boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    let last: number | null = null;
    const step = (now: number): void => {
      if (skip.aborted) return resolve();
      const elapsed = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;
      try {
        if (draw(elapsed)) return resolve();
      } catch (error) {
        return reject(error);
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
