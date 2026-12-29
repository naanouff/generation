import { BALANCE } from '../game/balance';
import type { Colony } from '../game/colony';
import type { MilestoneChange } from '../game/kernel/events';
import { milestoneOf } from '../game/systems/milestone';
import type { News } from './news';

const { milestonePeople, milestoneYears } = BALANCE;
const YEARS = milestoneYears === 1 ? 'une année' : `${milestoneYears} années`;

export const MILESTONE_TITLE = `${milestonePeople} habitants pendant ${YEARS}`;

/** Ce que le joueur peut faire maintenant pour avancer. */
export function milestoneHint(colony: Colony): string {
  const { people, reachedOn } = milestoneOf(colony);
  if (reachedOn !== null) return 'Tenu. La suite, vers le village, n’est pas encore dans cette version.';
  if (people >= milestonePeople) return `Si vous passez sous ${milestonePeople}, le compte repart de zéro.`;
  return `Au printemps, un enfant naît s’il y a un couple, ${BALANCE.birthRations} rations et une place en hutte.`;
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
    lines: [`Au camp : ${names.join(', ')}.`, 'C’est la première condition pour devenir un village.'],
  };
}
