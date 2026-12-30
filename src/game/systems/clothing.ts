import { BALANCE } from '../balance';
import { stocksOf, takeStock, type Colony, type Person } from '../colony';
import type { EventSink } from '../kernel/events';

/** Une tenue se met quand il fait froid et se retire dès que l’on est bien. */
export function withOutfitWarmth(tempC: number, person: Person): number {
  if (tempC >= BALANCE.comfortTempC) return tempC;
  return Math.min(BALANCE.comfortTempC, tempC + person.clothingWarmthC);
}

export function isClothed(person: Person): boolean {
  return person.clothingWarmthC > 0;
}

/** Chaque tenue finie va au plus frileux de ceux qui n’en ont pas. */
export function wearOutfits(colony: Colony, emit: EventSink['emit'] = () => undefined): Colony {
  let next = colony;
  while (stocksOf(next).outfit >= 1 - 1e-6) {
    const [coldest] = next.people.filter((person) => person.alive && !isClothed(person)).sort((a, b) => b.cold - a.cold);
    if (!coldest) break;
    next = takeStock(next, 'outfit', 1);
    next = {
      ...next,
      people: next.people.map((person) =>
        person.id === coldest.id ? { ...person, clothingWarmthC: BALANCE.outfitWarmthC } : person
      ),
    };
    emit({ type: 'personClothed', personId: coldest.id, day: colony.day });
  }
  return next;
}
