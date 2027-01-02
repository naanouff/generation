import { BALANCE } from '../balance';
import { seasonForDay, yearOf } from '../clock';
import { fireOf, livingWorkers, stocksOf, type Colony } from '../colony';
import type { EventSink } from '../kernel/events';
import { isTree } from '../model/plants';
import { nodeIsHarvestable, type ResourceNodeInstance } from '../model/resourceNodes';
import { structureDef } from '../model/structures';
import { VALLEY } from '../model/valley';
import { issueStructureId } from './buildings';
import type { EventRuntime } from './events';
import { fellPlant, stumpOf } from './clearing';
import { freePose } from './gifts';

/** La crise de l’ère : en plein coup de froid, le bois manque. Abattre la berge, ou se serrer dans une hutte. */
export type LowFireChoice = 'fell' | 'huddle';

export const COMMON_HUT = 'common_hut';
const COMMON_HUT_REACH = 26;

/** Ce que la partie garde de la crise : le jour où elle s’est posée, et la réponse. */
export function lowFireOf({ events }: Colony): { day: number; choice: LowFireChoice | null } | null {
  const crisis = events.lowFire;
  return crisis?.announced ? { day: crisis.startDay, choice: crisis.choice as LowFireChoice | null } : null;
}

const NO_COLD_SNAP: EventRuntime = { startDay: 0, announced: false, choice: null };

/** Le coup de froid de l’année : son premier jour, et la réponse donnée. */
export function coldSnapOf({ events }: Pick<Colony, 'events'>): EventRuntime {
  return events.coldSnap ?? NO_COLD_SNAP;
}

/** Le premier jour sans coup de froid. À l’an 3, celui qui attend la crise dure jusqu’à elle. */
export function coldSnapEnd(colony: Colony): number {
  const { startDay } = coldSnapOf(colony);
  const planned = startDay + BALANCE.coldSnapDays;
  const crisis = lowFireOf(colony);
  if (crisis && crisis.day >= startDay) return Math.max(planned, crisis.day + BALANCE.lowFireColdDays);
  return coldHolds(colony) ? Number.POSITIVE_INFINITY : planned;
}

export function coldSnapIsOn(colony: Colony): boolean {
  return colony.day >= coldSnapOf(colony).startDay && colony.day < coldSnapEnd(colony);
}

/** Le feu brûle double par grand froid, et chaque jour un peu plus quand ce froid ne finit pas. Le printemps n’y change rien. */
export function coldFireFactor(colony: Colony): number {
  const overdue = lowFireOf(colony) ? 0 : Math.max(0, colony.day - coldSnapOf(colony).startDay - BALANCE.coldSnapDays + 1);
  const fuel = structureDef('campfire')!.heatSource!.dailyFuelBySeason;
  return (BALANCE.coldSnapFireFactor + overdue) * (fuel.winter / fuel[seasonForDay(colony.day)]);
}

/** Le bois qu’il faut pour finir ce coup de froid, cette nuit comprise. Sans fin connue, seule cette nuit compte. */
export function woodToHold(colony: Colony): number {
  const nights = coldSnapEnd(colony) - colony.day;
  const fuel = structureDef('campfire')!.heatSource!.dailyFuelBySeason;
  const tonight = fuel[seasonForDay(colony.day)] * coldFireFactor(colony);
  return tonight * (Number.isFinite(nights) ? nights : 1);
}

/** La question du froid se pose la veille, sauf l’hiver où la crise la remplace. */
export function asksAboutCold(colony: Colony): boolean {
  if (!mayCome(colony)) return true;
  if (yearOf(coldSnapOf(colony).startDay) >= BALANCE.lowFireLastYear) return false;
  const eve = BALANCE.fireWoodWinter;
  return stocksOf(colony).wood - eve >= coldSnapWood();
}

/** Le bois d’un coup de froid ordinaire. */
export function coldSnapWood(): number {
  return BALANCE.fireWoodWinter * BALANCE.coldSnapFireFactor * BALANCE.coldSnapDays;
}

export function lowFireDue(colony: Colony): boolean {
  return mayCome(colony) && !coldSnapOf(colony).announced && coldSnapIsOn(colony) && stocksOf(colony).wood + 1e-9 < woodToHold(colony);
}

/** Tous dans la même hutte, jour et nuit, tant que dure le froid. */
export function isHuddled(colony: Colony): boolean {
  return lowFireOf(colony)?.choice === 'huddle' && coldSnapIsOn(colony);
}

/** Les arbres de la berge : ceux de l’autre rive, face au camp, à quelques pas de l’eau. */
export function bankTrees(colony: Colony): ResourceNodeInstance[] {
  return colony.resourceNodes.filter((node) => isTree(node.kind) && onTheBank(node));
}

/** La berge abattue l’hiver de la crise ne reverdit pas. */
export function isBareBank(colony: Colony, node: Pick<ResourceNodeInstance, 'farBank' | 'position'>): boolean {
  return lowFireOf(colony)?.choice === 'fell' && onTheBank(node);
}

/** Il faut des bras, et de quoi finir le froid. */
export function canFellBank(colony: Colony): boolean {
  const season = seasonForDay(colony.day);
  const standing = bankTrees(colony)
    .filter((node) => nodeIsHarvestable(node, season))
    .reduce((sum, { remaining }) => sum + remaining, 0);
  return livingWorkers(colony).length > 0 && stocksOf(colony).wood + standing >= woodToHold(colony);
}

/** La réponse du joueur prend effet une seule fois : ce qu’elle laisse dans la vallée la marque. */
export function settleLowFire(colony: Colony, emit: EventSink['emit'] = () => undefined): Colony {
  const crisis = lowFireOf(colony);
  if (!crisis?.choice || colony.day !== crisis.day) return colony;
  return crisis.choice === 'fell' ? fellBank(colony, emit) : raiseCommonHut(colony, emit);
}

function fellBank(colony: Colony, emit: EventSink['emit']): Colony {
  const trees = bankTrees(colony);
  if (trees.length === 0) return colony;
  const workers = new Set(livingWorkers(colony).map(({ id }) => id));
  const before = stocksOf(colony).wood;
  const felled = trees.reduce(fellPlant, colony);
  const stumps = trees.map(stumpOf);
  emit({ type: 'bankFelled', trees: trees.length, wood: stocksOf(felled).wood - before, day: colony.day });
  return {
    ...felled,
    resourceNodes: [...felled.resourceNodes, ...stumps],
    people: felled.people.map((person) =>
      workers.has(person.id)
        ? {
            ...person,
            cold: Math.min(100, person.cold + BALANCE.bankFellingCold),
            fatigue: Math.min(100, person.fatigue + BALANCE.bankFellingFatigue),
          }
        : person
    ),
  };
}

function raiseCommonHut(colony: Colony, emit: EventSink['emit']): Colony {
  if (colony.structures.some(({ kind }) => kind === COMMON_HUT)) return colony;
  const pose = freePose(colony, COMMON_HUT, { near: VALLEY.camp.commonHut }, COMMON_HUT_REACH);
  if (!pose) return colony;
  const issued = issueStructureId(colony, COMMON_HUT);
  emit({ type: 'commonHutRaised', structureId: issued.id, day: colony.day });
  return {
    ...issued.colony,
    structures: [
      ...issued.colony.structures,
      { id: issued.id, kind: COMMON_HUT, position: { x: pose.x, z: pose.z }, yaw: pose.yaw, state: 'standing' },
    ],
  };
}

/** Une seule fois par partie, dès l’an 2, et seulement s’il y a un feu à garder. */
function mayCome(colony: Colony): boolean {
  return !lowFireOf(colony) && yearOf(coldSnapOf(colony).startDay) >= BALANCE.lowFireFirstYear && fireOf(colony) !== undefined;
}

function coldHolds(colony: Colony): boolean {
  return mayCome(colony) && !coldSnapOf(colony).announced && yearOf(coldSnapOf(colony).startDay) >= BALANCE.lowFireLastYear;
}

function onTheBank({ farBank, position }: Pick<ResourceNodeInstance, 'farBank' | 'position'>): boolean {
  return farBank === true && riverDistance(position) <= BALANCE.bankReach;
}

/** La distance au milieu de la rivière. */
function riverDistance({ x, z }: { x: number; z: number }): number {
  const { course } = VALLEY.river;
  return Math.min(
    ...course.slice(1).map((to, index) => {
      const from = course[index]!;
      const [dx, dz] = [to.x - from.x, to.z - from.z];
      const along = Math.min(1, Math.max(0, ((x - from.x) * dx + (z - from.z) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - from.x - along * dx, z - from.z - along * dz);
    })
  );
}

/** Ce que la question annonce avant le choix. */
export function lowFireNotes(colony: Colony): Record<LowFireChoice, string> {
  const days = coldSnapEnd(colony) - colony.day;
  const hands = livingWorkers(colony).length;
  const trees = bankTrees(colony).length;
  return {
    fell: canFellBank(colony)
      ? `Le feu tient et le travail continue. ${trees} arbres de la berge tombent et n’y repousseront pas. ${hands > 1 ? `${hands} personnes passent` : 'Une personne passe'} des heures dehors : froid +${BALANCE.bankFellingCold}, fatigue +${BALANCE.bankFellingFatigue}.`
      : 'La berge n’a plus assez de bois, ou personne n’a la force d’y aller.',
    huddle: `Le bois dure et la berge reste boisée. Plus personne ne travaille pendant ${days} jours, sauf pour soigner : les vivres et l’eau baissent. Une grande hutte commune reste au camp.`,
  };
}

export function lowFireText(colony: Colony): string {
  const wood = Math.floor(stocksOf(colony).wood + 1e-9);
  const left = wood < 1 ? 'il n’en reste plus' : `il en reste ${wood}`;
  return `En plein coup de froid, le bois manque : ${left}, il en faut ${Math.ceil(woodToHold(colony))} pour finir ce froid. Le feu va s’éteindre.`;
}
