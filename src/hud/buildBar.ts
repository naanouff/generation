import { BUILD_CATEGORIES } from '../gameView/buildCategories';
import { OBSTACLE_LABELS } from '../gameView/placementLabels';
import { structureLabel } from '../gameView/structureLabels';
import type { HudBuildingView } from './hudView';
import { iconMarkup, paintIcons } from './icons';
import { actionButton } from './inspectHud';
import { setTip } from './tooltip';

/** La barre du bas : un groupe d’icônes par catégorie d’ouvrage. */
export function paintBuildBar(
  root: HTMLElement,
  buildings: readonly HudBuildingView[],
  activeKind: string | null,
  onBuildDraft: (kind: string) => void,
  onCancelDraft: () => void
): void {
  const groups = BUILD_CATEGORIES.filter(({ id }) => buildings.some(({ category }) => category === id)).map(({ id, label }) => {
    const group = document.createElement('section');
    group.className = 'hud-build-group';
    group.setAttribute('aria-label', label);
    const title = document.createElement('h2');
    title.className = 'm-0 text-xs font-medium text-ink/75';
    title.textContent = label;
    const row = document.createElement('div');
    row.className = 'flex gap-1.5';
    row.append(
      ...buildings
        .filter((building) => building.category === id)
        .map((building) => buildButton(building, onBuildDraft, building.kind === activeKind))
    );
    group.append(title, row);
    return group;
  });
  root.replaceChildren(...groups);
  if (activeKind) {
    const cancel = actionButton('Annuler', 'x');
    cancel.classList.add('self-center');
    cancel.addEventListener('click', onCancelDraft);
    root.append(cancel);
  }
  paintIcons(root);
}

export function buildTip(building: HudBuildingView): string {
  const cost = building.woodCost > 0 ? [`${building.woodCost} bois`] : [];
  if (building.stoneCost > 0) cost.push(`${building.stoneCost} pierre`);
  if (building.rationCost > 0) cost.push(`${building.rationCost} rations`);
  if (building.takesSeeds) cost.push('le sac de graines');
  if (cost.length === 0) cost.push('sans matière');
  const tip = `${structureLabel(building.kind).name} · ${cost.join(' · ')} · ${building.points} points de travail`;
  return building.obstacle ? `${tip} · ${OBSTACLE_LABELS[building.obstacle]}` : tip;
}

function buildButton(
  building: HudBuildingView,
  onBuildDraft: (kind: string) => void,
  active: boolean
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hud-btn hud-build';
  setTip(button, buildTip(building));
  button.setAttribute('aria-pressed', String(active));
  const usable = !building.obstacle || active;
  // Pas `disabled` : l’infobulle doit pouvoir dire ce qui manque.
  button.setAttribute('aria-disabled', String(!usable));
  const cost =
    costMarkup('tree-pine', building.woodCost, building.lacksWood) +
    costMarkup('mountain', building.stoneCost, building.lacksStone) +
    costMarkup('utensils', building.rationCost, building.lacksRations) || costMarkup('hammer', building.points, false);
  button.innerHTML = `${iconMarkup(structureLabel(building.kind).icon, 'size-6')}<span class="flex items-center gap-1.5 text-xs">${cost}</span>`;
  button.addEventListener('click', () => {
    if (usable) onBuildDraft(building.kind);
  });
  return button;
}

function costMarkup(icon: string, amount: number, lacking: boolean): string {
  if (amount <= 0) return '';
  return `<span class="inline-flex items-center gap-0.5${lacking ? ' hud-alert' : ''}">${iconMarkup(icon, 'size-3.5')}${amount}</span>`;
}
