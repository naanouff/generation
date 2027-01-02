import { BALANCE } from '../game/balance';
import { yearOf } from '../game/clock';
import type { Colony } from '../game/colony';
import { FOOD_IDS, type ResourceId } from '../game/model/resources';
import { dietOf, foodsEaten } from '../game/systems/diet';
import { RESOURCE_LABELS } from './resourceLabels';

const SOME_FOOD: Partial<Record<ResourceId, string>> = {
  fish: 'du poisson',
  meat: 'de la viande',
  fruit: 'des fruits',
  vegetable: 'des légumes',
  egg: 'des œufs',
  dried: 'du séché',
};

/** Ce que les repas font à la santé, ou null quand ils n’y changent rien. */
export function dietLine(colony: Colony): string | null {
  const diet = dietOf(colony);
  if (diet === 'varied') return 'Repas variés : la santé remonte plus vite';
  return diet === 'single' ? 'Un seul aliment : la santé ne remonte plus' : null;
}

/** L’infobulle du garde-manger. Rien la première année : les repas n’y comptent pas. */
export function mealsTip(colony: Colony): string | null {
  const foods = eatenFoods(colony);
  if (foods.length === 0 || yearOf(colony.day) < BALANCE.dietFirstYear) return null;
  const days = colony.meals.length;
  const eaten = `Mangé en ${days} jour${days > 1 ? 's' : ''} : ${foods.map((food) => RESOURCE_LABELS[food]).join(', ')}`;
  const effect = dietLine(colony) ?? (foods.length === BALANCE.dietVariedFoods - 1 ? 'Un troisième aliment, et la santé remontera plus vite' : null);
  return effect ? `${eaten}. ${effect}` : eaten;
}

/** La ligne du journal, le jour où le camp n’a plus mangé qu’une seule chose. */
export function singleFoodNews(before: Colony, after: Colony): string | null {
  if (dietOf(after) !== 'single' || dietOf(before) === 'single') return null;
  const [food] = eatenFoods(after);
  if (!food) return null;
  return `Le camp ne mange que ${SOME_FOOD[food]} depuis ${BALANCE.dietWindowDays} jours : la santé ne remonte plus. Rapportez autre chose`;
}

function eatenFoods(colony: Colony): ResourceId[] {
  const eaten = foodsEaten(colony);
  return FOOD_IDS.filter((food) => eaten.has(food));
}
