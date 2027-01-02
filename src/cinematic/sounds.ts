import { locateShot, sequenceDuration, shotStart } from './evaluate';
import { SOUND_FILE, type Sequence, type Shot, type SoundCue, type SoundTrack } from './sequence';

/** Un son à sa place dans toute la séquence. Il peut déborder sur les plans suivants. */
export type SoundSpan = { cue: SoundCue; shotIndex: number; start: number; end: number };
export type SoundPatch = Partial<Omit<SoundCue, 'id' | 'file'>>;
export type SoundEdge = 'start' | 'end';

const SHORTEST = 0.05;
/** Au-delà, en secondes, un fichier posé sans choisir sa piste va aux musiques. */
const MUSIC_FROM = 30;

export function soundSpans(sequence: Sequence): SoundSpan[] {
  return sequence.shots.flatMap((shot, shotIndex) => {
    const from = shotStart(sequence, shotIndex);
    return shot.sounds.map((cue) => ({ cue, shotIndex, start: from + cue.t, end: from + cue.t + cue.length }));
  });
}

/** Les sons d’une piste, rangés sur autant de lignes qu’il en faut pour qu’aucun n’en cache un autre. */
export function soundRows(spans: readonly SoundSpan[], track: SoundTrack): SoundSpan[][] {
  const rows: SoundSpan[][] = [[]];
  for (const span of spans.filter(({ cue }) => cue.track === track).sort((a, b) => a.start - b.start)) {
    const row = rows.find((placed) => (placed.at(-1)?.end ?? 0) <= span.start + 1e-6);
    if (row) row.push(span);
    else rows.push([span]);
  }
  return rows;
}

/** Les fondus tiennent toujours dans le son, même raccourci. */
export function soundFades({ fadeIn, fadeOut, length }: SoundCue): { fadeIn: number; fadeOut: number } {
  const entry = Math.min(fadeIn, length);
  return { fadeIn: entry, fadeOut: Math.min(fadeOut, length - entry) };
}

/** La force du fondu, de 0 à 1, `into` secondes après le début du son. */
export function fadeAt(cue: SoundCue, into: number): number {
  const { fadeIn, fadeOut } = soundFades(cue);
  if (into < 0 || into > cue.length) return 0;
  if (into < fadeIn) return into / fadeIn;
  const left = cue.length - into;
  return left < fadeOut ? left / fadeOut : 1;
}

/** La musique et l’ambiance baissent de moitié sous une voix. En secondes : le temps de baisser, puis de revenir. */
const DUCK = { level: 0.5, before: 0.35, after: 0.7 };
export const DUCKED: readonly SoundTrack[] = ['music', 'ambience'];

/** Ce qu’il reste de la musique et de l’ambiance à cet instant, de 0 à 1 : elles s’effacent un peu avant qu’on parle. */
export function duckAt(spans: readonly SoundSpan[], time: number): number {
  const yielded = spans.map(({ cue, start, end }) => {
    if (cue.track !== 'voice' || cue.volume === 0) return 0;
    return Math.min(1, Math.max(0, Math.min((time - start + DUCK.before) / DUCK.before, (end + DUCK.after - time) / DUCK.after)));
  });
  return 1 - (1 - DUCK.level) * Math.max(0, ...yielded);
}

/** Où en est la lecture dans le fichier, `into` secondes après le début du son. */
export function soundPosition(cue: SoundCue, into: number, fileDuration: number): number {
  return cue.loop ? (cue.offset + into) % fileDuration : cue.offset + into;
}

/** Pose un fichier entier à cet instant de la séquence. */
export function addSound(
  sequence: Sequence,
  { file, duration, at, track }: { file: string; duration: number; at: number; track?: SoundTrack }
): { sequence: Sequence; id: string } {
  const id = freeId(sequence);
  const cue: SoundCue = {
    id,
    file,
    track: track ?? (duration >= MUSIC_FROM ? 'music' : 'sfx'),
    t: 0,
    offset: 0,
    length: duration,
    volume: 1,
    fadeIn: 0,
    fadeOut: 0,
    loop: false,
  };
  return { sequence: place(sequence, cue, at), id };
}

/** Le double commence où finit l’original. */
export function duplicateSound(sequence: Sequence, id: string): { sequence: Sequence; id: string } {
  const span = spanOf(sequence, id);
  if (!span) return { sequence, id };
  const copy = freeId(sequence);
  return { sequence: place(sequence, { ...span.cue, id: copy }, span.end), id: copy };
}

export function removeSound(sequence: Sequence, id: string): Sequence {
  return { ...sequence, shots: sequence.shots.map((shot) => withSounds(shot, shot.sounds.filter((cue) => cue.id !== id))) };
}

/** Un son déplacé appartient au plan où il commence. */
export function moveSound(sequence: Sequence, id: string, start: number): Sequence {
  const span = spanOf(sequence, id);
  return span ? place(removeSound(sequence, id), span.cue, start) : sequence;
}

/** `fileDuration` : la durée du fichier, si on la connaît. Sans boucle, un son ne dure pas plus que lui. */
export function updateSound(sequence: Sequence, id: string, patch: SoundPatch, fileDuration = Infinity): Sequence {
  return {
    ...sequence,
    shots: sequence.shots.map((shot) =>
      shot.sounds.some((cue) => cue.id === id)
        ? withSounds(shot, shot.sounds.map((cue) => (cue.id === id ? fit({ ...cue, ...patch }, shot, fileDuration) : cue)))
        : shot
    ),
  };
}

/** Tire un bord du son : ce qu’on entend ne glisse pas dans le temps, il y en a plus ou moins. */
export function trimSound(sequence: Sequence, id: string, edge: SoundEdge, time: number, fileDuration: number): Sequence {
  const span = spanOf(sequence, id);
  if (!span) return sequence;
  const { cue, start, end } = span;
  if (edge === 'end') return updateSound(sequence, id, { length: time - start }, fileDuration);
  const earliest = cue.loop ? 0 : Math.max(0, start - cue.offset);
  const from = Math.min(end - SHORTEST, Math.max(earliest, time));
  const offset = cue.offset + from - start;
  const wrapped = cue.loop ? ((offset % fileDuration) + fileDuration) % fileDuration : offset;
  return place(removeSound(sequence, id), { ...cue, offset: wrapped, length: end - from }, from);
}

/** L’instant voisin le plus proche, s’il y en a un à portée ; sinon l’instant lui-même. */
export function snapTime(time: number, points: readonly number[], reach: number): number {
  let best = time;
  let gap = reach;
  for (const point of points) {
    if (Math.abs(point - time) > gap) continue;
    gap = Math.abs(point - time);
    best = point;
  }
  return best;
}

/** Le nom d’un fichier importé, sûr pour le dossier ; nul si ce n’est pas un son. */
export function soundFileOf(fileName: string): string | null {
  const dot = fileName.lastIndexOf('.');
  const base = fileName
    .slice(0, Math.max(0, dot))
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const file = `${base}${fileName.slice(dot).toLowerCase()}`;
  return SOUND_FILE.test(file) ? file : null;
}

export function soundLabel(file: string): string {
  return file.slice(0, file.lastIndexOf('.')).replaceAll('-', ' ');
}

function spanOf(sequence: Sequence, id: string): SoundSpan | undefined {
  return soundSpans(sequence).find(({ cue }) => cue.id === id);
}

function place(sequence: Sequence, cue: SoundCue, start: number): Sequence {
  const { shotIndex, local } = locateShot(sequence, Math.min(sequenceDuration(sequence), Math.max(0, start)));
  return {
    ...sequence,
    shots: sequence.shots.map((shot, index) => (index === shotIndex ? withSounds(shot, [...shot.sounds, fit({ ...cue, t: local }, shot, Infinity)]) : shot)),
  };
}

function withSounds(shot: Shot, sounds: SoundCue[]): Shot {
  return { ...shot, sounds: sounds.sort((a, b) => a.t - b.t) };
}

/** Des valeurs justes, à la milliseconde : le fichier reste lisible. */
function fit(cue: SoundCue, shot: Shot, fileDuration: number): SoundCue {
  const round = (value: number): number => Math.round(value * 1000) / 1000;
  const offset = Math.min(Math.max(0, cue.offset), Math.max(0, fileDuration - SHORTEST));
  const longest = cue.loop ? Infinity : fileDuration - offset;
  return {
    ...cue,
    t: round(Math.min(shot.duration, Math.max(0, cue.t))),
    offset: round(offset),
    length: round(Math.max(SHORTEST, Math.min(longest, cue.length))),
    volume: round(cue.volume),
    fadeIn: round(Math.max(0, cue.fadeIn)),
    fadeOut: round(Math.max(0, cue.fadeOut)),
  };
}

function freeId(sequence: Sequence): string {
  const used = sequence.shots.flatMap(({ sounds }) => sounds.map(({ id }) => Number(/^s-(\d+)$/.exec(id)?.[1] ?? 0)));
  return `s-${Math.max(0, ...used) + 1}`;
}
