/** Où se trouve le joueur. Le temps du jeu n’avance, et la partie ne s’enregistre, que dans `game`. */
export type LaunchStage = 'home' | 'intro' | 'game';

export type Launch = {
  stage: LaunchStage;
  /** Tout ce que la vallée montre est chargé et posé. */
  ready: boolean;
  /** La vallée montre une partie que personne n’a encore jouée. */
  fresh: boolean;
  /** Le menu est à l’écran, le titre a fini de s’allumer. */
  menu: boolean;
};

export type LaunchEvent = 'valleyReady' | 'menuShown' | 'resume' | 'newGame' | 'introOver' | 'goHome';

export type LaunchEffect =
  /** Remplace la partie à l’écran par une neuve. Celle qui est enregistrée reste à sa place. */
  | 'clearValley'
  /** Le joueur est au menu sans partie : l’intro peut se préparer. Une partie enregistrée ne la télécharge jamais. */
  | 'prepareIntro'
  | 'playIntro'
  /** C’est seulement ici que l’ancienne partie s’efface. */
  | 'openNewGame'
  | 'enterGame'
  | 'showHome';

export function openLaunch({ savedRun }: { savedRun: boolean }): Launch {
  return { stage: 'home', ready: false, fresh: !savedRun, menu: false };
}

function waitAtMenu(launch: Launch): { launch: Launch; effect?: LaunchEffect } {
  const { stage, ready, fresh, menu } = launch;
  return stage === 'home' && ready && fresh && menu ? { launch, effect: 'prepareIntro' } : { launch };
}

/** L’enchaînement accueil, intro, partie. Un événement qui n’a pas de sens à cet endroit ne change rien. */
export function stepLaunch(launch: Launch, event: LaunchEvent): { launch: Launch; effect?: LaunchEffect } {
  const { stage, ready, fresh } = launch;
  switch (event) {
    case 'valleyReady': {
      if (ready) return { launch };
      const next = { ...launch, ready: true };
      if (stage === 'intro') return { launch: next, effect: 'playIntro' };
      return stage === 'game' ? { launch: next, effect: 'enterGame' } : waitAtMenu(next);
    }
    case 'menuShown':
      return launch.menu ? { launch } : waitAtMenu({ ...launch, menu: true });
    case 'resume': {
      if (stage !== 'home') return { launch };
      const next: Launch = { ...launch, stage: 'game', fresh: false };
      return ready ? { launch: next, effect: 'enterGame' } : { launch: next };
    }
    case 'newGame': {
      if (stage === 'intro') return { launch };
      if (!fresh) return { launch: { ...launch, stage: 'intro', ready: false, fresh: true }, effect: 'clearValley' };
      const next: Launch = { ...launch, stage: 'intro' };
      return ready ? { launch: next, effect: 'playIntro' } : { launch: next };
    }
    case 'introOver':
      return stage === 'intro' && ready ? { launch: { ...launch, stage: 'game', fresh: false }, effect: 'openNewGame' } : { launch };
    case 'goHome':
      return stage === 'game' && ready ? { launch: { ...launch, stage: 'home' }, effect: 'showHome' } : { launch };
  }
}
