import type { GameCommand } from '../game/step';
import type { Colony, Job } from '../game/colony';
import { selectInspectView, type InspectView, type SelectionTarget } from '../gameView/selection';
import { iconMarkup, paintIcons } from './icons';
import { selectHudView, type HudView } from './hudView';

export type GameHud = {
  sync: (colony: Colony, selection?: SelectionTarget | null) => void;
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
  onBuildDraft: (kind: string) => void = (kind) => onCommand({ type: 'build', kind })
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
    sync(colony, selection = null) {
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

      const buildKey = view.buildings.map((building) => `${building.kind}:${building.canBuild}:${building.woodCost}`).join('|');
      if (buildKey !== lastBuild) {
        lastBuild = buildKey;
        build.replaceChildren(...view.buildings.map((building) => buildButton(building, onBuildDraft)));
        paintIcons(build);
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
  onBuildDraft: (kind: string) => void
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hud-btn w-full justify-start gap-1.5 px-2';
  const label = BUILD_LABELS[building.kind] ?? building.kind;
  const stone = building.stoneCost > 0 ? ` · ${building.stoneCost} pierre` : '';
  button.title = `${label} · ${building.woodCost} bois${stone} · ${building.points} pts`;
  button.setAttribute('aria-label', button.title);
  button.innerHTML = `${iconMarkup(BUILD_ICONS[building.kind] ?? 'hammer')}<span class="inline-flex items-center gap-0.5">${iconMarkup('tree-pine', 'size-3.5')}${building.woodCost}</span>${
    building.stoneCost > 0
      ? `<span class="inline-flex items-center gap-0.5">${iconMarkup('mountain', 'size-3.5')}${building.stoneCost}</span>`
      : ''
  }<span class="text-ink/70">${building.points}</span>`;
  button.disabled = !building.canBuild;
  button.addEventListener('click', () => onBuildDraft(building.kind));
  return button;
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

function paintInspect(
  title: HTMLElement,
  body: HTMLElement,
  actions: HTMLElement,
  view: InspectView,
  onCommand: (command: GameCommand) => void,
  onSelect: (target: SelectionTarget) => void
): void {
  title.textContent = inspectTitleText(view);
  body.replaceChildren(...inspectLines(view).map((line) => inspectLine(line)));
  actions.replaceChildren(...inspectButtons(view, onCommand, onSelect));
}

function inspectStructureKey(view: InspectView): string {
  if (view.kind === 'agent') return `agent:${view.id}:${view.openPost ?? ''}`;
  if (view.kind === 'hut') return `hut:${view.index}:${view.standing}:${view.canBuild}`;
  if (view.kind === 'dryer') return `dryer:${view.standing}:${view.canBuild}`;
  if (view.kind === 'warehouse') return 'warehouse';
  if (view.kind === 'site') return `site:${view.building}`;
  if (view.kind === 'fire') return 'fire';
  if (view.kind === 'node') return `node:${view.id}:${view.canPrioritize}`;
  return `post:${view.job}:${view.canIncrement}:${view.canDecrement}`;
}

function inspectTitleText(view: InspectView): string {
  if (view.kind === 'agent') return view.name;
  if (view.kind === 'hut') return view.standing ? `Hutte ${view.index + 1}` : 'Emplacement de hutte';
  if (view.kind === 'dryer') return view.standing ? 'Séchoir' : 'Emplacement de séchoir';
  if (view.kind === 'warehouse') return 'Entrepôt';
  if (view.kind === 'site') return `Chantier · ${BUILD_LABELS[view.building] ?? view.building}`;
  if (view.kind === 'fire') return 'Feu';
  if (view.kind === 'node') return view.label;
  return JOB_LABELS[view.job];
}

function inspectLines(view: InspectView): string[] {
  if (view.kind === 'agent') {
    const job = view.job ? JOB_LABELS[view.job] : 'camp';
    return [
      `${AGE_LABELS[view.age]} · ${job}`,
      `Faim ${Math.round(view.hunger)} · Froid ${Math.round(view.cold)} · Santé ${Math.round(view.health)}`,
      `Ressenti ${Math.round(view.feltTempC)} °C`,
    ];
  }
  if (view.kind === 'hut') {
    if (!view.standing) return [`${view.woodCost} bois · ${view.points} pts`];
    return [
      `${view.occupants.length} / ${view.places} places`,
      view.occupants.length > 0 ? view.occupants.join(', ') : 'Vide',
      `+${view.warmthC} °C la nuit`,
    ];
  }
  if (view.kind === 'dryer') {
    if (!view.standing) return [`${view.woodCost} bois · ${view.points} pts`];
    return ['Poste de séchage ouvert'];
  }
  if (view.kind === 'warehouse') {
    return [`Capacité ${view.capacity}`, `${view.woodCost} bois · ${view.stoneCost} pierre`];
  }
  if (view.kind === 'site') {
    return [`Avancement ${Math.round(view.progress * 100)} %`, `${view.woodReserved} bois réservés`];
  }
  if (view.kind === 'node') {
    return [`${formatQty(view.remaining)} / ${view.maxAmount} · ${view.label}`, view.hint];
  }
  if (view.kind === 'fire') {
    return [
      view.lit ? 'Allumé' : 'Éteint',
      `${formatQty(view.woodCost)} bois / jour`,
      `${view.warmthNearC} °C → ${view.warmthFarC} °C jusqu’à ${view.radiusM} m`,
    ];
  }
  const state = view.locked ? 'fermé' : view.blocked ? 'bloqué' : 'ouvert';
  return [`${view.assigned} personnes · ${state}`, `Gain estimé ${formatQty(view.estimatedGain)}`];
}

function inspectLine(text: string): HTMLElement {
  const line = document.createElement('p');
  line.className = 'm-0 mb-1';
  line.textContent = text;
  return line;
}

function inspectButtons(
  view: InspectView,
  onCommand: (command: GameCommand) => void,
  onSelect: (target: SelectionTarget) => void
): HTMLButtonElement[] {
  if (view.kind === 'agent' && view.openPost) {
    const button = actionButton('Voir le poste', 'map');
    button.addEventListener('click', () => onSelect({ kind: 'post', job: view.openPost! }));
    return [button];
  }
  if (view.kind === 'hut' && !view.standing) {
    const button = actionButton('Construire', 'hammer');
    button.disabled = !view.canBuild;
    button.addEventListener('click', () => onCommand({ type: 'build', kind: 'hut' }));
    return [button];
  }
  if (view.kind === 'dryer' && !view.standing) {
    const button = actionButton('Construire', 'hammer');
    button.disabled = !view.canBuild;
    button.addEventListener('click', () => onCommand({ type: 'build', kind: 'dryer' }));
    return [button];
  }
  if (view.kind === 'node') {
    const button = actionButton('Cibler en priorité', 'crosshair');
    button.disabled = !view.canPrioritize;
    button.addEventListener('click', () => onCommand({ type: 'prioritizeNode', nodeId: view.id }));
    return [button];
  }
  if (view.kind === 'post') {
    const minus = actionButton('Retirer', 'minus');
    minus.disabled = !view.canDecrement;
    minus.addEventListener('click', () => onCommand({ type: 'assign', job: view.job, delta: -1 }));
    const plus = actionButton('Ajouter', 'plus');
    plus.disabled = !view.canIncrement;
    plus.addEventListener('click', () => onCommand({ type: 'assign', job: view.job, delta: 1 }));
    return [minus, plus];
  }
  return [];
}

function actionButton(label: string, icon: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hud-btn gap-1.5 px-2';
  button.title = label;
  button.innerHTML = `${iconMarkup(icon)}<span>${label}</span>`;
  return button;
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
