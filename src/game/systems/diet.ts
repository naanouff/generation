import { BALANCE } from '../balance';
import { yearOf } from '../clock';
import type { Colony } from '../colony';
import { RESOURCE_DEFS, type ResourceId } from '../model/resources';

/** `varied` guérit plus vite, `plain` comme d’habitude, `single` ne remonte plus la santé. */
export type Diet = 'varied' | 'plain' | 'single';

/** Le camp mange ensemble : ses repas se comptent une fois pour tous. */
export function foodsEaten(colony: Colony): ReadonlySet<ResourceId> {
  return new Set(colony.meals.flat());
}

/** La première année, et tant que les derniers jours ne sont pas connus, on guérit comme d’habitude. */
export function dietOf(colony: Colony): Diet {
  if (yearOf(colony.day) < BALANCE.dietFirstYear) return 'plain';
  const foods = foodsEaten(colony).size;
  if (foods >= BALANCE.dietVariedFoods) return 'varied';
  return foods <= 1 && colony.meals.length >= BALANCE.dietWindowDays ? 'single' : 'plain';
}

export function dailyHealing(colony: Colony): number {
  const diet = dietOf(colony);
  if (diet === 'varied') return BALANCE.healthRecoverVaried;
  return diet === 'single' ? BALANCE.healthRecoverSingle : BALANCE.healthRecover;
}

/** Note le repas du soir. Une miette ne compte pas : il en faut une vraie part. */
export function noteMeal(colony: Colony, eaten: ReadonlyArray<readonly [ResourceId, number]>): Colony {
  const rations = eaten.map(([food, amount]) => [food, amount * RESOURCE_DEFS[food].rationValue] as const);
  const total = rations.reduce((sum, [, amount]) => sum + amount, 0);
  const meal = rations.filter(([, amount]) => amount > 0 && amount >= total * BALANCE.dietFoodShare).map(([food]) => food);
  return { ...colony, meals: [...colony.meals, meal].slice(-BALANCE.dietWindowDays) };
}
