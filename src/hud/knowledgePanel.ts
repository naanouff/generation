import { onGameKey } from '../typing';
import type { HudKnowledgeView, HudMilestoneView, HudStepView } from './hudView';
import { iconMarkup, paintIcons } from './icons';
import { sameView } from './sameView';

export type KnowledgePanel = { sync: (goals: readonly HudMilestoneView[], over: string | null, knowledge: readonly HudKnowledgeView[]) => void };

/** Le panneau de ce qui reste à atteindre : l’objectif de l’ère, puis les savoirs que le travail ouvre. */
export function mountKnowledgePanel(): KnowledgePanel {
  const panel = required<HTMLElement>('#hud-knowledge-panel');
  const toggle = required<HTMLButtonElement>('#hud-knowledge-toggle');
  const goal = required<HTMLElement>('#hud-milestone');
  const list = required<HTMLElement>('#hud-knowledge');
  const more = required<HTMLElement>('#hud-knowledge-more');
  let painted: unknown = null;

  const setOpen = (open: boolean): void => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-pressed', String(open));
  };

  setOpen(true);
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  required<HTMLButtonElement>('#hud-knowledge-close').addEventListener('click', () => setOpen(false));
  onGameKey((event) => {
    if (event.ctrlKey || event.metaKey) return;
    if (event.key === 'k' || event.key === 'K') setOpen(panel.hidden);
  });

  return {
    sync(goals, over, knowledge) {
      const asked = [goals, over, knowledge];
      if (sameView(asked, painted)) return;
      painted = asked;
      list.replaceChildren(...knowledge.map(knowledgeRow));
      more.hidden = knowledge.some(({ openedOn }) => openedOn === null);
      goal.innerHTML = goals.map(milestoneMarkup).join('') + (over ? `<p class="m-0 font-medium">${over}</p>` : '');
      paintIcons(goal);
      paintIcons(list);
    },
  };
}

function milestoneMarkup({ title, story, hint, reached, steps }: HudMilestoneView, index: number): string {
  return `
    <div>
    <div class="flex items-center gap-1.5 font-medium">${iconMarkup(index === 0 ? 'users' : 'wheat')}<span class="flex-1">${title}</span>${reached ? iconMarkup('check') : ''}</div>
    ${story ? `<p class="hud-story">${story}</p>` : ''}
    ${reached ? '' : stepsMarkup(title, steps)}
    <p class="m-0 mt-1 text-ink/75">${hint}</p>
    </div>
  `;
}

function stepsMarkup(name: string, steps: readonly HudStepView[]): string {
  return steps
    .map(
      ({ label, done, needed }) => `
        <div class="mt-1 flex justify-between gap-2 text-ink/75"><span>${label}</span><span class="tabular-nums">${done} / ${needed}</span></div>
        <progress class="hud-progress" max="${needed}" value="${done}" aria-label="${name}, ${label}"></progress>`
    )
    .join('');
}

function knowledgeRow({ name, icon, gain, how, earned, openedOn, steps }: HudKnowledgeView): HTMLElement {
  const row = document.createElement('li');
  row.className = 'rounded-xl bg-ink/5 px-2 py-1.5';
  const progress = stepsMarkup(name, steps);
  row.innerHTML = `
    <div class="flex items-center gap-1.5 font-medium">${iconMarkup(icon)}<span class="flex-1">${name}</span>${openedOn === null ? '' : iconMarkup('check')}</div>
    <p class="m-0 mt-0.5 text-ink/75">${openedOn === null ? how : `${earned}. Acquis au jour ${openedOn}.`}</p>
    ${openedOn === null ? progress : ''}
    ${gain === null ? '' : `<p class="m-0 mt-1">${gain}</p>`}
  `;
  return row;
}

function required<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`HUD incomplet : ${selector}`);
  return node;
}
