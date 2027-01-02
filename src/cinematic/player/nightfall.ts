import type { CameraPose } from '../evaluate';
import type { Sequence, Vec3 } from '../sequence';

/** Le soir, à la fin de l’intro, puis l’aube du premier matin, en secondes. */
export const DUSK = 4.5;
export const DAWN = 4.5;

/** Le soir s’arrête en pleine nuit, et l’aube en repart : l’écran est noir entre les deux. */
const DEEPEST = 23;
const BEFORE_DAWN = 5;

export type Night = {
  /** L’heure du ciel. */
  hour: number;
  /** Le noir sur l’image, de 0 à 1. À 1, la scène de l’intro laisse la place au jeu. */
  dark: number;
  /** Où en est la caméra entre la fin de l’intro et la vue du jeu, de 0 à 1. */
  glide: number;
};

/** Le soir tombe. `from` : l’heure où l’intro finit. */
export function duskAt(seconds: number, from: number): Night {
  const share = clamp(seconds / DUSK);
  return { hour: from + (DEEPEST - from) * share, dark: smooth((share - 0.45) / 0.5), glide: smooth(share / 2) };
}

/** Le matin se lève. `to` : l’heure où la partie commence. */
export function dawnAt(seconds: number, to: number): Night {
  const share = clamp(seconds / DAWN);
  const rise = 1 - (1 - share) ** 2;
  return { hour: BEFORE_DAWN + (to - BEFORE_DAWN) * rise, dark: 1 - smooth(share / 0.55), glide: smooth(0.5 + share / 2) };
}

/** La même séquence, dont la dernière image continue de vivre le temps du soir. */
export function withDusk(sequence: Sequence): Sequence {
  return { ...sequence, shots: sequence.shots.map((shot, index) => (index === sequence.shots.length - 1 ? { ...shot, duration: shot.duration + DUSK } : shot)) };
}

type View = Omit<CameraPose, 'focus'>;

/** La caméra tourne autour de ce qu’elle regarde : en ligne droite, elle raserait le sol ou les arbres. */
export function glideView(from: View, to: View, share: number): CameraPose {
  const [a, b] = [orbitOf(from), orbitOf(to)];
  const turn = Math.atan2(Math.sin(b.azimuth - a.azimuth), Math.cos(b.azimuth - a.azimuth));
  const mix = (start: number, end: number): number => start + (end - start) * share;
  const [radius, polar, azimuth] = [mix(a.radius, b.radius), mix(a.polar, b.polar), a.azimuth + turn * share];
  const target = from.target.map((value, axis) => mix(value, to.target[axis]!)) as unknown as Vec3;
  const flat = radius * Math.sin(polar);
  return {
    target,
    eye: [target[0] + flat * Math.sin(azimuth), target[1] + radius * Math.cos(polar), target[2] + flat * Math.cos(azimuth)],
    fov: mix(from.fov, to.fov),
    focus: radius,
  };
}

function orbitOf({ eye, target }: View): { radius: number; polar: number; azimuth: number } {
  const [x, y, z] = [eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]];
  const radius = Math.max(Math.hypot(x, y, z), 1e-4);
  return { radius, polar: Math.acos(y / radius), azimuth: Math.atan2(x, z) };
}

function clamp(share: number): number {
  return Math.min(1, Math.max(0, share));
}

function smooth(share: number): number {
  const u = clamp(share);
  return u * u * (3 - 2 * u);
}
