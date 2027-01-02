export type LoadingScreen = {
  /** Part du chargement déjà faite, de 0 à 1. La braise ne refroidit jamais. */
  progress: (share: number) => void;
  show: () => void;
  hide: () => void;
  /** Au premier chargement : le joueur souffle sur la braise, et l’accueil s’allume. */
  offerBreath: (onBreath: () => void) => void;
  /** Pendant que l’intro se prépare, le joueur peut déjà la passer. */
  offerSkip: (onSkip: (() => void) | null) => void;
};

/** La braise : elle rougit à mesure que la vallée se charge. */
export function mountLoadingScreen(): LoadingScreen {
  const root = required('#loading');
  const ember = required('#loading-ember');
  const text = required('#loading-text');
  const percent = required('#loading-percent');
  const breath = required('#loading-breath');
  const skip = required('#loading-skip');
  let shown = 0;
  const say = (line: string, counted: boolean): void => {
    text.textContent = line;
    percent.hidden = !counted;
  };
  return {
    progress(share) {
      if (share <= shown) return;
      shown = Math.min(1, share);
      const done = Math.round(shown * 100);
      root.style.setProperty('--heat', String(shown));
      percent.textContent = `${done} %`;
      if (shown === 1) say('La vallée est prête.', false);
      ember.setAttribute('aria-valuenow', String(done));
    },
    show() {
      // Une partie choisie tôt attend la vallée ; une partie neuve la fait reposer.
      say('La vallée se prépare…', shown < 1);
      root.hidden = false;
    },
    hide() {
      root.hidden = true;
    },
    offerBreath(onBreath) {
      breath.hidden = false;
      breath.onclick = () => {
        breath.hidden = true;
        onBreath();
      };
      breath.focus();
    },
    offerSkip(onSkip) {
      skip.hidden = !onSkip;
      skip.onclick = onSkip;
      // Ce qui reste à faire pour l’intro ne se mesure pas : la braise couve, sans pourcentage.
      if (onSkip) say('L’introduction se prépare…', false);
    },
  };
}

function required(selector: string): HTMLElement {
  const node = document.querySelector<HTMLElement>(selector);
  if (!node) throw new Error(`Écran de chargement incomplet : ${selector}`);
  return node;
}
