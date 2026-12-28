import type { Colony } from '../game/colony';
import type { Journal } from '../gameView/journal';
import { CHART_DAYS, selectStats, type StatDay, type StatsView, type StatTopic } from '../gameView/stats';

const CHART = { width: 288, height: 76, barGap: 6 };
const SVG = 'http://www.w3.org/2000/svg';

export type StatsPanel = {
  sync: (journal: Journal, colony: Colony) => void;
  setOpen: (open: boolean) => void;
};

export function mountStatsPanel(onOpen: () => void): StatsPanel {
  const panel = required<HTMLElement>('#hud-stats');
  const toggle = required<HTMLButtonElement>('#hud-stats-toggle');
  const body = required<HTMLElement>('#hud-stats-body');
  let live: { journal: Journal; colony: Colony } | null = null;
  let paintedKey = '';

  const paint = (): void => {
    if (panel.hidden || !live) return;
    const { journal, colony } = live;
    const key = `${colony.seed}:${journal.days.length}:${colony.day}:${Math.floor(colony.hour)}`;
    if (key === paintedKey) return;
    paintedKey = key;
    // Le tableau reste ouvert d’une heure de jeu à l’autre.
    const open = new Set([...body.querySelectorAll<HTMLDetailsElement>('details[open]')].map((node) => node.id));
    body.replaceChildren(...content(selectStats(journal.days, colony)));
    for (const node of body.querySelectorAll('details')) node.open = open.has(node.id);
  };

  const setOpen = (open: boolean): void => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-pressed', String(open));
    if (!open) return;
    onOpen();
    paint();
  };

  toggle.addEventListener('click', () => setOpen(panel.hidden));
  required<HTMLButtonElement>('#hud-stats-close').addEventListener('click', () => setOpen(false));
  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement || event.ctrlKey || event.metaKey) return;
    if (event.key === 't' || event.key === 'T') setOpen(panel.hidden);
  });

  return {
    setOpen,
    sync(journal, colony) {
      live = { journal, colony };
      paint();
    },
  };
}

function content(stats: StatsView): HTMLElement[] {
  const period =
    stats.averageDays === 0
      ? 'Le premier bilan arrive à la fin de la journée.'
      : stats.averageDays === 1
        ? 'Bilan du dernier jour.'
        : `Moyennes par jour sur les ${stats.averageDays} derniers jours.`;
  const legend = element('p', 'm-0 mt-1 flex gap-3');
  legend.append(legendKey('bg-gain', 'Entré'), legendKey('bg-use', 'Sorti'));
  return [
    element('p', 'm-0 text-ink/70', period),
    ...(stats.averageDays > 0 ? [legend] : []),
    ...stats.topics.map(topicBlock),
    foodTable(stats),
    ...(stats.averageDays > 0 ? [dayTable(stats)] : []),
  ];
}

function topicBlock(topic: StatTopic): HTMLElement {
  const block = element('section', 'mt-3');
  const head = element('p', 'm-0 flex items-baseline justify-between gap-2');
  head.append(element('strong', 'text-sm font-medium', topic.title), element('span', '', stockText(topic)));
  block.append(head);
  if (topic.days.length === 0) return block;
  block.append(
    element(
      'p',
      'm-0 tabular-nums text-ink/80',
      `Entré ${qty(topic.gainedPerDay)} / jour, sorti ${qty(topic.usedPerDay)} / jour`
    )
  );
  if (topic.days.some((day) => day.gained + day.used > 0)) block.append(chart(topic));
  return block;
}

function stockText({ stock, unit, daysLeft }: StatTopic): string {
  const amount = `${qty(stock)} ${unit}`;
  if (daysLeft === null) return amount;
  return daysLeft < 1 ? `${amount}, moins d’un jour` : `${amount}, ${Math.floor(daysLeft)} j de réserve`;
}

/** Une colonne par jour : ce qui entre monte, ce qui sort descend, sur la même échelle. */
function chart(topic: StatTopic): SVGElement {
  const { width, height, barGap } = CHART;
  const peakUp = Math.max(...topic.days.map((day) => day.gained));
  const peakDown = Math.max(...topic.days.map((day) => day.used));
  const scale = (height - 14) / Math.max(peakUp + peakDown, 1e-6);
  const base = peakUp * scale;
  const slot = width / CHART_DAYS;
  const svg = svgNode('svg', { viewBox: `0 0 ${width} ${height}`, class: 'mt-1 block w-full', role: 'img' });
  svg.setAttribute('aria-label', `${topic.title}, entrées et sorties par jour`);
  topic.days.forEach((day, index) => {
    const x = index * slot;
    const column = svgNode('g', { class: 'stats-day' });
    column.setAttribute('data-tip', dayTip(day));
    const bar = { x: x + barGap / 2, width: slot - barGap };
    column.append(
      svgNode('rect', { x, y: 0, width: slot, height, class: 'stats-hit' }),
      svgNode('path', { d: barPath(bar.x, base - 1, bar.width, -Math.max(0, day.gained * scale - 1)), class: 'fill-gain' }),
      svgNode('path', { d: barPath(bar.x, base + 1, bar.width, Math.max(0, day.used * scale - 1)), class: 'fill-use' })
    );
    svg.append(column);
  });
  svg.append(svgNode('line', { x1: 0, x2: width, y1: base, y2: base, class: 'stats-axis' }));
  const last = topic.days.length - 1;
  for (const index of last === 0 ? [0] : [0, last]) {
    const label = svgNode('text', { x: (index + 0.5) * slot, y: height - 1, class: 'stats-label' });
    label.setAttribute('text-anchor', index === 0 ? 'start' : 'middle');
    if (index === 0) label.setAttribute('x', '2');
    label.textContent = `J${topic.days[index]!.day}`;
    svg.append(label);
  }
  return svg;
}

/** Barre carrée sur l’axe, arrondie au bout ; `length` négatif pour monter. */
function barPath(x: number, y: number, width: number, length: number): string {
  const size = Math.abs(length);
  if (size < 0.5) return '';
  const sign = Math.sign(length);
  const r = Math.min(4, size, width / 2);
  const end = y + length;
  return `M${x},${y}V${end - sign * r}Q${x},${end} ${x + r},${end}H${x + width - r}Q${x + width},${end} ${x + width},${end - sign * r}V${y}Z`;
}

function dayTip(day: StatDay): string {
  const parts = day.parts.map(({ label, amount }) => `${label} ${signed(amount)}`);
  return `Jour ${day.day} : ${parts.join(', ') || 'rien'}`;
}

function foodTable(stats: StatsView): HTMLElement {
  const rows = stats.foods.map((food) => [
    food.label,
    `−${food.relief}`,
    qty(food.stock),
    qty(food.gainedPerDay),
    qty(food.eatenPerDay),
    qty(food.spoiledPerDay),
  ]);
  return foldedTable('stats-foods', 'Par aliment', ['Aliment', 'Faim', 'Stock', 'Entré/j', 'Mangé/j', 'Gâté/j'], rows);
}

function dayTable(stats: StatsView): HTMLElement {
  const days = stats.topics[0]!.days.map((day, index) => [
    `J${day.day}`,
    ...stats.topics.map((topic) => `+${qty(topic.days[index]!.gained)} −${qty(topic.days[index]!.used)}`),
  ]);
  return foldedTable('stats-days', 'Jour par jour', ['Jour', ...stats.topics.map((topic) => topic.title)], days.reverse());
}

function foldedTable(id: string, title: string, heads: string[], rows: string[][]): HTMLElement {
  const details = document.createElement('details');
  details.id = id;
  details.className = 'hud-section mt-3';
  const table = element('table', 'stats-table');
  const row = (cells: string[], tag: 'th' | 'td'): HTMLElement => {
    const line = document.createElement('tr');
    line.append(...cells.map((cell) => element(tag, '', cell)));
    return line;
  };
  table.append(row(heads, 'th'), ...rows.map((cells) => row(cells, 'td')));
  details.append(element('summary', '', title), table);
  return details;
}

function legendKey(color: string, label: string): HTMLElement {
  const key = element('span', 'inline-flex items-center gap-1.5');
  key.append(element('span', `size-2.5 rounded-sm ${color}`), label);
  return key;
}

function element(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function svgNode(tag: string, attributes: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
}

function signed(value: number): string {
  return value < 0 ? `−${qty(-value)}` : `+${qty(value)}`;
}

function qty(value: number): string {
  return (Math.round(value * 10) / 10).toLocaleString('fr-FR');
}

function required<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Statistiques incomplètes : ${selector}`);
  return node;
}
