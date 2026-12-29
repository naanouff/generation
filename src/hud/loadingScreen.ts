export type LoadingScreen = {
  /** Part du chargement déjà faite, de 0 à 1. La barre ne recule jamais. */
  progress: (share: number) => void;
  show: () => void;
  hide: () => void;
};

export function mountLoadingScreen(): LoadingScreen {
  const root = document.querySelector<HTMLElement>('#loading');
  const bar = document.querySelector<HTMLElement>('#loading-bar');
  if (!root || !bar) throw new Error('L’écran de chargement est introuvable.');
  let shown = 0;
  const paint = (share: number): void => {
    shown = share;
    bar.style.width = `${Math.round(share * 100)}%`;
    bar.parentElement?.setAttribute('aria-valuenow', String(Math.round(share * 100)));
  };
  return {
    progress(share) {
      if (share > shown) paint(Math.min(1, share));
    },
    show() {
      root.hidden = false;
    },
    hide() {
      paint(1);
      root.hidden = true;
    },
  };
}
