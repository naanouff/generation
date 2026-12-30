import { BALANCE } from '../game/balance';
import type { Colony } from '../game/colony';
import type { MilestoneChange } from '../game/kernel/events';
import { standingCount } from '../game/colonyState';
import { couplesOf } from '../game/systems/lineage';
import { freePlaces } from '../game/systems/visitors';
import { milestoneOf } from '../game/systems/milestone';
import type { News } from './news';

const { milestonePeople, milestoneYears } = BALANCE;
const YEARS = milestoneYears === 1 ? 'une année' : `${milestoneYears} années`;

export const MILESTONE_TITLE = `${milestonePeople} habitants pendant ${YEARS}`;

/** Ce que le joueur peut faire maintenant pour avancer. */
export function milestoneHint(colony: Colony): string {
  const { people, reachedOn } = milestoneOf(colony);
  if (reachedOn !== null) return 'Tenu, même si le camp se vide ensuite.';
  if (people >= milestonePeople) return `Si vous passez sous ${milestonePeople}, le compte repart de zéro.`;
  if (freePlaces(colony) < 1) return 'Bâtissez une hutte : il n’y a de place ni pour un enfant, ni pour un nouveau venu.';
  const visit = `Chaque été, des gens passent et demandent à rester. Gardez une place et ${BALANCE.visitorRations} rations par personne.`;
  if (couplesOf(colony).length === 0) return visit;
  return `Au printemps, un enfant naît si vous avez ${BALANCE.birthRations} rations et une place. ${visit}`;
}

export function milestoneNews(colony: Colony, change: MilestoneChange): News {
  const { people, daysNeeded } = milestoneOf(colony);
  if (change === 'started') {
    return {
      icon: 'users',
      title: `Vous êtes ${people} au camp`,
      lines: [`Tenez ainsi ${daysNeeded} jours. Le compte se suit sous Objectif.`],
    };
  }
  if (change === 'lost') {
    return { icon: 'users', title: `Plus que ${people} au camp`, lines: [`Le compte repartira de zéro quand vous serez ${milestonePeople}.`] };
  }
  const names = colony.people.filter(({ alive }) => alive).map(({ name }) => name);
  return {
    icon: 'trophy',
    title: `Objectif tenu : ${MILESTONE_TITLE}`,
    lines: [`Au camp : ${names.join(', ')}.`, standingCount(colony, 'granary') > 0 ? 'Le grenier est déjà debout.' : 'Il reste à bâtir le grenier. Voyez Objectif.'],
  };
}
