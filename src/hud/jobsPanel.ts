import { BALANCE } from '../game/balance';
import type { Job } from '../game/colony';
import type { GameCommand } from '../game/step';
import { careLabel } from '../gameView/illnessLabels';
import { JOB_ICONS, JOB_LABELS } from '../gameView/jobLabels';
import { freeWorkersLabel, type JobStaffing } from '../gameView/jobStaffing';
import { iconMarkup, paintIcons } from './icons';
import { setTip } from './tooltip';

export type JobsPanel = {
  sync: (jobs: readonly JobStaffing[], freeWorkers: number, restAdvice: string | null) => void;
};

/** Ce qui manque à un atelier où l’on attend. */
const IDLE_LABELS: Partial<Record<Job, { text: string; tip: string }>> = {
  drying: { text: 'rien à sécher', tip: 'Poisson, viande, fruits et légumes se sèchent. Pas les œufs.' },
  scraping: { text: 'pas de peau brute', tip: 'La chasse en rapporte : lièvre, biche et sanglier.' },
  sewing: { text: 'pas de peau grattée', tip: 'Le grattage en donne, au cadre à peaux.' },
};

/** Le panneau des métiers, ouvert au départ : sans métier, personne ne travaille. */
export function mountJobsPanel(onCommand: (command: GameCommand) => void): JobsPanel {
  const panel = required<HTMLElement>('#hud-jobs-panel');
  const toggle = required<HTMLButtonElement>('#hud-jobs-toggle');
  const list = required<HTMLElement>('#hud-jobs');
  const free = required<HTMLElement>('#hud-jobs-free');
  const advice = required<HTMLElement>('#hud-jobs-rest');
  const badge = required<HTMLElement>('#hud-jobs-badge');
  let paintedKey = '';

  const setOpen = (open: boolean): void => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-pressed', String(open));
  };

  setOpen(true);
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  required<HTMLButtonElement>('#hud-jobs-close').addEventListener('click', () => setOpen(false));
  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement || event.ctrlKey || event.metaKey) return;
    if (event.key === 'm' || event.key === 'M') setOpen(panel.hidden);
  });

  return {
    sync(jobs, freeWorkers, restAdvice) {
      const key = `${freeWorkers}|${restAdvice}|${jobs
        .map((job) => `${job.job}:${job.assigned}:${formatGain(job.estimatedGain)}:${job.canIncrement}:${job.blocked}:${job.patients}`)
        .join('|')}`;
      if (key === paintedKey) return;
      paintedKey = key;
      free.textContent = freeWorkersLabel(freeWorkers);
      advice.textContent = restAdvice;
      advice.hidden = restAdvice === null;
      badge.textContent = String(freeWorkers);
      badge.hidden = freeWorkers === 0;
      setTip(toggle, `Métiers (M) · ${freeWorkersLabel(freeWorkers)}`);
      list.replaceChildren(...jobs.map((job) => jobRow(job, onCommand)));
      paintIcons(list);
    },
  };
}

function jobRow(staffing: JobStaffing, onCommand: (command: GameCommand) => void): HTMLElement {
  const { job, assigned } = staffing;
  const idle = IDLE_LABELS[job];
  const row = document.createElement('li');
  row.className = 'flex items-center gap-1.5';
  const name = document.createElement('span');
  name.className = 'flex min-w-0 flex-1 items-center gap-1.5';
  name.innerHTML = `${iconMarkup(JOB_ICONS[job])}<span>${JOB_LABELS[job]}</span>`;
  const gain = document.createElement('span');
  gain.className = 'text-ink/75 tabular-nums';
  if (job === 'care') {
    gain.textContent = careLabel(staffing);
    gain.dataset.tip = `Une personne soigne ${BALANCE.carePatients} malades`;
    gain.classList.toggle('hud-alert', staffing.patients > staffing.estimatedGain);
  }
  else if (staffing.blocked) gain.textContent = 'bloqué';
  else if (idle && assigned > 0 && staffing.estimatedGain === 0) {
    gain.textContent = idle.text;
    gain.dataset.tip = idle.tip;
  }
  else if (assigned > 0) {
    gain.textContent = `+${formatGain(staffing.estimatedGain)}`;
    gain.dataset.tip = 'Gain estimé par jour';
  }
  const count = document.createElement('span');
  count.className = 'w-4 text-center text-sm font-medium tabular-nums';
  count.textContent = String(assigned);
  row.append(
    name,
    gain,
    stepButton(job, -1, staffing.canDecrement, onCommand),
    count,
    stepButton(job, 1, staffing.canIncrement, onCommand)
  );
  return row;
}

function stepButton(
  job: Job,
  delta: 1 | -1,
  enabled: boolean,
  onCommand: (command: GameCommand) => void
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hud-btn p-1';
  setTip(button, `${delta > 0 ? 'Ajouter' : 'Retirer'} ${JOB_LABELS[job]}`);
  button.innerHTML = iconMarkup(delta > 0 ? 'plus' : 'minus');
  button.disabled = !enabled;
  button.addEventListener('click', () => onCommand({ type: 'assign', job, delta }));
  return button;
}

function formatGain(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

function required<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`HUD incomplet : ${selector}`);
  return node;
}
