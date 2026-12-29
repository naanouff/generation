import type { AgeClass, HealthCause, Sex } from '../game/colony';

const AGE_LABELS: Record<Sex, Record<AgeClass, string>> = {
  woman: { child: 'enfant', adolescent: 'adolescente', adult: 'adulte', elder: 'ancienne' },
  man: { child: 'enfant', adolescent: 'adolescent', adult: 'adulte', elder: 'ancien' },
};

export const CAUSE_LABELS: Record<HealthCause | 'age', string> = {
  hunger: 'faim',
  thirst: 'soif',
  cold: 'froid',
  heat: 'chaleur',
  age: 'vieillesse',
};

export function ageLabel({ sex, age }: { sex: Sex; age: AgeClass }): string {
  return AGE_LABELS[sex][age];
}

/** « d’Awa », « de Tor ». */
export function ofName(name: string): string {
  return /^[AEIOUYÉÈ]/.test(name) ? `d’${name}` : `de ${name}`;
}
