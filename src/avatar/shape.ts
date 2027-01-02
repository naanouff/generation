/**
 * La morphologie d’un personnage : chaque forme va de -1 à 1, et 0 est le corps tel que l’auteur l’a fait.
 * Elle s’ajoute au corps au repos, comme dans l’éditeur d’avatar de w3dts. Les expressions viennent par-dessus.
 */
export const BODY_FORMS = ['build', 'belly', 'shoulders', 'hips'] as const;
export const FACE_FORMS = ['jaw', 'cheeks', 'chin', 'nose'] as const;
export const FORMS = [...BODY_FORMS, ...FACE_FORMS] as const;
export type Form = (typeof FORMS)[number];
export type Shape = Readonly<Record<Form, number>>;

export const PLAIN_SHAPE = Object.fromEntries(FORMS.map((form) => [form, 0])) as Shape;

/** Ce que déplace chaque forme à pleine force, x y z par sommet. */
export type FormDeltas = ReadonlyMap<Form, Float32Array>;

/** `p = p0 + Σ force × déplacement`, toujours depuis le repos : revenir à zéro rend le corps d’origine. */
export function shapeOffsets(deltas: FormDeltas, shape: Shape, length: number): Float32Array {
  const offsets = new Float32Array(length);
  for (const [form, delta] of deltas) {
    const amount = shape[form];
    if (amount === 0) continue;
    for (let at = 0; at < length; at += 1) offsets[at]! += amount * delta[at]!;
  }
  return offsets;
}
