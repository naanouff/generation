import type { ActorId } from './sequence';

/** Les réglages qui se dosent, avec leurs bornes. Zéro ne change rien à l’image. */
export const LOOK_RANGES = {
  /** En diaphragmes : un de plus double la lumière. */
  exposure: [-3, 3],
  contrast: [-1, 1],
  saturation: [-1, 1],
  /** Du bleu à l’orangé. */
  temperature: [-1, 1],
  /** Du vert au magenta. */
  tint: [-1, 1],
  /** Halo autour des lumières vives. */
  glow: [0, 1],
  vignette: [0, 1],
  grain: [0, 1],
  /** Les couleurs se séparent au bord de l’image. */
  aberration: [0, 1],
  /** L’air froid : une brume qui traîne au sol et que la lumière du dehors traverse. */
  mist: [0, 1],
  /** L’air chaud qui fait trembler l’image au-dessus d’un feu. */
  heat: [0, 1],
  /** Ouverture : plus elle est grande, plus ce qui n’est pas au point est flou. */
  blur: [0, 1],
  /** Jusqu’où le tison colore de sa lumière un monde sans couleur, en mètres. */
  ember: [0, 3],
  /** La couleur que le soleil garde, autour de lui, dans un monde sans couleur. */
  sunset: [0, 1],
  /** Secondes que met la couleur, partie du tison, à gagner toute l’image. Elle arrive au bout à la fin du plan. */
  spread: [0, 20],
} as const satisfies Record<string, readonly [number, number]>;

export const LOOK_BARS = ['none', '1.85', '2.39'] as const;
export const FOCUS_TARGETS = ['keys', 'awa', 'tor'] as const satisfies readonly ('keys' | ActorId)[];

export type LookAmount = keyof typeof LOOK_RANGES;
export type LookTone = 'shadows' | 'highlights';

/** L’image d’un plan : lumière, couleurs, effets, profondeur et bandes noires. */
export type Look = Record<LookAmount, number> &
  /** La couleur des ombres et celle des lumières, `#rrggbb`. Un gris ne teinte rien. */
  Record<LookTone, string> & {
    /** Qui reste net : la distance des clés de caméra, ou un acteur suivi. */
    focusOn: (typeof FOCUS_TARGETS)[number];
    bars: (typeof LOOK_BARS)[number];
  };

const GREY = '#808080';

export const NEUTRAL_LOOK: Look = {
  exposure: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  shadows: GREY,
  highlights: GREY,
  glow: 0,
  vignette: 0,
  grain: 0,
  aberration: 0,
  mist: 0,
  heat: 0,
  blur: 0,
  ember: 0,
  sunset: 0,
  spread: 0,
  focusOn: 'keys',
  bars: 'none',
};

/** Des points de départ pour la couleur. Ils ne touchent ni à l’air, ni à la profondeur, ni aux bandes. */
export const LOOK_PRESETS: readonly { label: string; look: Partial<Look> }[] = [
  { label: 'Neutre', look: {} },
  { label: 'Froid de montagne', look: { temperature: -0.35, saturation: -0.2, contrast: 0.1, shadows: '#6c7f98', vignette: 0.2 } },
  { label: 'Braise', look: { temperature: 0.4, contrast: 0.15, shadows: '#8a7a72', highlights: '#96805f', glow: 0.4, vignette: 0.4 } },
  { label: 'Aube', look: { temperature: 0.15, tint: 0.1, contrast: -0.1, shadows: '#76809a', highlights: '#96836f', glow: 0.25 } },
  { label: 'Nuit', look: { exposure: -0.6, temperature: -0.4, saturation: -0.35, shadows: '#667a9e', vignette: 0.4 } },
  { label: 'Noir et blanc', look: { saturation: -1, contrast: 0.25, grain: 0.35, vignette: 0.25 } },
  { label: 'Tison', look: { saturation: -1, ember: 1.2 } },
];

const COLOUR_KEYS = [
  'exposure',
  'contrast',
  'saturation',
  'temperature',
  'tint',
  'shadows',
  'highlights',
  'glow',
  'vignette',
  'grain',
  'aberration',
  'ember',
  'sunset',
  'spread',
] as const satisfies readonly (keyof Look)[];

export function presetLook(current: Partial<Look> | undefined, preset: Partial<Look>): Partial<Look> {
  const neutral = Object.fromEntries(COLOUR_KEYS.map((key) => [key, NEUTRAL_LOOK[key]])) as Partial<Look>;
  return { ...current, ...neutral, ...preset };
}

export function lookOf(shot: { look?: Partial<Look> }): Look {
  return { ...NEUTRAL_LOOK, ...shot.look };
}

/** Ne garde que ce qui change l’image : un plan sans réglage n’alourdit pas le fichier. */
export function trimLook(look: Partial<Look>): Partial<Look> | undefined {
  const kept = (Object.keys(NEUTRAL_LOOK) as (keyof Look)[])
    .filter((key) => look[key] !== undefined && look[key] !== NEUTRAL_LOOK[key])
    .map((key) => [key, look[key]]);
  return kept.length > 0 ? (Object.fromEntries(kept) as Partial<Look>) : undefined;
}

/** Rayon de la couleur retrouvée quand elle part, puis quand elle a tout gagné, ciel compris, en mètres. */
const FRONT = { start: 0.3, end: 600 };

/** Jusqu’où la couleur s’est propagée, en mètres. Elle accélère : la caméra peut reculer, elle garde son avance. */
export function colourFront({ spread }: Look, local: number, duration: number): number {
  if (spread === 0) return 0;
  const done = 1 - (duration - local) / spread;
  return done <= 0 ? 0 : FRONT.start * (FRONT.end / FRONT.start) ** done;
}

/** De combien une teinte tire vers sa couleur, sans éclaircir ni assombrir. */
export function toneShift(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
  const grey = (r + g + b) / 3;
  return [r - grey, g - grey, b - grey];
}
