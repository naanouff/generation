import { yearOf } from '../game/clock';
import { stocksOf, structureById, type Colony } from '../game/colony';
import type { DomainEvent } from '../game/kernel/events';
import { BALANCE } from '../game/balance';
import { coldSnapWood } from '../game/systems/lowFire';
import type { News } from './news';

/** Face au camp, là où la berge s’est vidée. */
const BARE_BANK = { x: -17.5, z: 4 };

/** La veille : le joueur a encore une journée pour couper du bois. */
function coldComingNews(colony: Colony): News {
  const wood = Math.floor(stocksOf(colony).wood);
  const endless = yearOf(colony.day) >= BALANCE.lowFireLastYear;
  return {
    icon: 'snowflake',
    title: 'Un grand froid arrive demain',
    lines: [
      `Le feu brûlera le double de bois. Vous en avez ${wood}.`,
      endless ? 'Cette fois, personne ne sait dire quand il finira.' : `Il en faut ${coldSnapWood()} pour passer les ${BALANCE.coldSnapDays} nuits.`,
    ],
  };
}

function bankFelledNews({ trees, wood }: Extract<DomainEvent, { type: 'bankFelled' }>): News {
  return {
    icon: 'axe',
    title: 'La berge est abattue',
    lines: [`${trees} arbres sont tombés, ${Math.round(wood)} bois rentrent au camp. Le feu tiendra.`, 'De l’autre côté de l’eau, il ne reste que des souches.'],
    place: BARE_BANK,
  };
}

function commonHutNews(colony: Colony, id: string): News {
  const hut = structureById(colony, id);
  return {
    icon: 'house',
    title: 'Tous dans la même hutte',
    lines: ['Le feu brûle bas, mais il brûle. Chacun retrouvera son travail quand le froid sera passé.', 'La grande hutte reste au camp.'],
    ...(hut && { place: hut.position }),
  };
}

/** La nouvelle d’un moment de la crise, ou null. */
export function lowFireNewsOf(colony: Colony, event: DomainEvent): News | null {
  if (event.type === 'coldComing') return coldComingNews(colony);
  if (event.type === 'bankFelled') return bankFelledNews(event);
  if (event.type === 'commonHutRaised') return commonHutNews(colony, event.structureId);
  return null;
}
