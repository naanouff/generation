/** Vrai si la touche s’adresse à un champ : on y écrit, les raccourcis du jeu et des studios se taisent. */
export function isTyping({ target }: Pick<Event, 'target'>): boolean {
  const { tagName = '', isContentEditable = false } = (target ?? {}) as Partial<HTMLElement>;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName) || isContentEditable;
}

let awake = true;

/** Derrière l’accueil et l’intro, aucune touche ne doit atteindre la partie, ni être prise au menu. */
export function wakeGameKeys(next: boolean): void {
  awake = next;
}

/** Une touche de la partie : elle se tait dans un champ, et quand la partie n’est pas à l’écran. */
export function onGameKey(act: (event: KeyboardEvent) => void, page: Pick<Window, 'addEventListener'> = window): void {
  page.addEventListener('keydown', (event) => {
    if (awake && !isTyping(event)) act(event);
  });
}
