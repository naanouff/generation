import type { GameCommand } from '../game/step';
import { careLabel } from '../gameView/illnessLabels';
import { fatigueLines } from '../gameView/fatigueLabels';
import { JOB_LABELS } from '../gameView/jobLabels';
import { freeWorkersLabel, type JobStaffing } from '../gameView/jobStaffing';
import { ageLabel, outfitLines } from '../gameView/peopleLabels';
import type { InspectView, SelectionTarget } from '../gameView/selection';
import { resourceTitle } from '../gameView/resourceLabels';
import { structureLabel } from '../gameView/structureLabels';
import { iconMarkup } from './icons';
import { siteCancelCommand } from './draftHud';

const GAIT_LABELS = {
  graze: 'Broute',
  walk: 'Se déplace',
  sleep: 'Dort',
  down: 'Abattu',
} as const;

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
  if (view.kind === 'animal') return view.id;
  if (view.kind === 'hut') return `hut:${view.index}:${view.standing}:${view.canBuild}`;
  if (view.kind === 'building') {
    return view.staffing ? `${view.id}:${view.staffing.canIncrement}:${view.staffing.canDecrement}` : view.id;
  }
  if (view.kind === 'site') return `site:${view.siteId}:${view.building}`;
  if (view.kind === 'node') return `node:${view.id}:${view.canPrioritize}`;
  return `post:${view.job}:${view.canIncrement}:${view.canDecrement}`;
}

export function inspectTitleText(view: InspectView): string {
  if (view.kind === 'agent') return view.name;
  if (view.kind === 'animal') return view.label;
  if (view.kind === 'hut' && view.sharedIn !== null) return 'Grande hutte';
  if (view.kind === 'hut') return view.standing ? `Hutte ${view.index + 1}` : 'Emplacement de hutte';
  if (view.kind === 'building') return structureLabel(view.building).name;
  if (view.kind === 'site') return `Chantier · ${structureLabel(view.building).name}`;
  if (view.kind === 'node') return view.label;
  return JOB_LABELS[view.job];
}

export function inspectLines(view: InspectView): string[] {
  if (view.kind === 'agent') {
    const job = view.illness.length > 0 ? 'malade' : view.job ? JOB_LABELS[view.job] : 'camp';
    return [
      `${ageLabel(view)} · ${job}`,
      `Faim ${Math.round(view.hunger)} · Soif ${Math.round(view.thirst)} · Froid ${Math.round(view.cold)} · Santé ${Math.round(view.health)}`,
      `Ressenti ${Math.round(view.feltTempC)} °C`,
      ...view.departure,
      ...view.illness,
      ...(view.diet ? [view.diet] : []),
      ...fatigueLines(view),
      ...outfitLines(view.outfit),
      ...view.family,
    ];
  }
  if (view.kind === 'animal') return animalLines(view);
  if (view.kind === 'hut') {
    if (view.sharedIn !== null) {
      const sheltered = view.occupants.length > 0 ? [`À l’abri du froid : ${view.occupants.join(', ')}`] : [];
      return [`Tout le camp s’y est serré l’hiver de l’an ${view.sharedIn}`, ...sheltered, 'Le reste du temps, chacun dort dans sa hutte'];
    }
    if (!view.standing) return [`${view.woodCost} bois · ${view.points} pts`];
    return [
      `${view.occupants.length} / ${view.places} places`,
      view.occupants.length > 0 ? view.occupants.join(', ') : 'Vide',
      `+${view.warmthC} °C la nuit`,
    ];
  }
  if (view.kind === 'building') return buildingLines(view);
  if (view.kind === 'site') {
    const reserved = [`Avancement ${Math.round(view.progress * 100)} %`];
    if (view.woodReserved > 0) reserved.push(`${view.woodReserved} bois réservés`);
    if (view.stoneReserved > 0) reserved.push(`${view.stoneReserved} pierre réservée`);
    if (view.rationsReserved > 0) reserved.push(`${view.rationsReserved} rations pour nourrir le chantier`);
    return reserved;
  }
  if (view.kind === 'node') {
    if (view.maxAmount === 0) return [view.hint];
    return [`${formatQty(view.remaining)} / ${view.maxAmount} · ${view.label}`, view.hint];
  }
  if (view.job === 'care') return [peopleCount(view.assigned), careLabel(view) || 'aucun malade'];
  const state = view.locked ? 'fermé' : view.blocked ? 'bloqué' : 'ouvert';
  return [`${peopleCount(view.assigned)} · ${state}`, `Gain estimé ${formatQty(view.estimatedGain)}`];
}

function animalLines(view: Extract<InspectView, { kind: 'animal' }>): string[] {
  const lines = [GAIT_LABELS[view.gait], `Donne ${view.meat} de viande${view.hides > 0 ? ' et une peau' : ''}`];
  if (view.gait === 'down') return lines;
  if (view.trackedShare !== null) lines.push(`Suivi par la chasse, approche ${Math.round(view.trackedShare * 100)} %`);
  if (view.escapes > 0) lines.push(`A fui ${view.escapes} fois`);
  return lines;
}

function buildingLines(view: Extract<InspectView, { kind: 'building' }>): string[] {
  const lines: string[] = view.land ? [view.building === 'cleared_land' ? 'Plus rien n’y repousse' : 'Une terre semée', view.land] : [];
  if (view.heat) {
    lines.push(
      view.heat.lit ? 'Allumé' : 'Éteint',
      `${formatQty(view.heat.woodCost)} bois / jour`,
      `${view.heat.warmthNearC} °C → ${view.heat.warmthFarC} °C jusqu’à ${view.heat.radiusM} m`
    );
  }
  if (view.staffing) {
    const { job, assigned, estimatedGain, blocked, freeWorkers } = view.staffing;
    lines.push(`Métier ${JOB_LABELS[job]} : ${peopleCount(assigned)}`);
    if (blocked) lines.push('Travail bloqué');
    else if (assigned > 0) lines.push(`Gain estimé ${formatQty(estimatedGain)} / jour`);
    lines.push(freeWorkersLabel(freeWorkers));
  }
  if (view.storage) {
    const { capacity, kept } = view.storage;
    const total = formatQty(kept.reduce((sum, { amount }) => sum + amount, 0));
    lines.push(capacity === null ? `Garde ${total}` : `Garde ${total} / ${capacity}`);
    if (kept.length === 0) lines.push('Vide');
    for (const { resource, amount } of kept) lines.push(`${resourceTitle(resource)} : ${formatQty(amount)}`);
  }
  return lines;
}

function peopleCount(count: number): string {
  return `${count} personne${count > 1 ? 's' : ''}`;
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
  if (view.kind === 'post') return staffingButtons(view, onCommand);
  if (view.kind === 'building' && view.staffing) return staffingButtons(view.staffing, onCommand);
  return [];
}

function staffingButtons(staffing: JobStaffing, onCommand: (command: GameCommand) => void): HTMLButtonElement[] {
  const { job } = staffing;
  const minus = actionButton('Retirer', 'minus');
  minus.disabled = !staffing.canDecrement;
  minus.addEventListener('click', () => onCommand({ type: 'assign', job, delta: -1 }));
  const plus = actionButton('Ajouter', 'plus');
  plus.disabled = !staffing.canIncrement;
  plus.addEventListener('click', () => onCommand({ type: 'assign', job, delta: 1 }));
  return [minus, plus];
}

export function actionButton(label: string, icon: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hud-btn gap-1.5 px-2';
  button.innerHTML = `${iconMarkup(icon)}<span>${label}</span>`;
  return button;
}

function formatQty(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}
