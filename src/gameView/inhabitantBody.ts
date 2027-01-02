import { CAST } from '../avatar/avatar';
import type { AgeClass, Sex } from '../game/colony';
import type { InhabitantBody } from '../mocup/layout';

const BODIES: Record<Sex, Record<AgeClass, InhabitantBody>> = {
  woman: {
    child: 'corps-f-enfant',
    adolescent: 'corps-f-adolescente',
    adult: 'corps-f-adulte',
    elder: 'corps-f-ancienne',
  },
  man: {
    child: 'corps-h-enfant',
    adolescent: 'corps-h-adolescent',
    adult: 'corps-h-adulte',
    elder: 'corps-h-ancien',
  },
};

type Someone = { id: string; sex: Sex; age: AgeClass; arrivedOn?: number };

/** Un personnage de la fiche a son propre corps, tant qu’il est adulte. Un adulte venu d’ailleurs garde ses habits de voyage. */
export function bodyOf({ id, sex, age, arrivedOn }: Someone): InhabitantBody {
  const own = age === 'adult' ? CAST.get(id)?.body : undefined;
  if (own) return own;
  if (age === 'adult' && arrivedOn !== undefined) return sex === 'woman' ? 'corps-f-passante' : 'corps-h-passant';
  return BODIES[sex][age];
}
