/** Vrai si la touche s’adresse à un champ : on y écrit, les raccourcis du jeu et des studios se taisent. */
export function isTyping({ target }: Pick<Event, 'target'>): boolean {
  const { tagName = '', isContentEditable = false } = (target ?? {}) as Partial<HTMLElement>;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName) || isContentEditable;
}
