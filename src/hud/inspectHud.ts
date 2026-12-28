import type { GameCommand } from '../game/step';
import type { Job } from '../game/colony';
import type { InspectView, SelectionTarget } from '../gameView/selection';
import { iconMarkup } from './icons';
import { siteCancelCommand } from './draftHud';

const JOB_LABELS: Record<Job, string> = {
  gathering: 'Cueillette',
  hunting: 'Chasse',
  wood: 'Bois',
  stone: 'Pierre',
  drying: 'Séchoir',
  building: 'Construction',
};

const AGE_LABELS = {
  adult: 'adulte',
  adolescent: 'adolescent',
  child: 'enfant',
} as const;

const BUILD_LABELS: Record<string, string> = {
  hut: 'Hutte',
  dryer: 'Séchoir',
  warehouse: 'Entrepôt',
};

export function paintInspect(
  title: HTMLElement,
  body: HTMLElement,
  actions: HTMLElement,
  view: InspectView,
  onCommand: (command: GameCommand) => void,
  onSelect: (target: SelectionTarget | null) => void
): void {
  title.textContent = inspectTitleText(view);
  body.replaceChildren(...inspectLines(view).map((line) => inspectLine(line)));
  actions.replaceChildren(...inspectButtons(view, onCommand, onSelect));
}

export function inspectStructureKey(view: InspectView): string {
  if (view.kind === 'agent') return `agent:${view.id}:${view.openPost ?? ''}`;
  if (view.kind === 'hut') return `hut:${view.index}:${view.standing}:${view.canBuild}`;
  if (view.kind === 'dryer') return `dryer:${view.standing}:${view.canBuild}`;
  if (view.kind === 'warehouse') return 'warehouse';
  if (view.kind === 'site') return `site:${view.siteId}:${view.building}`;
  if (view.kind === 'fire') return 'fire';
  if (view.kind === 'node') return `node:${view.id}:${view.canPrioritize}`;
  return `post:${view.job}:${view.canIncrement}:${view.canDecrement}`;
}

export function inspectTitleText(view: InspectView): string {
  if (view.kind === 'agent') return view.name;
  if (view.kind === 'hut') return view.standing ? `Hutte ${view.index + 1}` : 'Emplacement de hutte';
  if (view.kind === 'dryer') return view.standing ? 'Séchoir' : 'Emplacement de séchoir';
  if (view.kind === 'warehouse') return 'Entrepôt';
  if (view.kind === 'site') return `Chantier · ${BUILD_LABELS[view.building] ?? view.building}`;
  if (view.kind === 'fire') return 'Feu';
  if (view.kind === 'node') return view.label;
  return JOB_LABELS[view.job];
}

export function inspectLines(view: InspectView): string[] {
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
    const reserved = [`Avancement ${Math.round(view.progress * 100)} %`, `${view.woodReserved} bois réservés`];
    if (view.stoneReserved > 0) reserved.push(`${view.stoneReserved} pierre réservée`);
    return reserved;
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

export function inspectLine(text: string): HTMLElement {
  const line = document.createElement('p');
  line.className = 'm-0 mb-1';
  line.textContent = text;
  return line;
}

function inspectButtons(
  view: InspectView,
  onCommand: (command: GameCommand) => void,
  onSelect: (target: SelectionTarget | null) => void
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
  if (view.kind === 'site') {
    const command = siteCancelCommand(view);
    if (!command) return [];
    const button = actionButton('Annuler le chantier', 'x');
    button.addEventListener('click', () => {
      onCommand(command);
      onSelect(null);
    });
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

export function actionButton(label: string, icon: string): HTMLButtonElement {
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
