export type TipBox = { left: number; top: number; right: number; bottom: number };

const GAP = 8;
const SHOW_DELAY_MS = 250;

/** Icon-only controls: the same words for the eye and for a screen reader. */
export function setTip(node: HTMLElement, text: string): void {
  node.dataset.tip = text;
  node.setAttribute('aria-label', text);
}

/** N’écrit dans la page que si le texte change. */
export function writeTip(node: HTMLElement | null, text: string): void {
  if (node && node.dataset.tip !== text) node.dataset.tip = text;
}

/** Above the target when there is room, below otherwise, never outside the window. */
export function tooltipPosition(
  target: TipBox,
  tip: { width: number; height: number },
  viewport: { width: number; height: number }
): { left: number; top: number } {
  const centered = (target.left + target.right - tip.width) / 2;
  const left = Math.max(GAP, Math.min(centered, viewport.width - tip.width - GAP));
  const above = target.top - tip.height - GAP;
  return { left: Math.round(left), top: Math.round(above >= GAP ? above : target.bottom + GAP) };
}

/** One tooltip for the whole page: any element with `data-tip` gets it, on hover or keyboard focus. */
export function mountTooltip(): void {
  const tip = document.createElement('div');
  tip.className = 'hud-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);
  let target: HTMLElement | null = null;
  let pointer: { x: number; y: number } | null = null;
  let timer = 0;

  const hide = (): void => {
    window.clearTimeout(timer);
    target = null;
    tip.hidden = true;
  };

  const follow = (): void => {
    if (!target) return;
    // The HUD redraws its rows while the pointer rests on them.
    if (!target.isConnected) target = pointer ? tipOwner(document.elementFromPoint(pointer.x, pointer.y)) : null;
    const text = target?.dataset.tip;
    if (!target || !text || target.getClientRects().length === 0) return hide();
    if (tip.textContent !== text) tip.textContent = text;
    tip.hidden = false;
    const { left, top } = tooltipPosition(
      target.getBoundingClientRect(),
      { width: tip.offsetWidth, height: tip.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight }
    );
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    requestAnimationFrame(follow);
  };

  const aim = (next: HTMLElement | null, delay: number): void => {
    if (next === target) return;
    const wasOpen = !tip.hidden;
    hide();
    if (!next) return;
    target = next;
    timer = window.setTimeout(follow, wasOpen ? 0 : delay);
  };

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    aim(tipOwner(event.target), SHOW_DELAY_MS);
  });
  document.addEventListener('focusin', (event) => {
    if (!(event.target instanceof HTMLElement) || !event.target.matches(':focus-visible')) return;
    pointer = null;
    aim(tipOwner(event.target), 0);
  });
  document.addEventListener('focusout', hide);
  document.addEventListener('pointerdown', hide);
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide();
  });
}

function tipOwner(node: EventTarget | null): HTMLElement | null {
  return node instanceof Element ? node.closest<HTMLElement>('[data-tip]') : null;
}
