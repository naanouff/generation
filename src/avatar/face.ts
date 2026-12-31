/**
 * Le contrat d’un visage qui joue. Huit formes, dans cet ordre : le moteur n’en mélange pas davantage par maillage.
 * Un modèle les porte sous ces noms, avec les os `LeftEye` et `RightEye` sous l’os `Head`.
 */
export const FACE_SHAPES = [
  'blink',
  'squint',
  'browsUp',
  'browsDown',
  'browsSad',
  'smile',
  'frown',
  'mouthOpen',
] as const;
export type FaceShape = (typeof FACE_SHAPES)[number];

export const EYE_BONES = ['LeftEye', 'RightEye'] as const;

type Shapes = Readonly<Partial<Record<FaceShape, number>>>;

/** Le ton du storyboard : personne ne pleure ni ne crie. */
export const EXPRESSIONS = {
  neutral: {},
  weary: { blink: 0.35, browsSad: 0.3, frown: 0.25 },
  sad: { blink: 0.2, browsSad: 0.8, frown: 0.6 },
  worried: { browsUp: 0.4, browsSad: 0.7, frown: 0.3, mouthOpen: 0.1 },
  attentive: { browsUp: 0.35 },
  surprised: { browsUp: 0.9, mouthOpen: 0.5 },
  determined: { squint: 0.4, browsDown: 0.6 },
  angry: { squint: 0.6, browsDown: 1, frown: 0.5 },
  blowing: { squint: 0.35, browsSad: 0.4, mouthOpen: 0.3 },
  relieved: { blink: 0.25, browsSad: 0.25, smile: 0.4 },
  happy: { squint: 0.4, browsUp: 0.2, smile: 0.9 },
} as const satisfies Record<string, Shapes>;
export type Expression = keyof typeof EXPRESSIONS;

/** Où vont les yeux, dans le repère de la tête, en radians. Vers la gauche du personnage et vers le haut. */
export type Gaze = { readonly yaw: number; readonly pitch: number };
export const GAZE_AHEAD: Gaze = { yaw: 0, pitch: 0 };
export const EYE_YAW_MAX = 0.52;
export const EYE_PITCH_MAX = 0.35;

export type FacePose = {
  /** Des expressions et leur part. Une part manquante reste neutre. */
  readonly mood: Readonly<Partial<Record<Expression, number>>>;
  readonly gaze: Gaze;
  /** De 0 à 1 : la paupière qui se ferme, par-dessus l’expression. */
  readonly blink: number;
};

/** Le poids de chaque forme, dans l’ordre de `FACE_SHAPES`. */
export function faceWeights({ mood, blink }: Pick<FacePose, 'mood' | 'blink'>): number[] {
  return FACE_SHAPES.map((shape) => {
    let weight = 0;
    for (const [name, share] of Object.entries(mood)) {
      weight += ((EXPRESSIONS[name as Expression] as Shapes)[shape] ?? 0) * share;
    }
    const held = clamp(weight, 0, 1);
    return shape === 'blink' ? held + (1 - held) * clamp(blink, 0, 1) : held;
  });
}

/** Un œil ne tourne pas plus loin que son orbite. */
export function eyeGaze({ yaw, pitch }: Gaze): Gaze {
  return { yaw: clamp(yaw, -EYE_YAW_MAX, EYE_YAW_MAX), pitch: clamp(pitch, -EYE_PITCH_MAX, EYE_PITCH_MAX) };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
