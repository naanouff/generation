import type { AgeClass, Sex } from '../game/colony';
import type { InhabitantBody } from '../mocup/layout';

/** Les anciens gardent le corps adulte tant qu’ils n’ont pas le leur. */
const BODIES: Record<Sex, Record<AgeClass, InhabitantBody>> = {
  woman: {
    child: 'corps-f-enfant',
    adolescent: 'corps-f-adolescente',
    adult: 'corps-f-adulte',
    elder: 'corps-f-adulte',
  },
  man: {
    child: 'corps-h-enfant',
    adolescent: 'corps-h-adolescent',
    adult: 'corps-h-adulte',
    elder: 'corps-h-adulte',
  },
};

export function bodyOf({ sex, age }: { sex: Sex; age: AgeClass }): InhabitantBody {
  return BODIES[sex][age];
}
