import { evaluateActor } from './evaluate';
import { faceKeyAt } from './faceTrack';
import { trimLook, type Look } from './look';
import { sortByTime, type ActorId, type ActorKey, type Ambiance, type CameraKey, type Entry, type FaceKey, type FireKey, type Sequence, type Shot, type ShotOutfit } from './sequence';

/** Deux clés plus proches que ça sont la même clé. */
const SAME_TIME = 1e-3;

export function upsertCameraKey(sequence: Sequence, shotIndex: number, key: CameraKey): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, camera: upsert(shot.camera, key, shot.duration) }));
}

export function updateCameraKey(
  sequence: Sequence,
  shotIndex: number,
  keyIndex: number,
  patch: Partial<CameraKey>
): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, camera: update(shot.camera, keyIndex, patch, shot.duration) }));
}

export function removeCameraKey(sequence: Sequence, shotIndex: number, keyIndex: number): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, camera: shot.camera.filter((_, index) => index !== keyIndex) }));
}

export function upsertActorKey(sequence: Sequence, shotIndex: number, actor: ActorId, key: ActorKey): Sequence {
  return editActor(sequence, shotIndex, actor, (keys, shot) => upsert(keys, key, shot.duration));
}

export function updateActorKey(
  sequence: Sequence,
  shotIndex: number,
  actor: ActorId,
  keyIndex: number,
  patch: Partial<ActorKey>
): Sequence {
  return editActor(sequence, shotIndex, actor, (keys, shot) => update(keys, keyIndex, patch, shot.duration));
}

export function removeActorKey(sequence: Sequence, shotIndex: number, actor: ActorId, keyIndex: number): Sequence {
  return editActor(sequence, shotIndex, actor, (keys) => keys.filter((_, index) => index !== keyIndex));
}

/** Une clé posée au sol garde l’orientation, le clip et l’objet de l’acteur à cet instant. */
export function actorKeyAt(
  keys: readonly ActorKey[],
  local: number,
  point: { x: number; z: number },
  fallbackClip: string
): ActorKey {
  const pose = evaluateActor(keys, local);
  return {
    t: local,
    x: point.x,
    z: point.z,
    yaw: pose?.yaw ?? 0,
    clip: pose?.clip ?? fallbackClip,
    carry: pose?.carry ?? 'none',
    ease: 'linear',
  };
}

/** Règle le visage à la tête de lecture : la clé qui s’y trouve change, sinon une clé s’y pose. */
export function setFace(sequence: Sequence, shotIndex: number, actor: ActorId, local: number, patch: Partial<Omit<FaceKey, 't'>>): Sequence {
  return editFace(sequence, shotIndex, actor, (keys, shot) => {
    const here = keys.find((key) => Math.abs(key.t - local) <= SAME_TIME);
    const { point, ...key } = { ...(here ?? faceKeyAt(keys, local)), ...patch };
    return upsert(keys, key.gaze === 'point' && point ? { ...key, point } : key, shot.duration);
  });
}

export function updateFaceKey(sequence: Sequence, shotIndex: number, actor: ActorId, keyIndex: number, patch: Partial<FaceKey>): Sequence {
  return editFace(sequence, shotIndex, actor, (keys, shot) => update(keys, keyIndex, patch, shot.duration));
}

export function removeFaceKey(sequence: Sequence, shotIndex: number, actor: ActorId, keyIndex: number): Sequence {
  return editFace(sequence, shotIndex, actor, (keys) => keys.filter((_, index) => index !== keyIndex));
}

/** Règle la force du tison à la tête de lecture : la clé qui s’y trouve change, sinon une clé s’y pose. */
export function setFire(sequence: Sequence, shotIndex: number, local: number, strength: number): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, fire: upsert(shot.fire, { t: local, strength }, shot.duration) }));
}

export function updateFireKey(sequence: Sequence, shotIndex: number, keyIndex: number, patch: Partial<FireKey>): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, fire: update(shot.fire, keyIndex, patch, shot.duration) }));
}

export function removeFireKey(sequence: Sequence, shotIndex: number, keyIndex: number): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, fire: shot.fire.filter((_, index) => index !== keyIndex) }));
}

export function updateShot(sequence: Sequence, shotIndex: number, patch: Partial<Omit<Shot, 'duration'>>): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, ...patch }));
}

/** Sans passage, le plan arrive par une coupe franche. */
export function setShotEntry(sequence: Sequence, shotIndex: number, entry: Entry | null): Sequence {
  return editShot(sequence, shotIndex, ({ entry: _before, ...shot }) => (entry ? { ...shot, entry } : shot));
}

export function setShotTitle(sequence: Sequence, shotIndex: number, title: number | null): Sequence {
  return editShot(sequence, shotIndex, ({ title: _before, ...shot }) => (title === null ? shot : { ...shot, title: clamp(title, shot.duration) }));
}

/** Sans tenue choisie, l’acteur reprend celle de sa fiche ou de la saison. */
export function setShotOutfit(sequence: Sequence, shotIndex: number, actor: ActorId, outfit: ShotOutfit | null): Sequence {
  return editShot(sequence, shotIndex, ({ outfits, ...shot }) => {
    const { [actor]: _before, ...others } = outfits ?? {};
    const worn = outfit ? { ...others, [actor]: outfit } : others;
    return Object.keys(worn).length > 0 ? { ...shot, outfits: worn } : shot;
  });
}

export function setShotAmbiance(sequence: Sequence, shotIndex: number, ambiance: Partial<Ambiance>): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, ambiance: { ...shot.ambiance, ...ambiance } }));
}

export function setShotLook(sequence: Sequence, shotIndex: number, look: Partial<Look>): Sequence {
  return editShot(sequence, shotIndex, (shot) => withLook(shot, look));
}

/** Donne la même image à tous les plans. */
export function shareLook(sequence: Sequence, look: Partial<Look>): Sequence {
  return { ...sequence, shots: sequence.shots.map((shot) => withLook(shot, look)) };
}

/** Règle la mise au point de la clé sous la tête de lecture. Entre deux clés, elle vaut pour tout le plan. */
export function setFocus(sequence: Sequence, shotIndex: number, local: number, focus: number): Sequence {
  return editShot(sequence, shotIndex, (shot) => {
    const here = shot.camera.some((key) => Math.abs(key.t - local) <= SAME_TIME);
    return { ...shot, camera: shot.camera.map((key) => (!here || Math.abs(key.t - local) <= SAME_TIME ? { ...key, focus } : key)) };
  });
}

function withLook({ look: _before, ...shot }: Shot, look: Partial<Look>): Shot {
  const kept = trimLook(look);
  return kept ? { ...shot, look: kept } : shot;
}

/** Un plan raccourci ramène ses clés en dedans : aucune ne reste hors du plan. */
export function setShotDuration(sequence: Sequence, shotIndex: number, duration: number): Sequence {
  const length = Math.max(0.1, duration);
  return editShot(sequence, shotIndex, (shot) => ({
    ...shot,
    duration: length,
    ...(shot.title === undefined ? {} : { title: clamp(shot.title, length) }),
    camera: shot.camera.map((key) => ({ ...key, t: clamp(key.t, length) })),
    actors: shorten(shot.actors, length),
    faces: shorten(shot.faces, length),
    fire: shot.fire.map((key) => ({ ...key, t: clamp(key.t, length) })),
    sounds: shot.sounds.map((cue) => ({ ...cue, t: clamp(cue.t, length) })),
  }));
}

/** Où se trouve une clé une fois son temps changé : la piste se retrie, la sélection doit suivre. */
export function keyIndexAfter(keys: readonly { t: number }[], keyIndex: number, t: number, duration: number): number {
  const times = keys.map((key, index) => ({ t: index === keyIndex ? clamp(t, duration) : key.t, index }));
  return sortByTime(times).findIndex(({ index }) => index === keyIndex);
}

function editShot(sequence: Sequence, shotIndex: number, change: (shot: Shot) => Shot): Sequence {
  return { ...sequence, shots: sequence.shots.map((shot, index) => (index === shotIndex ? change(shot) : shot)) };
}

function editActor(
  sequence: Sequence,
  shotIndex: number,
  actor: ActorId,
  change: (keys: ActorKey[], shot: Shot) => ActorKey[]
): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, actors: { ...shot.actors, [actor]: change(shot.actors[actor], shot) } }));
}

function editFace(sequence: Sequence, shotIndex: number, actor: ActorId, change: (keys: FaceKey[], shot: Shot) => FaceKey[]): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, faces: { ...shot.faces, [actor]: change(shot.faces[actor], shot) } }));
}

function shorten<T extends { t: number }>(tracks: Record<ActorId, T[]>, length: number): Record<ActorId, T[]> {
  return Object.fromEntries(
    Object.entries(tracks).map(([id, keys]) => [id, keys.map((key) => ({ ...key, t: clamp(key.t, length) }))])
  ) as Record<ActorId, T[]>;
}

function upsert<T extends { t: number }>(keys: readonly T[], key: T, duration: number): T[] {
  const placed = { ...key, t: clamp(key.t, duration) };
  return sortByTime([...keys.filter((other) => Math.abs(other.t - placed.t) > SAME_TIME), placed]);
}

function update<T extends { t: number }>(keys: readonly T[], keyIndex: number, patch: Partial<T>, duration: number): T[] {
  return sortByTime(
    keys.map((key, index) => (index === keyIndex ? { ...key, ...patch, t: clamp(patch.t ?? key.t, duration) } : key))
  );
}

function clamp(t: number, duration: number): number {
  return Math.min(duration, Math.max(0, t));
}
