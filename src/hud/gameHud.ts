import { BALANCE } from '../game/balance';
import { outdoorTempC } from '../game/climate';
import { feltTempC } from '../game/heat';
import { seasonForDay, type Season } from '../game/clock';
import { coldSnapActive } from '../game/coldSnap';
import {
  JOBS,
  livingPeople,
  livingWorkers,
  type Colony,
  type Job,
} from '../game/colony';
import { assignedYield, gatheringYield, woodYield } from '../game/production';
import type { GameCommand } from '../game/step';
import { iconMarkup, paintIcons } from './icons';

export type GameHud = {
  sync: (colony: Colony) => void;
};

const JOB_LABELS: Record<Job, string> = {
  gathering: 'Cueillette',
  hunting: 'Chasse',
  wood: 'Bois',
  drying: 'Séchoir',
  building: 'Construction',
};

const JOB_ICONS: Record<Job, string> = {
  gathering: 'leaf',
  hunting: 'crosshair',
  wood: 'axe',
  drying: 'wind',
  building: 'hammer',
};

const SEASON_LABELS = {
  lateSummer: 'Fin d’été',
  autumn: 'Automne',
  winter: 'Hiver',
  spring: 'Printemps',
} as const;

const SEASON_ICONS: Record<Season, string> = {
  lateSummer: 'sun',
  autumn: 'leaf',
  winter: 'snowflake',
  spring: 'flower-2',
};

const AGE_LABELS = {
  adult: 'adulte',
  adolescent: 'adolescent',
  child: 'enfant',
} as const;

export function mountGameHud(onCommand: (command: GameCommand) => void): GameHud {
  const root = required<HTMLElement>('#game-hud');
  const season = required<HTMLElement>('#hud-season');
  const seasonLabel = required<HTMLElement>('#hud-season-label');
  const day = required<HTMLElement>('#hud-day-label');
  const hour = required<HTMLElement>('#hud-hour-label');
  const temp = required<HTMLElement>('#hud-temp-label');
  const fresh = required<HTMLElement>('#hud-fresh');
  const dried = required<HTMLElement>('#hud-dried');
  const wood = required<HTMLElement>('#hud-wood');
  const jobs = required<HTMLElement>('#hud-jobs');
  const people = required<HTMLElement>('#hud-people');
  const build = required<HTMLElement>('#hud-build');
  const eventBox = required<HTMLElement>('#hud-event');
  const report = required<HTMLElement>('#hud-report');

  root.hidden = false;
  paintIcons(root);
  let lastJobs = '';
  let lastPeople = '';
  let lastBuild = '';
  let lastSeason: Season | null = null;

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
    sync(colony) {
      const currentSeason = seasonForDay(colony.day);
      if (currentSeason !== lastSeason) {
        lastSeason = currentSeason;
        season.title = SEASON_LABELS[currentSeason];
        seasonLabel.textContent = SEASON_LABELS[currentSeason];
        season.querySelector('svg, i')?.replaceWith(
          iconNode(SEASON_ICONS[currentSeason])
        );
        paintIcons(season);
      }
      day.textContent = String(colony.day);
      hour.textContent = formatHour(colony.hour);
      temp.textContent = `${Math.round(outdoorTempC(colony))}°`;
      temp.parentElement?.setAttribute(
        'title',
        `Dehors ${Math.round(outdoorTempC(colony))} °C`
      );
      fresh.textContent = formatQty(colony.stocks.fresh);
      dried.textContent = formatQty(colony.stocks.dried);
      wood.textContent = formatQty(colony.stocks.wood);

      root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((button) => {
        const speed = Number(button.dataset.speed);
        const active = speed === 0 ? colony.paused : !colony.paused && colony.speed === speed;
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      const jobsKey = `${colony.dryerBuilt}:${JOBS.map((job) => `${job}:${colony.assignments[job]}:${estimatedGain(colony, job)}`).join('|')}:${livingWorkers(colony).length}`;
      if (jobsKey !== lastJobs) {
        lastJobs = jobsKey;
        jobs.replaceChildren(
          ...JOBS.filter((job) => job !== 'drying' || colony.dryerBuilt).map((job) =>
            jobRow(colony, job, onCommand)
          )
        );
        paintIcons(jobs);
      }

      const peopleKey = colony.people
        .map((person) =>
          person.alive
            ? `${person.id}:${Math.round(person.hunger)}:${Math.round(person.cold)}:${Math.round(person.health)}:${Math.round(feltTempC(colony, person))}:${person.job}`
            : `${person.id}:dead`
        )
        .join('|');
      if (peopleKey !== lastPeople) {
        lastPeople = peopleKey;
        people.replaceChildren(...colony.people.map((person) => personRow(colony, person)));
        paintIcons(people);
      }

      const buildKey = `${colony.outcome}:${colony.site?.kind ?? ''}:${colony.stocks.wood}:${colony.hutCount}:${colony.dryerBuilt}`;
      if (buildKey !== lastBuild) {
        lastBuild = buildKey;
        build.replaceChildren(
          buildButton('Hutte', 'hut', 'house', colony, onCommand),
          buildButton('Séchoir', 'dryer', 'package', colony, onCommand)
        );
        paintIcons(build);
      }

      const showEvent = colony.coldSnap.announced && !colony.coldSnap.choice && colony.outcome === 'playing';
      eventBox.hidden = !showEvent;
      if (showEvent) {
        eventBox.querySelector('p span')!.textContent = coldSnapActive(colony)
          ? 'Le coup de froid est là. Rationner, ou tenir ?'
          : 'Un coup de froid arrive demain. Rationner, ou tenir ?';
      }

      const showReport = colony.outcome !== 'playing';
      report.hidden = !showReport;
      if (showReport) {
        const survivors = livingPeople(colony).length;
        report.querySelector('p')!.textContent =
          colony.outcome === 'won'
            ? `Printemps. ${survivors} survivants. Stocks : ${formatQty(colony.stocks.fresh + colony.stocks.dried)} rations, ${formatQty(colony.stocks.wood)} bois. ${colony.birth ? 'Une naissance.' : 'Pas de naissance.'}`
            : `La lignée s’arrête. ${survivors} survivant${survivors > 1 ? 's' : ''}.`;
      }
    },
  };
}

export function bindGameHudEvents(onCommand: (command: GameCommand) => void): void {
  required<HTMLButtonElement>('#hud-ration').addEventListener('click', () => {
    onCommand({ type: 'coldSnap', choice: 'ration' });
  });
  required<HTMLButtonElement>('#hud-hold').addEventListener('click', () => {
    onCommand({ type: 'coldSnap', choice: 'hold' });
  });
  required<HTMLButtonElement>('#hud-replay').addEventListener('click', () => {
    onCommand({ type: 'restart' });
  });
}

function personRow(colony: Colony, person: Colony['people'][number]): HTMLElement {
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
      <span class="inline-flex items-center gap-0.5" title="Température ressentie">${iconMarkup('thermometer', 'size-3.5')}${Math.round(feltTempC(colony, person))}°</span>
    </div>
  `;
  return row;
}

function jobRow(colony: Colony, job: Job, onCommand: (command: GameCommand) => void): HTMLElement {
  const row = document.createElement('div');
  row.className = 'hud-job inline-flex items-center gap-1';
  row.title = JOB_LABELS[job];
  const minus = document.createElement('button');
  minus.type = 'button';
  minus.className = 'hud-btn';
  minus.title = `Retirer ${JOB_LABELS[job]}`;
  minus.setAttribute('aria-label', minus.title);
  minus.innerHTML = iconMarkup('minus');
  minus.addEventListener('click', () => onCommand({ type: 'assign', job, delta: -1 }));
  const plus = document.createElement('button');
  plus.type = 'button';
  plus.className = 'hud-btn';
  plus.title = `Ajouter ${JOB_LABELS[job]}`;
  plus.setAttribute('aria-label', plus.title);
  plus.innerHTML = iconMarkup('plus');
  plus.disabled =
    colony.assignments.gathering +
      colony.assignments.hunting +
      colony.assignments.wood +
      colony.assignments.drying +
      colony.assignments.building >=
    livingWorkers(colony).length;
  plus.addEventListener('click', () => onCommand({ type: 'assign', job, delta: 1 }));
  const label = document.createElement('span');
  label.className = 'inline-flex items-center gap-1 text-sm';
  label.innerHTML = `${iconMarkup(JOB_ICONS[job])}<span>${colony.assignments[job]}</span><span class="text-ink/70">${formatQty(estimatedGain(colony, job))}</span>`;
  row.append(minus, label, plus);
  return row;
}

function buildButton(
  label: string,
  kind: 'hut' | 'dryer',
  icon: string,
  colony: Colony,
  onCommand: (command: GameCommand) => void
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hud-btn w-full justify-start gap-1.5 px-2';
  const wood = kind === 'hut' ? BALANCE.hutWood : BALANCE.dryerWood;
  const points = kind === 'hut' ? BALANCE.hutPoints : BALANCE.dryerPoints;
  button.title = `${label} · ${wood} bois · ${points} pts`;
  button.setAttribute('aria-label', button.title);
  button.innerHTML = `${iconMarkup(icon)}<span class="inline-flex items-center gap-0.5">${iconMarkup('tree-pine', 'size-3.5')}${wood}</span><span class="text-ink/70">${points}</span>`;
  button.disabled =
    colony.outcome !== 'playing' ||
    Boolean(colony.site) ||
    colony.stocks.wood < wood ||
    (kind === 'hut' && colony.hutCount >= BALANCE.maxHuts) ||
    (kind === 'dryer' && colony.dryerBuilt);
  button.addEventListener('click', () => onCommand({ type: 'build', kind }));
  return button;
}

function iconNode(name: string): HTMLElement {
  const node = document.createElement('i');
  node.setAttribute('data-lucide', name);
  node.className = 'size-4 shrink-0';
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function estimatedGain(colony: Colony, job: Job): number {
  const yieldSum = assignedYield(colony, job);
  const season = seasonForDay(colony.day);
  if (job === 'gathering') return gatheringYield(season) * yieldSum;
  if (job === 'hunting') {
    if (coldSnapActive(colony)) return 0;
    return (season === 'winter' ? 2 : 3) * yieldSum;
  }
  if (job === 'wood') return woodYield(season === 'winter' || coldSnapActive(colony)) * yieldSum;
  if (job === 'drying') return colony.dryerBuilt ? BALANCE.dryerBatch * yieldSum : 0;
  return yieldSum;
}

function formatHour(hour: number): string {
  const wrapped = ((hour % 24) + 24) % 24;
  const hours = Math.floor(wrapped);
  const minutes = Math.floor((wrapped - hours) * 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function formatQty(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

function required<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`HUD incomplet : ${selector}`);
  return node;
}
