import { BALANCE } from '../balance';
import { addStock, stocksOf, takeStock, type Colony, type Person } from '../colony';
import type { EventSink } from '../kernel/events';
import { newOutfit, OUTFIT_MATERIALS, outfitDaysLeft, type Outfit } from '../model/clothing';

type Emit = EventSink['emit'];
const ONE = 1 - 1e-6;

export function outfitWarmthC({ outfit }: Pick<Person, 'outfit'>): number {
  return outfit ? OUTFIT_MATERIALS[outfit.material].warmthC : 0;
}

/** Une tenue se met quand il fait froid et se retire dès que l’on est bien. */
export function withOutfitWarmth(tempC: number, person: Person): number {
  if (tempC >= BALANCE.comfortTempC) return tempC;
  return Math.min(BALANCE.comfortTempC, tempC + outfitWarmthC(person));
}

export function isClothed(person: Person): boolean {
  return person.outfit !== null;
}

/** Un jour de plus sur chaque tenue portée. Celle qui a fait son temps est perdue. */
export function wearDownOutfits(colony: Colony, emit: Emit = () => undefined): Colony {
  if (!colony.people.some((person) => person.alive && person.outfit)) return colony;
  return {
    ...colony,
    people: colony.people.map((person) => {
      if (!person.alive || !person.outfit) return person;
      const outfit = { ...person.outfit, wornDays: person.outfit.wornDays + 1 };
      const daysLeft = outfitDaysLeft(outfit);
      if (daysLeft === BALANCE.outfitThinDays) emit({ type: 'outfitThin', personId: person.id, day: colony.day });
      if (daysLeft > 0) return { ...person, outfit };
      emit({ type: 'outfitWornOut', personId: person.id, day: colony.day });
      return { ...person, outfit: null };
    }),
  };
}

/** La tenue d’un mort revient au tas avec son usure. Si le tas est plein, elle prend la place d’une peau brute. */
export function returnOutfits(colony: Colony, emit: Emit = () => undefined): Colony {
  let next = colony;
  for (const { id, alive, outfit } of colony.people) {
    if (alive || !outfit) continue;
    const kept = withOneMore(next) ?? withOneMore(takeStock(next, 'hide', 1));
    next = {
      ...(kept ? { ...kept, usedOutfits: [...kept.usedOutfits, outfit] } : next),
      people: next.people.map((person) => (person.id === id ? { ...person, outfit: null } : person)),
    };
    if (kept) emit({ type: 'outfitReturned', personId: id, day: colony.day });
  }
  return next;
}

/** Chaque tenue du tas va au plus frileux de ceux qui n’en ont pas. Celles qui ont servi partent d’abord. */
export function wearOutfits(colony: Colony, emit: Emit = () => undefined): Colony {
  let next = colony;
  while (stocksOf(next).outfit >= ONE) {
    const [coldest] = next.people.filter((person) => person.alive && !isClothed(person)).sort((a, b) => b.cold - a.cold);
    if (!coldest) break;
    const [outfit = newOutfit(), ...usedOutfits] = [...next.usedOutfits].sort(leastWornFirst);
    next = { ...takeStock(next, 'outfit', 1), usedOutfits };
    next = { ...next, people: next.people.map((person) => (person.id === coldest.id ? { ...person, outfit } : person)) };
    emit({ type: 'personClothed', personId: coldest.id, day: colony.day });
  }
  return next;
}

/** Le tas avec une tenue de plus, ou null s’il est plein. */
function withOneMore(colony: Colony): Colony | null {
  const next = addStock(colony, 'outfit', 1);
  return stocksOf(next).outfit - stocksOf(colony).outfit >= ONE ? next : null;
}

function leastWornFirst(a: Outfit, b: Outfit): number {
  return outfitDaysLeft(b) - outfitDaysLeft(a);
}
