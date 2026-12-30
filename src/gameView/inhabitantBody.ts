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

/** Un adulte venu d’ailleurs garde ses habits de voyage. */
export function bodyOf({ sex, age, arrivedOn }: { sex: Sex; age: AgeClass; arrivedOn?: number }): InhabitantBody {
  if (age === 'adult' && arrivedOn !== undefined) return sex === 'woman' ? 'corps-f-passante' : 'corps-h-passant';
  return BODIES[sex][age];
}
