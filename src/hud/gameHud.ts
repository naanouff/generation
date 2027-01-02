import { onGameKey } from '../typing';
import type { GameCommand } from '../game/step';
import { BALANCE } from '../game/balance';
import type { GameSpeed } from '../game/clock';
import type { Colony } from '../game/colony';
import { FOOD_IDS, HIDE_IDS, RESOURCE_IDS, type ResourceId } from '../game/model/resources';
import { coldHurts, hungerSlows, thirstSlows } from '../game/systems/needs';
import { ageLabel } from '../gameView/peopleLabels';
import { JOB_ICONS, JOB_LABELS } from '../gameView/jobLabels';
import { foodTip } from '../gameView/resourceLabels';
import { selectInspectView, type SelectionTarget } from '../gameView/selection';
import { iconMarkup, paintIcons } from './icons';
import { mountJobsPanel } from './jobsPanel';
import { mountKnowledgePanel } from './knowledgePanel';
import { createKeyedRows } from './keyedRows';
import { writeTip } from './tooltip';
import { createChangeGate } from '../changeGate';
import { paintBuildBar } from './buildBar';
import { selectHudView, type HudView } from './hudView';
import { draftNote } from '../gameView/draftNote';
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
    draft?: (BuildDraft & { valid: boolean; refusal?: string }) | null,
    draftAnchor?: { x: number; y: number } | null
  ) => void;
};

const SEASON_ICONS = {
  lateSummer: 'sun',
  autumn: 'leaf',
  winter: 'snowflake',
  spring: 'flower-2',
} as const;

const CHOICE_ICONS: Record<string, string> = { ration: 'wheat', hold: 'flame', welcome: 'users', share: 'utensils', leave: 'footprints', fell: 'axe', huddle: 'house' };
const DILEMMA_ICONS: Record<string, string> = { coldSnap: 'snowflake', visitors: 'users', lowFire: 'flame' };

/** Ces réserves partagent leur place : leur part ne se compare pas à une capacité. */
const SHARED_STORES: ReadonlySet<ResourceId> = new Set([...FOOD_IDS, ...HIDE_IDS]);

/** Past the middle of a gauge, a need starts to cost work or health. */
const ALERT_LEVEL = 50;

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
  const year = required<HTMLElement>('#hud-year');
  const yearDone = required<HTMLElement>('#hud-year-done');
  const day = required<HTMLElement>('#hud-day-label');
  const hour = required<HTMLElement>('#hud-hour-label');
  const temp = required<HTMLElement>('#hud-temp-label');
  const stocks = new Map(RESOURCE_IDS.map((id) => [id, required<HTMLElement>(`#hud-${id}`)]));
  const seeds = required<HTMLElement>('#hud-seeds');
  const waterChip = stocks.get('water')!.parentElement!;
  const foods = required<HTMLElement>('#hud-foods');
  const hides = required<HTMLElement>('#hud-hides');
  const pantry = required<HTMLElement>('#hud-pantry');
  for (const id of FOOD_IDS) stocks.get(id)!.parentElement!.setAttribute('data-tip', foodTip(id));
  const jobs = mountJobsPanel(onCommand);
  const knowledge = mountKnowledgePanel();
  const people = required<HTMLElement>('#hud-people');
  const build = required<HTMLElement>('#hud-build');
  const eventBox = required<HTMLElement>('#hud-event');
  const eventText = required<HTMLElement>('#hud-event-text');
  const eventChoices = required<HTMLElement>('#hud-event-choices');
  const report = required<HTMLElement>('#hud-report');
  const reportTitle = required<HTMLElement>('#hud-report-title');
  const reportText = required<HTMLElement>('#hud-report-text');
  const inspect = required<HTMLElement>('#hud-inspect');
  const inspectTitle = required<HTMLElement>('#hud-inspect-title');
  const inspectBody = required<HTMLElement>('#hud-inspect-body');
  const inspectActions = required<HTMLElement>('#hud-inspect-actions');
  const inspectClose = required<HTMLButtonElement>('#hud-inspect-close');
  const draftActions = required<HTMLElement>('#hud-draft-actions');

  root.hidden = false;
  paintIcons(root);
  const personRows = createKeyedRows(people, { idOf: ({ id }: PersonView) => id, signOf: personSign, create: personRow });
  const gate = createChangeGate();
  let lastBuild = '';
  let lastSeason: string | null = null;
  let lastDilemma = '';
  let lastInspect = '';
  let lastInspectBody = '';
  let lastYearDone = '';
  let lastSeasonStarts = '';
  let lastDay = '';
  let lastHour = '';
  let lastTemp = '';
  const lastStocks = new Map<string, string>();
  let lastPantry = '';
  let lastSpeed = '';
  const pausedHint = required<HTMLButtonElement>('#hud-paused');
  let lastDraftActions = '';

  inspectClose.addEventListener('click', () => {
    onSelection(null);
  });

  root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((button) => {
    button.addEventListener('click', () => {
      const speed = Number(button.dataset.speed) as 0 | GameSpeed;
      onCommand(speed === 0 ? { type: 'togglePause' } : { type: 'speed', speed });
      // Sans quoi Espace agirait deux fois : sur le jeu, puis sur le bouton.
      button.blur();
    });
  });

  pausedHint.addEventListener('click', () => {
    onCommand({ type: 'togglePause' });
    pausedHint.blur();
  });

  onGameKey((event) => {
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
      if (!gate.changed(colony, selection, draft, draftAnchor?.x, draftAnchor?.y)) return;
      const view = selectHudView(colony);
      // Le libellé porte aussi l’année : la même saison peut revenir un an plus tôt, dans une partie neuve.
      if (view.seasonLabel !== lastSeason) {
        lastSeason = view.seasonLabel;
        seasonLabel.textContent = view.seasonLabel;
        season.querySelector('svg, i')?.replaceWith(iconNode(SEASON_ICONS[view.season]));
        paintIcons(season);
      }
      const doneWidth = `${(view.year.done * 100).toFixed(1)}%`;
      if (doneWidth !== lastYearDone) {
        lastYearDone = doneWidth;
        yearDone.style.width = doneWidth;
      }
      const seasonStarts = view.year.seasonStarts.join();
      if (seasonStarts !== lastSeasonStarts) {
        lastSeasonStarts = seasonStarts;
        year.replaceChildren(yearDone, ...view.year.seasonStarts.slice(1).map(seasonMark));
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
      writeTip(temp.parentElement, `Dehors ${Math.round(view.outdoorTempC)} °C`);
      for (const [id, node] of stocks) {
        const shared = SHARED_STORES.has(id);
        const amount = view.stocks[id];
        const label = shared ? String(wholeUnits(amount)) : `${Math.floor(amount + 1e-6)} / ${Math.round(view.capacities[id])}`;
        if (shared && node.parentElement!.hidden !== (label === '0')) node.parentElement!.hidden = label === '0';
        setText(node, label, lastStocks.get(id) ?? '', (value) => {
          lastStocks.set(id, value);
        });
      }

      if (seeds.hidden === view.seeds) seeds.hidden = !view.seeds;
      if (waterChip.classList.contains('hud-alert') !== view.waterShort) {
        waterChip.classList.toggle('hud-alert', view.waterShort);
        waterChip.setAttribute('data-tip', view.waterShort ? 'Eau : la réserve ne suffira pas ce soir' : 'Eau');
      }

      for (const [group, ids] of [[foods, FOOD_IDS], [hides, HIDE_IDS]] as const) {
        const empty = ids.every((id) => wholeUnits(view.stocks[id]) === 0);
        if (group.hidden !== empty) group.hidden = empty;
      }

      const pantryLabel = `${formatQty(view.pantry.units)} / ${formatQty(view.pantry.capacity)}`;
      setText(pantry, pantryLabel, lastPantry, (value) => {
        lastPantry = value;
      });
      writeTip(
        pantry.parentElement,
        `Garde-manger ${pantryLabel}, soit ${formatQty(view.pantry.rations)} rations : une par adulte et par jour${view.pantry.mealsTip ? `. ${view.pantry.mealsTip}` : ''}`
      );
      pantry.parentElement?.classList.toggle('hud-alert', view.pantry.singleFood);

      pausedHint.hidden = !view.paused || Boolean(view.activeDilemma || view.ending);
      const speedKey = `${view.paused}:${view.speed}`;
      if (speedKey !== lastSpeed) {
        lastSpeed = speedKey;
        root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((button) => {
          const speed = Number(button.dataset.speed);
          const active = speed === 0 ? view.paused : !view.paused && view.speed === speed;
          button.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      }

      jobs.sync(view.jobs, view.freeWorkers, view.restAdvice);
      knowledge.sync([view.milestone, view.granary], view.eraOver, view.knowledge);

      personRows.sync(view.people);

      const draftHud = buildDraftHud(draft);
      const buildKey = `${draftHud.activeKind}:${view.buildings.map((building) => `${building.kind}:${building.obstacle}:${building.lacksWood}:${building.lacksStone}:${building.lacksRations}`).join('|')}`;
      if (buildKey !== lastBuild) {
        lastBuild = buildKey;
        paintBuildBar(build, view.buildings, draftHud.activeKind, onBuildDraft, onCancelDraft);
      }

      const note = draftNote(colony, draft);
      const draftActionsKey = `${note}:${draftActionsVisible(draft)}:${draft?.valid ?? false}:${draftAnchor?.x ?? ''}:${draftAnchor?.y ?? ''}`;
      if (draftActionsKey !== lastDraftActions) {
        lastDraftActions = draftActionsKey;
        paintDraftActions(draftActions, draft, note, draftAnchor, onValidateDraft, onCancelDraft);
      }

      const dilemmaKey = view.activeDilemma
        ? `${view.activeDilemma.eventId}:${view.activeDilemma.text}:${view.activeDilemma.choices.map((choice) => choice.choiceId).join(',')}`
        : '';
      eventBox.hidden = !view.activeDilemma;
      if (view.activeDilemma && dilemmaKey !== lastDilemma) {
        lastDilemma = dilemmaKey;
        eventText.textContent = view.activeDilemma.text;
        eventText.parentElement!.querySelector('svg, i')?.replaceWith(iconNode(DILEMMA_ICONS[view.activeDilemma.eventId] ?? 'flame'));
        paintIcons(eventText.parentElement!);
        eventChoices.replaceChildren(
          ...view.activeDilemma.choices.map((choice) =>
            dilemmaButton(view.activeDilemma!.eventId, choice, onCommand)
          )
        );
        paintIcons(eventChoices);
      }
      if (!view.activeDilemma) lastDilemma = '';

      if (report.hidden && view.ending) {
        reportTitle.textContent = view.ending.title;
        reportText.replaceChildren(...view.ending.lines.map((line) => inspectLine(line)));
      }
      report.hidden = !view.ending;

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

export function bindGameHudEvents({ onReplay, onHome }: { onReplay: () => void; onHome: () => void }): void {
  required<HTMLButtonElement>('#hud-replay').addEventListener('click', onReplay);
  for (const id of ['#hud-report-home', '#atelier-home']) required<HTMLButtonElement>(id).addEventListener('click', onHome);
}

type PersonView = HudView['people'][number];

/** Ce que la ligne montre : une jauge se lit à l’unité, pas à la virgule. */
export function personSign(person: PersonView): string {
  if (!person.alive) return `${person.name}:${person.left ? 'left' : 'dead'}`;
  const { name, age, hunger, thirst, cold, health, fatigue, feltTempC, job, illness, leaving, clothed, outfitThin } = person;
  const gauges = [hunger, thirst, cold, health, fatigue, feltTempC].map((value) => (value === null ? '' : Math.round(value)));
  return [name, age, ...gauges, job, illness, leaving, clothed, outfitThin].join(':');
}

function personRow(person: PersonView): HTMLElement {
  const row = document.createElement('li');
  row.className = 'rounded-xl bg-ink/5 px-2 py-1.5';
  if (!person.alive) {
    row.dataset.tip = `${person.name} · ${person.left ? 'a quitté le camp' : 'mort'}`;
  } else {
    row.dataset.tip = `${person.name} · ${ageLabel(person)} · ${occupation(person)}`;
  }
  row.innerHTML = personMarkup(person);
  row.querySelector('[data-name]')!.textContent = person.name;
  paintIcons(row);
  return row;
}

function occupation(person: HudView['people'][number]): string {
  return person.illness ?? (person.job ? JOB_LABELS[person.job] : 'camp');
}

/** La ligne sans le nom : il vient de la sauvegarde, et s’écrit en texte. */
export function personMarkup(person: HudView['people'][number]): string {
  if (!person.alive) {
    return `<span class="inline-flex items-center gap-1">${iconMarkup(person.left ? 'footprints' : 'skull')}<span data-name></span></span>`;
  }
  const job = occupation(person);
  return `
    <div class="flex items-center justify-between gap-2">
      <span class="flex-1 font-medium" data-name></span>
      ${person.fatigue === null ? '' : needGauge('Fatigue', 'bed', person.fatigue, person.fatigue > BALANCE.fatigueYieldThreshold)}
      ${person.leaving ? leavingMark(person.leaving) : ''}
      ${person.clothed ? outfitMark(person.outfitThin) : ''}
      <span class="inline-flex items-center gap-1${person.illness ? ' hud-alert' : ''}" data-tip="${job}">
        ${iconMarkup(person.illness ? 'frown' : person.job ? JOB_ICONS[person.job] : 'house')}
      </span>
    </div>
    <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-ink/80">
      ${needGauge('Faim', 'utensils', person.hunger, hungerSlows(person))}
      ${needGauge('Soif', 'droplet', person.thirst, thirstSlows(person))}
      ${needGauge('Froid', 'snowflake', person.cold, coldHurts(person))}
      ${needGauge('Santé', 'heart', person.health, person.health <= ALERT_LEVEL)}
      <span class="inline-flex items-center gap-0.5" data-tip="Température ressentie"><span class="sr-only">Température ressentie</span>${iconMarkup('thermometer', 'size-3.5')}${Math.round(person.feltTempC)}°</span>
    </div>
  `;
}

function leavingMark(label: string): string {
  return `<span class="inline-flex hud-alert" data-tip="${label}"><span class="sr-only">${label}</span>${iconMarkup('footprints', 'size-3.5')}</span>`;
}

function outfitMark(thin: boolean): string {
  const label = thin ? 'Tenue de peau presque usée' : 'Porte une tenue de peau';
  return `<span class="inline-flex${thin ? ' hud-alert' : ''}" data-tip="${label}"><span class="sr-only">${label}</span>${iconMarkup('shirt', 'size-3.5')}</span>`;
}

function needGauge(label: string, icon: string, value: number, alert: boolean): string {
  return `<span class="inline-flex items-center gap-0.5${alert ? ' hud-alert' : ''}" data-tip="${label}"><span class="sr-only">${label}</span>${iconMarkup(icon, 'size-3.5')}${Math.round(value)}</span>`;
}

function paintDraftActions(
  root: HTMLElement,
  draft: (BuildDraft & { valid: boolean }) | null,
  note: string | null,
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
  const told = document.createElement('p');
  told.className = 'm-0 w-full px-1.5 text-center text-xs';
  told.textContent = note ?? '';
  root.replaceChildren(...(note ? [told] : []), validate, cancel);
  paintIcons(root);
}

function dilemmaButton(
  eventId: string,
  { choiceId, label, note, blocked }: NonNullable<HudView['activeDilemma']>['choices'][number],
  onCommand: (command: GameCommand) => void
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = note ? 'hud-btn hud-choice' : 'hud-btn gap-1.5 px-3';
  button.disabled = blocked;
  button.innerHTML = `${iconMarkup(CHOICE_ICONS[choiceId] ?? 'flame')}<span>${label}${note ? `<small>${note}</small>` : ''}</span>`;
  button.addEventListener('click', () => onCommand({ type: 'eventChoice', eventId, choiceId }));
  return button;
}

/** Un trait sur la barre de l’année, là où une saison commence. */
function seasonMark(start: number): HTMLElement {
  const mark = document.createElement('i');
  mark.className = 'absolute inset-y-0 w-0.5 bg-parchment';
  mark.style.left = `${start * 100}%`;
  return mark;
}

function iconNode(name: string): HTMLElement {
  const node = document.createElement('i');
  node.setAttribute('data-lucide', name);
  node.className = 'size-4 shrink-0';
  node.setAttribute('aria-hidden', 'true');
  return node;
}

/** Ce qui est entamé compte encore, comme dans les paniers du camp. */
function wholeUnits(amount: number): number {
  return Math.max(0, Math.ceil(amount - 0.05));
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
