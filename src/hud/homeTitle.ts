import { createTitlePainter, glowFilter } from '../cinematic/player/title/titleDrawing';
import { share } from '../cinematic/player/title/titleMotion';

/** Le feu a pris et le nom se lit : le titre rejoint la barre, en secondes après le souffle. */
const LEAVES_AT = 3.6;
const TRAVEL_MS = 1000;
/** Le foyer du logo est à gauche de son centre : il prend d’abord là où était la braise. */
const HEARTH_SHIFT = (300 - 137) / 600;

export type HomeTitle = { light: (onArrive: () => void) => void };

/** Le titre du plan 10 de l’intro, joué sur l’accueil. Un clic ou une touche abrège. */
export function mountHomeTitle(canvas: HTMLCanvasElement, logo: HTMLElement): HomeTitle {
  // Les morceaux se dessinent pendant le chargement, pas au moment du souffle.
  const paint = createTitlePainter(canvas);
  canvas.hidden = true;

  const light = (onArrive: () => void): void => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onArrive();
    canvas.hidden = false;
    canvas.getAnimations().forEach((animation) => animation.cancel());
    const start = performance.now();
    let travelling = false;
    let over = false;

    const travel = (event?: Event): void => {
      if (travelling) return;
      // Le menu prend le clavier aussitôt : la même touche ne doit pas aussi presser « Reprendre ».
      if (event instanceof KeyboardEvent && [' ', 'Enter'].includes(event.key)) event.preventDefault();
      travelling = true;
      window.removeEventListener('pointerdown', travel);
      window.removeEventListener('keydown', travel);
      onArrive();
      const from = canvas.getBoundingClientRect();
      const to = logo.getBoundingClientRect();
      const move = `translate(${to.x + to.width / 2 - from.x - from.width / 2}px, ${to.y + to.height / 2 - from.y - from.height / 2}px) scale(${to.width / from.width})`;
      const moving = canvas.animate([{ transform: 'none' }, { transform: move }], { duration: TRAVEL_MS, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'forwards' });
      canvas.animate([{ opacity: 1 }, { opacity: 0 }], { delay: TRAVEL_MS * 0.8, duration: TRAVEL_MS * 0.4, fill: 'forwards' }).onfinish = () => {
        over = true;
        canvas.hidden = true;
      };
      moving.play();
    };
    const draw = (): void => {
      if (over) return;
      const into = (performance.now() - start) / 1000;
      canvas.style.filter = glowFilter(paint(into), canvas.clientWidth);
      const centred = 1 - share(into, 0.9, 1.4);
      canvas.style.translate = `${(-50 + 100 * HEARTH_SHIFT * centred ** 2 * (3 - 2 * centred)).toFixed(2)}% -50%`;
      if (into >= LEAVES_AT) travel();
      requestAnimationFrame(draw);
    };
    draw();
    // Le clic du souffle est encore en route : il ne doit pas abréger.
    setTimeout(() => {
      if (travelling) return;
      window.addEventListener('pointerdown', travel);
      window.addEventListener('keydown', travel);
    }, 300);
  };
  return { light };
}
