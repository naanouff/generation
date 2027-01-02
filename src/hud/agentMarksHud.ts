import type { AgentMark } from '../gameView/agentMarks';
import { iconMarkup, paintIcons } from './icons';

export const AGENT_MARK_LAYER_CLASS = 'pointer-events-none';

export type AgentMarkAnchor = { x: number; y: number };

export type AgentMarkPaint = {
  hidden: boolean;
  className: string;
  mode: 'chip' | 'card';
  icon: string | null;
  name: string;
  action: string;
  detail: string;
  left: number;
  top: number;
  tint: string;
};

const CHIP_CLASS =
  'pointer-events-none absolute flex -translate-x-1/2 -translate-y-full items-center justify-center rounded-full p-1 shadow-lg';
const CARD_CLASS =
  'pointer-events-none absolute flex -translate-x-1/2 -translate-y-full flex-col gap-0.5 rounded-2xl bg-parchment/95 px-2 py-1.5 text-xs shadow-lg';

export function agentMarkPaint(mark: AgentMark, anchor: AgentMarkAnchor | null): AgentMarkPaint {
  if (!anchor) {
    return {
      hidden: true,
      className: CHIP_CLASS,
      mode: 'chip',
      icon: mark.icon,
      name: mark.name,
      action: mark.action,
      detail: mark.detail,
      left: 0,
      top: 0,
      tint: 'transparent',
    };
  }
  return {
    hidden: false,
    className: mark.open ? CARD_CLASS : CHIP_CLASS,
    mode: mark.open ? 'card' : 'chip',
    icon: mark.icon,
    name: mark.name,
    action: mark.action,
    detail: mark.detail,
    left: Math.round(anchor.x),
    top: Math.round(anchor.y),
    tint: mark.color ? rgbCss(mark.color) : 'transparent',
  };
}

export function paintAgentMarks(
  root: HTMLElement,
  marks: readonly AgentMark[],
  anchors: ReadonlyMap<string, AgentMarkAnchor | null>
): void {
  root.classList.add(AGENT_MARK_LAYER_CLASS);
  const keep = new Set(marks.map((mark) => mark.id));
  for (const child of [...root.children]) {
    const id = (child as HTMLElement).dataset.agentId;
    if (!id || !keep.has(id)) child.remove();
  }
  for (const mark of marks) {
    const paint = agentMarkPaint(mark, anchors.get(mark.id) ?? null);
    let node = root.querySelector<HTMLElement>(`[data-agent-id="${mark.id}"]`);
    if (!node) {
      node = document.createElement('div');
      node.dataset.agentId = mark.id;
      root.append(node);
    }
    node.hidden = paint.hidden;
    if (paint.hidden) continue;
    node.className = paint.className;
    node.style.left = `${paint.left}px`;
    node.style.top = `${paint.top}px`;
    const key = `${paint.mode}:${paint.icon ?? ''}:${paint.name}:${paint.action}:${paint.detail}:${paint.tint}`;
    if (node.dataset.paintKey === key) continue;
    node.dataset.paintKey = key;
    if (paint.mode === 'card') {
      node.style.background = '';
      node.innerHTML = `<div class="flex items-center gap-1.5 font-medium">${
        paint.icon ? iconMarkup(paint.icon) : ''
      }<span data-name></span></div><div data-action class="text-ink/80"></div>`;
      node.querySelector('[data-name]')!.textContent = paint.name;
      node.querySelector('[data-action]')!.textContent = `${paint.action} · ${paint.detail}`;
    } else {
      node.style.background = paint.tint;
      node.innerHTML = paint.icon ? iconMarkup(paint.icon, 'size-4 shrink-0 text-ink') : '';
    }
    paintIcons(node);
  }
}

function rgbCss(color: readonly [number, number, number]): string {
  const channel = (value: number): number => Math.round(value * 255);
  return `rgb(${channel(color[0])} ${channel(color[1])} ${channel(color[2])} / 0.92)`;
}
