import { evaluateActor } from './evaluate';
import { sortByTime, type ActorId, type ActorKey, type CameraKey, type Sequence, type Shot } from './sequence';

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

export function updateShot(sequence: Sequence, shotIndex: number, patch: Partial<Omit<Shot, 'duration'>>): Sequence {
  return editShot(sequence, shotIndex, (shot) => ({ ...shot, ...patch }));
}

/** Un plan raccourci ramène ses clés en dedans : aucune ne reste hors du plan. */
export function setShotDuration(sequence: Sequence, shotIndex: number, duration: number): Sequence {
  const length = Math.max(0.1, duration);
  return editShot(sequence, shotIndex, (shot) => ({
    ...shot,
    duration: length,
    camera: shot.camera.map((key) => ({ ...key, t: clamp(key.t, length) })),
    actors: Object.fromEntries(
      Object.entries(shot.actors).map(([id, keys]) => [id, keys.map((key) => ({ ...key, t: clamp(key.t, length) }))])
    ) as Shot['actors'],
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
