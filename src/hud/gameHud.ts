import type { GameCommand } from '../game/step';
import type { Colony, Job } from '../game/colony';
import { selectInspectView, type SelectionTarget } from '../gameView/selection';
import { iconMarkup, paintIcons } from './icons';
import { selectHudView, type HudView } from './hudView';
import { buildDraftHud, draftActionsPosition, draftActionsVisible } from './draftHud';
import type { BuildDraft } from '../gameView/buildPlacement';
import {
  actionButton,
  inspectLine,
  inspectLines,
  inspectStructureKey,
  inspectTitleText,
  paintInspect,
} from './inspectHud';

export type GameHud = {
  sync: (
    colony: Colony,
    selection?: SelectionTarget | null,
    draft?: (BuildDraft & { valid: boolean }) | null,
    draftAnchor?: { x: number; y: number } | null
  ) => void;
};

const JOB_LABELS: Record<Job, string> = {
  gathering: 'Cueillette',
  hunting: 'Chasse',
  wood: 'Bois',
  stone: 'Pierre',
  drying: 'Séchoir',
  building: 'Construction',
};

const JOB_ICONS: Record<Job, string> = {
  gathering: 'leaf',
  hunting: 'crosshair',
  wood: 'axe',
  stone: 'mountain',
  drying: 'wind',
  building: 'hammer',
};

const SEASON_ICONS = {
  lateSummer: 'sun',
  autumn: 'leaf',
  winter: 'snowflake',
  spring: 'flower-2',
} as const;

const AGE_LABELS = {
  adult: 'adulte',
  adolescent: 'adolescent',
  child: 'enfant',
} as const;

const BUILD_ICONS: Record<string, string> = {
  hut: 'house',
  dryer: 'package',
  warehouse: 'warehouse',
};

const BUILD_LABELS: Record<string, string> = {
  hut: 'Hutte',
  dryer: 'Séchoir',
  warehouse: 'Entrepôt',
};

export function mountGameHud(
  onCommand: (command: GameCommand) => void,
  onSelection: (target: SelectionTarget | null) => void = () => undefined,
  onBuildDraft: (kind: string) => void = (kind) => onCommand({ type: 'build', kind }),
  onCancelDraft: () => void = () => undefined,
  onValidateDraft: () => void = () => undefined
): GameHud {
  const root = required<HTMLElement>('#game-hud');
  const season = required<HTMLElement>('#hud-season');
  const seasonLabel = required<HTMLElement>('#hud-season-label');
  const day = required<HTMLElement>('#hud-day-label');
  const hour = required<HTMLElement>('#hud-hour-label');
  const temp = required<HTMLElement>('#hud-temp-label');
  const fresh = required<HTMLElement>('#hud-fresh');
  const dried = required<HTMLElement>('#hud-dried');
  const wood = required<HTMLElement>('#hud-wood');
  const stone = required<HTMLElement>('#hud-stone');
  const jobs = required<HTMLElement>('#hud-jobs');
  const people = required<HTMLElement>('#hud-people');
  const build = required<HTMLElement>('#hud-build');
  const eventBox = required<HTMLElement>('#hud-event');
  const eventText = required<HTMLElement>('#hud-event-text');
  const eventChoices = required<HTMLElement>('#hud-event-choices');
  const report = required<HTMLElement>('#hud-report');
  const inspect = required<HTMLElement>('#hud-inspect');
  const inspectTitle = required<HTMLElement>('#hud-inspect-title');
  const inspectBody = required<HTMLElement>('#hud-inspect-body');
  const inspectActions = required<HTMLElement>('#hud-inspect-actions');
  const inspectClose = required<HTMLButtonElement>('#hud-inspect-close');
  const draftActions = required<HTMLElement>('#hud-draft-actions');

  root.hidden = false;
  paintIcons(root);
  let lastJobs = '';
  let lastPeople = '';
  let lastBuild = '';
  let lastSeason: HudView['season'] | null = null;
  let lastDilemma = '';
  let lastInspect = '';
  let lastInspectBody = '';
  let lastDay = '';
  let lastHour = '';
  let lastTemp = '';
  let lastWood = '';
  let lastStone = '';
  let lastFresh = '';
  let lastDried = '';
  let lastSpeed = '';
  let lastDraftActions = '';

  inspectClose.addEventListener('click', () => {
    onSelection(null);
  });

  root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((button) => {
    button.addEventListener('click', () => {
      onCommand({ type: 'speed', speed: Number(button.dataset.speed) as 0 | 1 | 2 | 4 });
    });
  });

  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.code === 'Space') {
      event.preventDefault();
      onCommand({ type: 'togglePause' });
    }
    if (event.key === '1') onCommand({ type: 'speed', speed: 1 });
    if (event.key === '2') onCommand({ type: 'speed', speed: 2 });
    if (event.key === '3') onCommand({ type: 'speed', speed: 4 });
  });

  return {
    sync(colony, selection = null, draft = null, draftAnchor = null) {
      const view = selectHudView(colony);
      if (view.season !== lastSeason) {
        lastSeason = view.season;
        season.title = view.seasonLabel;
        seasonLabel.textContent = view.seasonLabel;
        season.querySelector('svg, i')?.replaceWith(iconNode(SEASON_ICONS[view.season]));
        paintIcons(season);
      }
      setText(day, String(view.day), lastDay, (value) => {
        lastDay = value;
      });
      setText(hour, view.hourLabel, lastHour, (value) => {
        lastHour = value;
      });
      const tempLabel = `${Math.round(view.outdoorTempC)}°`;
      setText(temp, tempLabel, lastTemp, (value) => {
        lastTemp = value;
      });
      temp.parentElement?.setAttribute('title', `Dehors ${Math.round(view.outdoorTempC)} °C`);
      setText(wood, `${formatQty(view.stocks.wood)} / ${formatQty(view.capacities.wood)}`, lastWood, (value) => {
        lastWood = value;
      });
      setText(stone, `${formatQty(view.stocks.stone)} / ${formatQty(view.capacities.stone)}`, lastStone, (value) => {
        lastStone = value;
      });
      setText(fresh, `${formatQty(view.stocks.fresh)} / ${formatQty(view.capacities.fresh)}`, lastFresh, (value) => {
        lastFresh = value;
      });
      setText(dried, `${formatQty(view.stocks.dried)} / ${formatQty(view.capacities.dried)}`, lastDried, (value) => {
        lastDried = value;
      });

      const speedKey = `${view.paused}:${view.speed}`;
      if (speedKey !== lastSpeed) {
        lastSpeed = speedKey;
        root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((button) => {
          const speed = Number(button.dataset.speed);
          const active = speed === 0 ? view.paused : !view.paused && view.speed === speed;
          button.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      }

      const jobsKey = view.jobs.map((job) => `${job.id}:${job.assigned}:${job.estimatedGain}:${job.canIncrement}`).join('|');
      if (jobsKey !== lastJobs) {
        lastJobs = jobsKey;
        jobs.replaceChildren(...view.jobs.map((job) => jobRow(job, onCommand)));
        paintIcons(jobs);
      }

      const peopleKey = view.people
        .map((person) =>
          person.alive
            ? `${person.id}:${Math.round(person.hunger)}:${Math.round(person.cold)}:${Math.round(person.health)}:${Math.round(person.feltTempC)}:${person.job}`
            : `${person.id}:dead`
        )
        .join('|');
      if (peopleKey !== lastPeople) {
        lastPeople = peopleKey;
        people.replaceChildren(...view.people.map((person) => personRow(person)));
        paintIcons(people);
      }

      const draftHud = buildDraftHud(draft);
      const buildKey = `${draftHud.activeKind}:${draftHud.cancelVisible}:${view.buildings.map((building) => `${building.kind}:${building.canBuild}:${building.woodCost}`).join('|')}`;
      if (buildKey !== lastBuild) {
        lastBuild = buildKey;
        const buttons = view.buildings.map((building) =>
          buildButton(building, onBuildDraft, draftHud.activeKind === building.kind)
        );
        if (draftHud.cancelVisible) buttons.push(cancelDraftButton(onCancelDraft));
        build.replaceChildren(...buttons);
        paintIcons(build);
      }

      const draftActionsKey = `${draftActionsVisible(draft)}:${draft?.valid ?? false}:${draftAnchor?.x ?? ''}:${draftAnchor?.y ?? ''}`;
      if (draftActionsKey !== lastDraftActions) {
        lastDraftActions = draftActionsKey;
        paintDraftActions(draftActions, draft, draftAnchor, onValidateDraft, onCancelDraft);
      }

      const dilemmaKey = view.activeDilemma
        ? `${view.activeDilemma.eventId}:${view.activeDilemma.text}:${view.activeDilemma.choices.map((choice) => choice.choiceId).join(',')}`
        : '';
      eventBox.hidden = !view.activeDilemma;
      if (view.activeDilemma && dilemmaKey !== lastDilemma) {
        lastDilemma = dilemmaKey;
        eventText.textContent = view.activeDilemma.text;
        eventChoices.replaceChildren(
          ...view.activeDilemma.choices.map((choice) =>
            dilemmaButton(view.activeDilemma!.eventId, choice.choiceId, choice.label, onCommand)
          )
        );
        paintIcons(eventChoices);
      }
      if (!view.activeDilemma) lastDilemma = '';

      report.hidden = !view.report;
      if (view.report) {
        report.querySelector('p')!.textContent =
          view.report.outcome === 'won'
            ? `Printemps. ${view.report.survivors} survivants. Stocks : ${formatQty(view.report.rations)} rations, ${formatQty(view.report.wood)} bois. ${view.report.birth ? 'Une naissance.' : 'Pas de naissance.'}`
            : `La lignée s’arrête. ${view.report.survivors} survivant${view.report.survivors > 1 ? 's' : ''}.`;
      }

      const inspectView = selection ? selectInspectView(colony, selection) : null;
      inspect.hidden = !inspectView;
      const inspectKey = inspectView ? inspectStructureKey(inspectView) : '';
      const inspectBodyKey = inspectView ? inspectLines(inspectView).join('\n') : '';
      if (inspectView && inspectKey !== lastInspect) {
        lastInspect = inspectKey;
        lastInspectBody = inspectBodyKey;
        paintInspect(inspectTitle, inspectBody, inspectActions, inspectView, onCommand, onSelection);
        paintIcons(inspect);
      } else if (inspectView && inspectBodyKey !== lastInspectBody) {
        lastInspectBody = inspectBodyKey;
        inspectTitle.textContent = inspectTitleText(inspectView);
        inspectBody.replaceChildren(...inspectLines(inspectView).map((line) => inspectLine(line)));
      }
      if (!inspectView) {
        lastInspect = '';
        lastInspectBody = '';
      }
    },
  };
}

export function bindGameHudEvents(onCommand: (command: GameCommand) => void): void {
  required<HTMLButtonElement>('#hud-replay').addEventListener('click', () => {
    onCommand({ type: 'restart' });
  });
}

function personRow(person: HudView['people'][number]): HTMLElement {
  const row = document.createElement('li');
  row.className = 'rounded-xl bg-ink/5 px-2 py-1.5';
  if (!person.alive) {
    row.innerHTML = `<span class="inline-flex items-center gap-1">${iconMarkup('skull')}<span>${person.name}</span></span>`;
    row.title = `${person.name} · mort`;
    return row;
  }
  const job = person.job ? JOB_LABELS[person.job] : 'camp';
  row.title = `${person.name} · ${AGE_LABELS[person.age]} · ${job}`;
  row.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <span class="font-medium">${person.name}</span>
      <span class="inline-flex items-center gap-1" title="${job}">
        ${iconMarkup(person.job ? JOB_ICONS[person.job] : 'house')}
      </span>
    </div>
    <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-ink/80">
      <span class="inline-flex items-center gap-0.5" title="Faim">${iconMarkup('utensils', 'size-3.5')}${Math.round(person.hunger)}</span>
      <span class="inline-flex items-center gap-0.5" title="Froid">${iconMarkup('snowflake', 'size-3.5')}${Math.round(person.cold)}</span>
      <span class="inline-flex items-center gap-0.5" title="Santé">${iconMarkup('heart', 'size-3.5')}${Math.round(person.health)}</span>
      <span class="inline-flex items-center gap-0.5" title="Température ressentie">${iconMarkup('thermometer', 'size-3.5')}${Math.round(person.feltTempC)}°</span>
    </div>
  `;
  return row;
}

function jobRow(job: HudView['jobs'][number], onCommand: (command: GameCommand) => void): HTMLElement {
  const row = document.createElement('div');
  row.className = 'hud-job inline-flex items-center gap-1';
  row.title = JOB_LABELS[job.id];
  const minus = document.createElement('button');
  minus.type = 'button';
  minus.className = 'hud-btn';
  minus.title = `Retirer ${JOB_LABELS[job.id]}`;
  minus.setAttribute('aria-label', minus.title);
  minus.innerHTML = iconMarkup('minus');
  minus.addEventListener('click', () => onCommand({ type: 'assign', job: job.id, delta: -1 }));
  const plus = document.createElement('button');
  plus.type = 'button';
  plus.className = 'hud-btn';
  plus.title = `Ajouter ${JOB_LABELS[job.id]}`;
  plus.setAttribute('aria-label', plus.title);
  plus.innerHTML = iconMarkup('plus');
  plus.disabled = !job.canIncrement;
  plus.addEventListener('click', () => onCommand({ type: 'assign', job: job.id, delta: 1 }));
  const label = document.createElement('span');
  label.className = 'inline-flex items-center gap-1 text-sm';
  label.innerHTML = `${iconMarkup(JOB_ICONS[job.id])}<span>${job.assigned}</span><span class="text-ink/70">${formatQty(job.estimatedGain)}</span>`;
  row.append(minus, label, plus);
  return row;
}

function buildButton(
  building: HudView['buildings'][number],
  onBuildDraft: (kind: string) => void,
  active = false
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hud-btn w-full justify-start gap-1.5 px-2';
  const label = BUILD_LABELS[building.kind] ?? building.kind;
  const stone = building.stoneCost > 0 ? ` · ${building.stoneCost} pierre` : '';
  button.title = `${label} · ${building.woodCost} bois${stone} · ${building.points} pts`;
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-pressed', active ? 'true' : 'false');
  button.innerHTML = `${iconMarkup(BUILD_ICONS[building.kind] ?? 'hammer')}<span class="inline-flex items-center gap-0.5">${iconMarkup('tree-pine', 'size-3.5')}${building.woodCost}</span>${
    building.stoneCost > 0
      ? `<span class="inline-flex items-center gap-0.5">${iconMarkup('mountain', 'size-3.5')}${building.stoneCost}</span>`
      : ''
  }<span class="opacity-70">${building.points}</span>`;
  button.disabled = !building.canBuild && !active;
  button.addEventListener('click', () => onBuildDraft(building.kind));
  return button;
}

function cancelDraftButton(onCancelDraft: () => void): HTMLButtonElement {
  const button = actionButton('Annuler', 'x');
  button.className = 'hud-btn w-full justify-start gap-1.5 px-2';
  button.addEventListener('click', () => onCancelDraft());
  return button;
}

function paintDraftActions(
  root: HTMLElement,
  draft: (BuildDraft & { valid: boolean }) | null,
  anchor: { x: number; y: number } | null,
  onValidateDraft: () => void,
  onCancelDraft: () => void
): void {
  if (!draftActionsVisible(draft) || !anchor) {
    root.hidden = true;
    root.replaceChildren();
    return;
  }
  root.hidden = false;
  const pos = draftActionsPosition(anchor);
  root.style.left = `${pos.left}px`;
  root.style.top = `${pos.top}px`;
  const validate = actionButton('Valider', 'check');
  validate.disabled = !draft?.valid;
  validate.addEventListener('click', () => onValidateDraft());
  const cancel = actionButton('Annuler', 'x');
  cancel.addEventListener('click', () => onCancelDraft());
  root.replaceChildren(validate, cancel);
  paintIcons(root);
}

function dilemmaButton(
  eventId: string,
  choiceId: string,
  label: string,
  onCommand: (command: GameCommand) => void
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hud-btn gap-1.5 px-3';
  button.title = label;
  button.innerHTML = `${iconMarkup(choiceId === 'ration' ? 'wheat' : 'flame')}<span>${label}</span>`;
  button.addEventListener('click', () => onCommand({ type: 'eventChoice', eventId, choiceId }));
  return button;
}

function iconNode(name: string): HTMLElement {
  const node = document.createElement('i');
  node.setAttribute('data-lucide', name);
  node.className = 'size-4 shrink-0';
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function formatQty(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

function setText(
  node: HTMLElement,
  next: string,
  previous: string,
  remember: (value: string) => void
): void {
  if (next === previous) return;
  node.textContent = next;
  remember(next);
}

function required<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`HUD incomplet : ${selector}`);
  return node;
}
