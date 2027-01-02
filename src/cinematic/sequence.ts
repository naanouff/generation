import { EXPRESSIONS, type Expression } from '../avatar/face';
import type { Outfit } from '../avatar/outfit';
import { FOCUS_TARGETS, LOOK_BARS, LOOK_RANGES, trimLook, type Look, type LookAmount } from './look';
import { WEATHER_MODES, type WeatherMode } from '../mocup/weather';

export const SEQUENCE_VERSION = 1;

export const EASES = ['linear', 'smooth', 'spline'] as const;
export const ACTOR_IDS = ['awa', 'tor'] as const;
export const CARRIES = ['none', 'basket', 'axe', 'axe-faggot'] as const;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
/** Ce que regarde un acteur : devant lui, la caméra du plan, l’autre acteur ou un point du décor. */
export const GAZES = ['ahead', 'camera', 'partner', 'point'] as const;
/** Les pistes de son : chacune se coupe à part. */
export const SOUND_TRACKS = ['voice', 'music', 'ambience', 'sfx'] as const;
/** Les tenues d’un plan : personne n’y joue dévêtu. */
export const SHOT_OUTFITS = ['winter', 'summer', 'travel'] as const satisfies readonly Outfit[];
/** Comment un plan arrive : la dernière image du précédent s’efface sur lui, ou l’image passe par le noir ou le blanc. */
export const ENTRIES = ['dissolve', 'black', 'white'] as const;
/** Secondes. */
export const LONGEST_ENTRY = 4;
export const FORMATS = ['fullscreen', 'pip'] as const;

export type Vec3 = readonly [number, number, number];
export type Ease = (typeof EASES)[number];
export type ActorId = (typeof ACTOR_IDS)[number];
export type Carry = (typeof CARRIES)[number];
export type Season = (typeof SEASONS)[number];
export type GazeTarget = (typeof GAZES)[number];
export type SoundTrack = (typeof SOUND_TRACKS)[number];
export type ShotOutfit = (typeof SHOT_OUTFITS)[number];
export type Entry = { kind: (typeof ENTRIES)[number]; duration: number };
export type SequenceFormat = (typeof FORMATS)[number];

/** L’interpolation se lit sur la clé de départ du segment. */
export type CameraKey = {
  t: number;
  eye: Vec3;
  target: Vec3;
  /** Focale verticale, en degrés. */
  fov: number;
  /** Distance de mise au point, en mètres. */
  focus: number;
  ease: Ease;
};

export type ActorKey = {
  t: number;
  x: number;
  z: number;
  yaw: number;
  clip: string;
  carry: Carry;
  ease: Ease;
};

/** Le visage prend cette expression à la clé, au bout d’un passage de `fade` secondes, puis la garde. */
export type FaceKey = {
  t: number;
  expression: Expression;
  /** De 0 à 1. */
  strength: number;
  gaze: GazeTarget;
  /** Le point regardé, dans le monde, quand `gaze` vaut `point`. */
  point?: Vec3;
  fade: number;
};

/** La force du tison, de 0 à 1. Elle passe en douceur d’une clé à la suivante. */
export type FireKey = { t: number; strength: number };

/** Un son posé. Il part dans son plan, et peut déborder sur les suivants : une musique couvre alors toute la séquence. */
export type SoundCue = {
  /** Unique dans la séquence. */
  id: string;
  /** Son fichier dans `public/sounds/`, avec l’extension. */
  file: string;
  track: SoundTrack;
  /** Secondes depuis le début du plan. */
  t: number;
  /** Secondes sautées au début du fichier. */
  offset: number;
  /** Secondes entendues. */
  length: number;
  /** De 0 à 2 ; à 1, le fichier tel quel. */
  volume: number;
  fadeIn: number;
  fadeOut: number;
  /** Le fichier recommence jusqu’au bout de `length`. */
  loop: boolean;
};

export type Ambiance = { hour: number; weather: WeatherMode; season: Season };

/** Les temps des clés sont relatifs au plan : rien ne s’interpole d’un plan au suivant. */
export type Shot = {
  id: string;
  duration: number;
  set: string;
  ambiance: Ambiance;
  board: string;
  note: string;
  /** Le passage depuis le plan précédent. Sans lui, une coupe franche. */
  entry?: Entry;
  /** Quand paraît le titre du jeu, en secondes depuis le début du plan. Il s’efface avant la fin. */
  title?: number;
  /** L’image du plan ; ce qui n’y est pas reste neutre. */
  look?: Partial<Look>;
  camera: CameraKey[];
  actors: Record<ActorId, ActorKey[]>;
  /** La tenue choisie pour ce plan. Sans choix : celle de la fiche, ou celle de la saison. */
  outfits?: Partial<Record<ActorId, ShotOutfit>>;
  /** Le jeu des visages. Sans clé, un visage est neutre et regarde devant lui. */
  faces: Record<ActorId, FaceKey[]>;
  /** La vie du tison. Sans clé, il brûle bien pendant tout le plan. */
  fire: FireKey[];
  sounds: SoundCue[];
};

/** Un modèle posé dans un décor. */
export type SetProp = {
  id: string;
  /** Le nom de son fichier dans `public/models/`, sans l’extension. */
  model: string;
  x: number;
  z: number;
  yaw: number;
  /** Hauteur du modèle, en mètres : elle fixe sa taille. */
  height: number;
  /** Mètres au-dessus du sol. */
  lift: number;
  /** Penché sur le côté, en radians : un quart de tour couche une hache. */
  tilt?: number;
  /** Le seul plan où on le voit ; sans lui, tous les plans du décor. */
  shot?: string;
};

export type Sequence = {
  version: typeof SEQUENCE_VERSION;
  id: string;
  format: SequenceFormat;
  shots: Shot[];
  /** Les décors recomposés, par nom : chacun remplace les modèles d’origine de ce décor. */
  sets: Record<string, SetProp[]>;
};

export type ParseResult = { ok: true; sequence: Sequence } | { ok: false; error: string };

/** Minuscules, chiffres et tirets : un nom qui ne sort jamais de son dossier. */
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Un nom de fichier son, sans chemin : lui aussi reste dans son dossier. */
export const SOUND_FILE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:mp3|ogg|opus|wav|flac)$/;
export const LOUDEST = 2;

class Invalid extends Error {}

export function parseSequence(value: unknown): ParseResult {
  try {
    return { ok: true, sequence: readSequence(value) };
  } catch (error) {
    if (error instanceof Invalid) return { ok: false, error: error.message };
    throw error;
  }
}

export function serializeSequence(sequence: Sequence): string {
  const { sets, ...rest } = { ...sequence, shots: sequence.shots.map(compactShot) };
  return `${JSON.stringify(Object.keys(sets).length > 0 ? { ...rest, sets } : rest, null, 2)}\n`;
}

/** Un plan sans jeu de visage, sans son, ou au tison égal, n’en dit rien dans le fichier. */
function compactShot({ faces, fire, sounds, ...rest }: Shot): object {
  const shot = { ...rest, ...(fire.length > 0 ? { fire } : {}), ...(sounds.length > 0 ? { sounds } : {}) };
  const played = Object.entries(faces).filter(([, keys]) => keys.length > 0);
  return played.length > 0 ? { ...shot, faces: Object.fromEntries(played) } : shot;
}

function readSequence(value: unknown): Sequence {
  const raw = record(value, 'séquence');
  if (raw.version !== SEQUENCE_VERSION) throw new Invalid(`Version inconnue : ${String(raw.version)}`);
  const shots = list(raw.shots, 'plans').map((shot, index) => readShot(shot, `plan ${index + 1}`));
  if (shots.length === 0) throw new Invalid('La séquence n’a aucun plan');
  const sounds = shots.flatMap((shot) => shot.sounds.map(({ id }) => id));
  if (new Set(sounds).size < sounds.length) throw new Invalid('Deux sons ont le même identifiant');
  return {
    version: SEQUENCE_VERSION,
    id: slug(raw.id, 'identifiant'),
    format: oneOf(raw.format, FORMATS, 'format'),
    shots,
    sets: readSets(raw.sets),
  };
}

function readSets(value: unknown): Record<string, SetProp[]> {
  if (value === undefined) return {};
  return Object.fromEntries(
    Object.entries(record(value, 'décors')).map(([name, items]) => {
      const where = `décor ${slug(name, 'décor')}`;
      const props = list(items, where).map((item, index) => readProp(item, `${where}, modèle ${index + 1}`));
      if (new Set(props.map((prop) => prop.id)).size < props.length) throw new Invalid(`${where} : deux modèles ont le même identifiant`);
      return [name, props];
    })
  );
}

function readProp(value: unknown, where: string): SetProp {
  const raw = record(value, where);
  const height = number(raw.height, `${where}, taille`);
  if (height <= 0) throw new Invalid(`${where} : la taille doit être positive`);
  return {
    id: slug(raw.id, `${where}, identifiant`),
    model: slug(raw.model, `${where}, fichier`),
    x: number(raw.x, `${where}, x`),
    z: number(raw.z, `${where}, z`),
    yaw: number(raw.yaw, `${where}, orientation`),
    height,
    lift: number(raw.lift, `${where}, hauteur du sol`),
    ...(raw.tilt === undefined ? {} : { tilt: number(raw.tilt, `${where}, inclinaison`) }),
    ...(raw.shot === undefined ? {} : { shot: text(raw.shot, `${where}, plan`) }),
  };
}

function readShot(value: unknown, where: string): Shot {
  const raw = record(value, where);
  const duration = number(raw.duration, `${where}, durée`);
  if (duration <= 0) throw new Invalid(`${where} : la durée doit être positive`);
  const ambiance = record(raw.ambiance, `${where}, ambiance`);
  const actors = raw.actors === undefined ? {} : record(raw.actors, `${where}, acteurs`);
  const faces = raw.faces === undefined ? {} : record(raw.faces, `${where}, visages`);
  const keysOf = <T extends { t: number }>(items: unknown, read: (item: unknown, at: string) => T, name: string): T[] =>
    sortByTime(
      (items === undefined ? [] : list(items, `${where}, ${name}`)).map((item, index) => {
        const key = read(item, `${where}, ${name} ${index + 1}`);
        if (key.t < 0 || key.t > duration) throw new Invalid(`${where} : une clé ${name} sort du plan`);
        return key;
      })
    );
  return {
    id: text(raw.id, `${where}, identifiant`),
    duration,
    set: slug(raw.set, `${where}, décor`),
    ambiance: {
      hour: number(ambiance.hour, `${where}, heure`),
      weather: oneOf(ambiance.weather, WEATHER_MODES, `${where}, météo`),
      season: oneOf(ambiance.season, SEASONS, `${where}, saison`),
    },
    board: raw.board === undefined ? '' : text(raw.board, `${where}, croquis`),
    note: raw.note === undefined ? '' : text(raw.note, `${where}, note`),
    ...(raw.entry === undefined ? {} : { entry: readEntry(raw.entry, `${where}, passage`) }),
    ...(raw.title === undefined ? {} : { title: readTitle(raw.title, duration, where) }),
    ...(raw.look === undefined ? {} : { look: readLook(raw.look, `${where}, image`) }),
    camera: keysOf(raw.camera, readCameraKey, 'caméra'),
    actors: Object.fromEntries(ACTOR_IDS.map((id) => [id, keysOf(actors[id], readActorKey, id)])) as Record<
      ActorId,
      ActorKey[]
    >,
    ...(raw.outfits === undefined ? {} : { outfits: readOutfits(raw.outfits, `${where}, tenues`) }),
    faces: Object.fromEntries(ACTOR_IDS.map((id) => [id, keysOf(faces[id], readFaceKey, `visage ${id}`)])) as Record<ActorId, FaceKey[]>,
    fire: keysOf(raw.fire, readFireKey, 'tison'),
    sounds: keysOf(raw.sounds, readSound, 'son'),
  };
}

function readEntry(value: unknown, where: string): Entry {
  const raw = record(value, where);
  const duration = number(raw.duration, `${where}, durée`);
  if (duration <= 0 || duration > LONGEST_ENTRY) throw new Invalid(`${where} : la durée va jusqu’à ${LONGEST_ENTRY} s`);
  return { kind: oneOf(raw.kind, ENTRIES, where), duration };
}

function readTitle(value: unknown, duration: number, where: string): number {
  const at = number(value, `${where}, titre`);
  if (at < 0 || at > duration) throw new Invalid(`${where} : le titre sort du plan`);
  return at;
}

function readOutfits(value: unknown, where: string): Partial<Record<ActorId, ShotOutfit>> {
  return Object.fromEntries(
    Object.entries(record(value, where)).map(([id, outfit]) => [oneOf(id, ACTOR_IDS, where), oneOf(outfit, SHOT_OUTFITS, `${where}, ${id}`)])
  );
}

function readLook(value: unknown, where: string): Partial<Look> | undefined {
  const raw = record(value, where);
  const look: Partial<Look> = {};
  for (const [key, [min, max]] of Object.entries(LOOK_RANGES) as [LookAmount, readonly [number, number]][]) {
    if (raw[key] === undefined) continue;
    const amount = number(raw[key], `${where}, ${key}`);
    if (amount < min || amount > max) throw new Invalid(`${where}, ${key} : de ${min} à ${max}`);
    look[key] = amount;
  }
  for (const key of ['shadows', 'highlights'] as const) {
    if (raw[key] === undefined) continue;
    const colour = text(raw[key], `${where}, ${key}`);
    if (!/^#[0-9a-f]{6}$/i.test(colour)) throw new Invalid(`${where}, ${key} : couleur #rrggbb attendue`);
    look[key] = colour;
  }
  if (raw.focusOn !== undefined) look.focusOn = oneOf(raw.focusOn, FOCUS_TARGETS, `${where}, mise au point`);
  if (raw.bars !== undefined) look.bars = oneOf(raw.bars, LOOK_BARS, `${where}, bandes`);
  return trimLook(look);
}

function readCameraKey(value: unknown, where: string): CameraKey {
  const raw = record(value, where);
  return {
    t: number(raw.t, `${where}, temps`),
    eye: vec3(raw.eye, `${where}, œil`),
    target: vec3(raw.target, `${where}, cible`),
    fov: number(raw.fov, `${where}, focale`),
    focus: number(raw.focus, `${where}, mise au point`),
    ease: oneOf(raw.ease, EASES, `${where}, interpolation`),
  };
}

function readActorKey(value: unknown, where: string): ActorKey {
  const raw = record(value, where);
  return {
    t: number(raw.t, `${where}, temps`),
    x: number(raw.x, `${where}, x`),
    z: number(raw.z, `${where}, z`),
    yaw: number(raw.yaw, `${where}, orientation`),
    clip: text(raw.clip, `${where}, clip`),
    carry: oneOf(raw.carry, CARRIES, `${where}, objet porté`),
    ease: oneOf(raw.ease, EASES, `${where}, interpolation`),
  };
}

function readFireKey(value: unknown, where: string): FireKey {
  const raw = record(value, where);
  return { t: number(raw.t, `${where}, temps`), strength: readStrength(raw.strength, where) };
}

function readSound(value: unknown, where: string): SoundCue {
  const raw = record(value, where);
  const atLeast = (key: 'offset' | 'fadeIn' | 'fadeOut', name: string): number => {
    const seconds = number(raw[key], `${where}, ${name}`);
    if (seconds < 0) throw new Invalid(`${where}, ${name} : ne peut pas être négatif`);
    return seconds;
  };
  const file = text(raw.file, `${where}, fichier`);
  if (!SOUND_FILE.test(file)) throw new Invalid(`${where} : « ${file} » n’est pas un fichier son`);
  const length = number(raw.length, `${where}, durée`);
  if (length <= 0) throw new Invalid(`${where} : la durée doit être positive`);
  const volume = number(raw.volume, `${where}, volume`);
  if (volume < 0 || volume > LOUDEST) throw new Invalid(`${where} : le volume va de 0 à ${LOUDEST}`);
  if (typeof raw.loop !== 'boolean') throw new Invalid(`${where} : la boucle vaut vrai ou faux`);
  return {
    id: slug(raw.id, `${where}, identifiant`),
    file,
    track: oneOf(raw.track, SOUND_TRACKS, `${where}, piste`),
    t: number(raw.t, `${where}, temps`),
    offset: atLeast('offset', 'décalage'),
    length,
    volume,
    fadeIn: atLeast('fadeIn', 'fondu d’entrée'),
    fadeOut: atLeast('fadeOut', 'fondu de sortie'),
    loop: raw.loop,
  };
}

function readStrength(value: unknown, where: string): number {
  const strength = number(value, `${where}, force`);
  if (strength < 0 || strength > 1) throw new Invalid(`${where} : la force va de 0 à 1`);
  return strength;
}

function readFaceKey(value: unknown, where: string): FaceKey {
  const raw = record(value, where);
  const strength = readStrength(raw.strength, where);
  const fade = number(raw.fade, `${where}, passage`);
  if (fade < 0) throw new Invalid(`${where} : le passage ne peut pas être négatif`);
  const gaze = oneOf(raw.gaze, GAZES, `${where}, regard`);
  return {
    t: number(raw.t, `${where}, temps`),
    expression: oneOf(raw.expression, Object.keys(EXPRESSIONS) as Expression[], `${where}, expression`),
    strength,
    gaze,
    ...(gaze === 'point' ? { point: vec3(raw.point, `${where}, point regardé`) } : {}),
    fade,
  };
}

export function sortByTime<T extends { t: number }>(keys: readonly T[]): T[] {
  return [...keys].sort((a, b) => a.t - b.t);
}

function record(value: unknown, where: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Invalid(`${where} : objet attendu`);
  return value as Record<string, unknown>;
}

function list(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) throw new Invalid(`${where} : liste attendue`);
  return value;
}

function number(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Invalid(`${where} : nombre attendu`);
  return value;
}

function text(value: unknown, where: string): string {
  if (typeof value !== 'string') throw new Invalid(`${where} : texte attendu`);
  return value;
}

function slug(value: unknown, where: string): string {
  const name = text(value, where);
  if (!SLUG.test(name)) throw new Invalid(`${where} : minuscules, chiffres et tirets seulement`);
  return name;
}

function vec3(value: unknown, where: string): Vec3 {
  const items = list(value, where);
  if (items.length !== 3) throw new Invalid(`${where} : trois nombres attendus`);
  return [number(items[0], where), number(items[1], where), number(items[2], where)];
}

function oneOf<T extends string>(value: unknown, options: readonly T[], where: string): T {
  if (typeof value !== 'string' || !options.includes(value as T)) {
    throw new Invalid(`${where} : ${options.join(', ')}`);
  }
  return value as T;
}
