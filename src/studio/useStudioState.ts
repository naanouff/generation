import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  actorKeyAt,
  removeActorKey,
  removeCameraKey,
  upsertActorKey,
  upsertCameraKey,
} from '../cinematic/edit';
import { evaluateSequence, sequenceDuration, shotStart, type SequenceFrame } from '../cinematic/evaluate';
import { createHistory, markSaved, pushHistory, redoHistory, undoHistory, type History } from '../cinematic/history';
import type { ActorId, Sequence } from '../cinematic/sequence';
import type { CameraMode, CinematicProject } from '../cinematic/stage/CinematicProject';
import { saveSequence } from './sequenceClient';

export type Track = 'camera' | ActorId;
/** Une clé sélectionnée appartient à son plan : hors de ce plan, rien n’est sélectionné. */
export type Selection = { shotIndex: number; track: Track; index: number } | null;

/** La vue libre n’a pas de mise au point : une clé posée sans clé voisine prend celle-ci, en mètres. */
const DEFAULT_FOCUS = 10;

export function useStudioState(project: CinematicProject | null) {
  const [history, setHistory] = useState<History<Sequence> | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loopShot, setLoopShot] = useState(false);
  const [mode, setMode] = useState<CameraMode>('shot');
  const [placing, setPlacing] = useState<ActorId | null>(null);
  const [picked, setSelection] = useState<Selection>(null);
  const [status, setStatus] = useState('Chargement de la vallée…');

  const sequence = history?.present ?? null;
  const frame: SequenceFrame | null = useMemo(() => (sequence ? evaluateSequence(sequence, time) : null), [sequence, time]);
  const dirty = history !== null && history.present !== history.saved;
  const selection = picked && picked.shotIndex === frame?.shotIndex ? picked : null;

  const open = useCallback((loaded: Sequence) => {
    setHistory(createHistory(loaded));
    setTime(0);
    setSelection(null);
  }, []);

  const edit = useCallback((change: (current: Sequence) => Sequence) => {
    setHistory((current) => (current ? pushHistory(current, change(current.present)) : current));
  }, []);

  const undo = useCallback(() => setHistory((current) => (current ? undoHistory(current) : current)), []);
  const redo = useCallback(() => setHistory((current) => (current ? redoHistory(current) : current)), []);

  const save = useCallback(async () => {
    if (!history) return;
    const saving = history.present;
    try {
      await saveSequence(saving);
      setHistory((current) => (current && current.present === saving ? markSaved(current) : current));
      setStatus(`Enregistré : cinematics/${saving.id}.sequence.json`);
    } catch (error) {
      setStatus(`Échec de l’enregistrement : ${error instanceof Error ? error.message : String(error)}`);
    }
  }, [history]);

  const seek = useCallback(
    (next: number) => {
      if (!sequence) return;
      setTime(Math.min(sequenceDuration(sequence), Math.max(0, next)));
    },
    [sequence]
  );

  const seekShot = useCallback(
    (step: number) => {
      if (!sequence || !frame) return;
      const index = Math.min(sequence.shots.length - 1, Math.max(0, frame.shotIndex + step));
      setTime(shotStart(sequence, index));
      setSelection(null);
    },
    [sequence, frame]
  );

  /** La vue libre devient une clé du plan courant, au temps de la tête de lecture. */
  const keyCameraHere = useCallback(() => {
    const view = project?.freeCamera();
    if (!view || !frame) return;
    const focus = frame.camera?.focus ?? DEFAULT_FOCUS;
    edit((current) => upsertCameraKey(current, frame.shotIndex, { t: frame.local, ...view, focus, ease: 'smooth' }));
    setStatus('Clé de caméra posée');
  }, [project, frame, edit]);

  const placeActor = useCallback(
    (actor: ActorId, point: { x: number; z: number }) => {
      if (!frame || !project) return;
      const fallback = project.actorClips(actor)[0] ?? '';
      const key = actorKeyAt(frame.shot.actors[actor], frame.local, point, fallback);
      edit((current) => upsertActorKey(current, frame.shotIndex, actor, key));
      setStatus(`Clé de ${actor === 'awa' ? 'Awa' : 'Tor'} posée`);
    },
    [frame, project, edit]
  );

  const removeSelected = useCallback(() => {
    if (!selection) return;
    const { shotIndex, track, index } = selection;
    edit((current) =>
      track === 'camera' ? removeCameraKey(current, shotIndex, index) : removeActorKey(current, shotIndex, track, index)
    );
    setSelection(null);
  }, [selection, edit]);

  return {
    project,
    sequence,
    frame,
    dirty,
    canUndo: (history?.past.length ?? 0) > 0,
    canRedo: (history?.future.length ?? 0) > 0,
    time,
    playing,
    loopShot,
    mode,
    placing,
    selection,
    status,
    open,
    edit,
    undo,
    redo,
    save,
    seek,
    seekShot,
    setTime,
    setPlaying,
    setLoopShot,
    setMode,
    setPlacing,
    setSelection,
    setStatus,
    keyCameraHere,
    placeActor,
    removeSelected,
  };
}

export type StudioState = ReturnType<typeof useStudioState> & { canvas: HTMLCanvasElement };

export const StudioContext = createContext<StudioState | null>(null);

export function useStudio(): StudioState {
  const state = useContext(StudioContext);
  if (!state) throw new Error('Le studio n’est pas monté.');
  return state;
}
