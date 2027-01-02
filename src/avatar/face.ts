/**
 * Le contrat d’un visage qui joue. Huit formes, dans cet ordre : le moteur n’en mélange pas davantage par maillage.
 * Un modèle les porte sous ces noms, avec les os `LeftEye`, `RightEye`, `Jaw` et `Tongue` sous l’os `Head`.
 */
export const FACE_SHAPES = [
  'blink',
  'squint',
  'browsUp',
  'browsDown',
  'browsSad',
  'smile',
  'frown',
  'mouthRound',
] as const;
export type FaceShape = (typeof FACE_SHAPES)[number];

/** Ce qui se règle sur un visage : les formes, puis la mâchoire et la langue, qui sont des os. */
export const FACE_CONTROLS = [...FACE_SHAPES, 'jawOpen', 'tongueUp'] as const;
export type FaceControl = (typeof FACE_CONTROLS)[number];

export const EYE_BONES = ['LeftEye', 'RightEye'] as const;
/** Les os de la bouche, et de combien chacun tourne autour de X quand son réglage vaut 1, en radians. */
export const MOUTH_BONES = [
  { bone: 'Jaw', control: 'jawOpen', turn: 0.227 },
  { bone: 'Tongue', control: 'tongueUp', turn: -0.3 },
] as const satisfies readonly { bone: string; control: FaceControl; turn: number }[];

type Shapes = Readonly<Partial<Record<FaceControl, number>>>;

/** Le ton du storyboard : personne ne pleure ni ne crie. */
export const EXPRESSIONS = {
  neutral: {},
  weary: { blink: 0.35, browsSad: 0.3, frown: 0.25 },
  sad: { blink: 0.2, browsSad: 0.8, frown: 0.6 },
  worried: { browsUp: 0.4, browsSad: 0.7, frown: 0.3, jawOpen: 0.1 },
  attentive: { browsUp: 0.35 },
  surprised: { browsUp: 0.9, jawOpen: 0.5 },
  determined: { squint: 0.4, browsDown: 0.6 },
  angry: { squint: 0.6, browsDown: 1, frown: 0.5 },
  blowing: { squint: 0.35, browsSad: 0.4, mouthRound: 0.6, jawOpen: 0.2 },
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

/** Le poids de chaque réglage, dans l’ordre de `FACE_CONTROLS`. */
export function faceWeights({ mood, blink }: Pick<FacePose, 'mood' | 'blink'>): number[] {
  return FACE_CONTROLS.map((shape) => {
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
