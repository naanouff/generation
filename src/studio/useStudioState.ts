import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { addProp, removeProp, updateProp, type PropPatch } from '../cinematic/compose';
import {
  actorKeyAt,
  removeActorKey,
  removeCameraKey,
  removeFaceKey,
  removeFireKey,
  setFace,
  setFire,
  setFocus,
  setShotLook,
  shareLook,
  setShotAmbiance,
  upsertActorKey,
  upsertCameraKey,
} from '../cinematic/edit';
import { evaluateSequence, sequenceDuration, shotStart, type SequenceFrame } from '../cinematic/evaluate';
import { focusOnPoint, FRAME_ASPECT, type Place, type ShotSize } from '../cinematic/framing';
import { createHistory, markSaved, pushHistory, redoHistory, undoHistory, type History } from '../cinematic/history';
import type { Look } from '../cinematic/look';
import { MODEL_CATALOG, modelLabel, type CatalogModel } from '../cinematic/modelCatalog';
import { ACTOR_IDS, type ActorId, type Ambiance, type FaceKey, type Sequence, type SetProp, type Shot, type SoundTrack, type Vec3 } from '../cinematic/sequence';
import { setProps } from '../cinematic/sets';
import { useFilm } from './film/useFilm';
import { addSound, duplicateSound, removeSound, soundLabel, soundSpans, type SoundSpan } from '../cinematic/sounds';
import type { CameraMode, CinematicProject } from '../cinematic/stage/CinematicProject';
import type { Guide } from './guides';
import { PlayClock } from '../cinematic/player/playClock';
import { importModel as sendModel, importSound as sendSound, loadCatalog, loadSoundFiles, saveSequence } from './sequenceClient';
import { readSound } from '../soundPack';
import { SoundPlayer } from '../cinematic/player/soundPlayer';

export type FaceTrack = `${ActorId}-face`;
export type Track = 'camera' | 'fire' | ActorId | FaceTrack;

/** L’acteur dont cette piste porte le visage, s’il y en a un. */
export function faceOf(track: Track): ActorId | null {
  return ACTOR_IDS.find((id) => track === `${id}-face`) ?? null;
}

export function keysOf(shot: Shot, track: Track): readonly { t: number }[] {
  const face = faceOf(track);
  if (face) return shot.faces[face];
  if (track === 'fire') return shot.fire;
  return track === 'camera' ? shot.camera : shot.actors[track as ActorId];
}

/** Une clé sélectionnée appartient à son plan : hors de ce plan, rien n’est sélectionné. */
export type Selection = { shotIndex: number; track: Track; index: number } | null;

/** Ce que fera le prochain clic dans la vue : poser un acteur, un modèle, choisir ce qui est net ou ce que regarde un acteur. */
export type Placing = { actor: ActorId } | { model: CatalogModel } | { focus: true } | { gaze: ActorId } | null;

/** La vue libre n’a pas de mise au point : une clé posée sans clé voisine prend celle-ci, en mètres. */
const DEFAULT_FOCUS = 10;

export function useStudioState(project: CinematicProject | null) {
  const [history, setHistory] = useState<History<Sequence> | null>(null);
  const [clock] = useState(() => new PlayClock());
  /** L’heure que montrent les panneaux. Pendant la lecture, elle retarde sur l’horloge. */
  const [time, setShownTime] = useState(0);
  const [playing, setRunning] = useState(false);
  const setTime = useCallback(
    (next: number) => {
      clock.move(next);
      setShownTime(next);
    },
    [clock]
  );
  const catchUp = useCallback(() => setShownTime(clock.now()), [clock]);
  const [sounds] = useState(() => new SoundPlayer(readSound));
  const setPlaying = useCallback(
    (next: boolean) => {
      if (next) {
        sounds.stopListening();
        sounds.wake();
      }
      setRunning(next);
      catchUp();
    },
    [catchUp, sounds]
  );
  const [loopShot, setLoopShot] = useState(false);
  const [mode, setMode] = useState<CameraMode>('shot');
  const [placing, setPlacing] = useState<Placing>(null);
  const [picked, setPicked] = useState<Selection>(null);
  const [pickedProp, setPickedProp] = useState<string | null>(null);
  const [pickedSound, setPickedSound] = useState<string | null>(null);
  const [soundFiles, setSoundFiles] = useState<readonly string[]>([]);
  /** Le volume d’écoute et les pistes coupées : des aides, jamais enregistrées. */
  const [loudness, setLoudness] = useState(1);
  const [muted, setMuted] = useState<ReadonlySet<SoundTrack>>(new Set());
  /** Un geste en cours sur un modèle, un son ou un réglage d’image : montré tout de suite, une seule étape d’annulation au relâcher. */
  const [draft, setDraft] = useState<Sequence | null>(null);
  const [catalog, setCatalog] = useState<readonly CatalogModel[]>(MODEL_CATALOG);
  /** Un modèle tiré garde sa hauteur au-dessus du sol, au lieu de son altitude. */
  const [followGround, setFollowGround] = useState(true);
  /** Masqués pour y voir clair, en `décor/identifiant` : la séquence n’en sait rien. */
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [hovered, hoverProp] = useState<string | null>(null);
  /** Les lignes de composition, et l’image sans réglages : des aides, jamais enregistrées. */
  const [guide, setGuide] = useState<Guide>('none');
  const [raw, setRaw] = useState(false);
  /** Les tenues usées au visage peint, à la place des gros plans : pour comparer, jamais enregistré. */
  const [paintedCostumes, setPaintedCostumes] = useState(false);
  const [status, setStatus] = useState('Chargement de la vallée…');

  const sequence = history?.present ?? null;
  const shown = draft ?? sequence;
  const frame: SequenceFrame | null = useMemo(() => (shown ? evaluateSequence(shown, time) : null), [shown, time]);
  const dirty = history !== null && history.present !== history.saved;
  const selection = picked && picked.shotIndex === frame?.shotIndex ? picked : null;
  const setName = frame?.shot.set ?? '';
  const props: readonly SetProp[] = shown ? setProps(shown.sets, setName) : [];
  const prop = props.find(({ id }) => id === pickedProp) ?? null;

  const spans: readonly SoundSpan[] = useMemo(() => (shown ? soundSpans(shown) : []), [shown]);
  const sound = spans.find(({ cue }) => cue.id === pickedSound) ?? null;

  /** Une clé, un modèle ou un son, jamais deux à la fois : Suppr n’a qu’une cible. */
  const setSelection = useCallback((next: Selection) => {
    setPicked(next);
    setPickedProp(null);
    setPickedSound(null);
  }, []);
  const selectProp = useCallback((id: string | null) => {
    setPicked(null);
    setPickedProp(id);
    setPickedSound(null);
  }, []);
  const selectSound = useCallback((id: string | null) => {
    setPicked(null);
    setPickedProp(null);
    setPickedSound(id);
  }, []);

  useEffect(() => sounds.mix(loudness, muted), [sounds, loudness, muted]);
  const placedFiles = [...new Set(spans.map(({ cue }) => cue.file))].sort().join(' ');
  useEffect(() => {
    for (const file of placedFiles.split(' ').filter(Boolean)) {
      sounds.load(file).catch(() => setStatus(`Son illisible ou absent : public/sounds/${file}`));
    }
  }, [sounds, placedFiles]);

  const hideProps = useCallback(
    (ids: readonly string[], hide: boolean) =>
      setHidden((current) => {
        const next = new Set(current);
        for (const id of ids) next[hide ? 'add' : 'delete'](`${setName}/${id}`);
        return next;
      }),
    [setName]
  );
  const showAllProps = useCallback(() => setHidden(new Set()), []);
  const frameProp = useCallback(
    (id: string) => {
      setPlaying(false);
      setMode('free');
      project?.frameProp(setName, id);
    },
    [project, setName]
  );

  const open = useCallback((loaded: Sequence) => {
    setHistory(createHistory(loaded));
    setTime(0);
    setSelection(null);
  }, [setSelection]);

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
    [sequence, frame, setSelection]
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

  const placeModel = useCallback(
    ({ model, height }: CatalogModel, point: { x: number; z: number }) => {
      if (!sequence) return;
      const added = addProp(sequence, setName, { model, height, ...point, yaw: 0, lift: 0 });
      edit(() => added.sequence);
      selectProp(added.id);
      setStatus(`Ajouté : ${modelLabel(model)}`);
    },
    [sequence, setName, edit, selectProp]
  );

  const importModel = useCallback(async (file: File) => {
    try {
      const model = await sendModel(file);
      setCatalog(await loadCatalog());
      setStatus(`Importé : public/models/${model}.glb`);
    } catch (error) {
      setStatus(`« ${file.name} » refusé : ${error instanceof Error ? error.message : String(error)}`);
    }
  }, []);

  const importSound = useCallback(async (file: File) => {
    try {
      const name = await sendSound(file);
      setSoundFiles(await loadSoundFiles());
      setStatus(`Importé : public/sounds/${name}`);
    } catch (error) {
      setStatus(`« ${file.name} » refusé : ${error instanceof Error ? error.message : String(error)}`);
    }
  }, []);

  const current = useRef(sequence);
  current.current = sequence;
  const placeSound = useCallback(
    async (file: string, at: number, track?: SoundTrack) => {
      try {
        const { duration } = await sounds.load(file);
        if (!current.current) return;
        const added = addSound(current.current, { file, duration, at, track });
        edit(() => added.sequence);
        selectSound(added.id);
        setStatus(`Son posé : ${soundLabel(file)}`);
      } catch {
        setStatus(`Son illisible ou absent : public/sounds/${file}`);
      }
    },
    [sounds, edit, selectSound]
  );

  const patchProp = useCallback(
    (patch: PropPatch) => {
      if (prop) edit((current) => updateProp(current, setName, prop.id, patch));
    },
    [prop, setName, edit]
  );

  /** Montre un geste sans l’écrire ; `commitProp` l’écrit. */
  const previewProp = useCallback(
    (inSet: string, id: string, patch: PropPatch) => {
      if (sequence) setDraft(updateProp(sequence, inSet, id, patch));
    },
    [sequence]
  );
  const dropDraft = useCallback(() => setDraft(null), []);
  /** Un geste sur un son : montré, et entendu si la lecture tourne, puis écrit au relâcher. */
  const previewEdit = useCallback(
    (change: (current: Sequence) => Sequence) => {
      if (sequence) setDraft(change(sequence));
    },
    [sequence]
  );
  const commitEdit = useCallback(
    (change: (current: Sequence) => Sequence) => {
      edit(change);
      setDraft(null);
    },
    [edit]
  );
  const commitProp = useCallback(
    (inSet: string, id: string, patch: PropPatch) => {
      edit((current) => updateProp(current, inSet, id, patch));
      setDraft(null);
    },
    [edit]
  );

  const shotIndex = frame?.shotIndex ?? 0;
  const previewLook = useCallback(
    (look: Partial<Look>) => {
      if (sequence) setDraft(setShotLook(sequence, shotIndex, look));
    },
    [sequence, shotIndex]
  );
  const commitLook = useCallback(
    (look: Partial<Look>) => {
      edit((current) => setShotLook(current, shotIndex, look));
      setDraft(null);
    },
    [shotIndex, edit]
  );
  const previewAmbiance = useCallback(
    (ambiance: Partial<Ambiance>) => {
      if (sequence) setDraft(setShotAmbiance(sequence, shotIndex, ambiance));
    },
    [sequence, shotIndex]
  );
  const commitAmbiance = useCallback(
    (ambiance: Partial<Ambiance>) => {
      edit((current) => setShotAmbiance(current, shotIndex, ambiance));
      setDraft(null);
    },
    [shotIndex, edit]
  );
  /** Le visage se règle à la tête de lecture : la clé qui s’y trouve change, sinon une clé s’y pose. */
  const local = frame?.local ?? 0;
  const previewFace = useCallback(
    (actor: ActorId, patch: Partial<FaceKey>) => {
      setPlaying(false);
      if (sequence) setDraft(setFace(sequence, shotIndex, actor, local, patch));
    },
    [sequence, shotIndex, local]
  );
  const commitFace = useCallback(
    (actor: ActorId, patch: Partial<FaceKey>) => {
      setPlaying(false);
      edit((current) => setFace(current, shotIndex, actor, local, patch));
      setDraft(null);
    },
    [shotIndex, local, edit]
  );
  /** La force du tison, de même. */
  const previewFire = useCallback(
    (strength: number) => {
      setPlaying(false);
      if (sequence) setDraft(setFire(sequence, shotIndex, local, strength));
    },
    [sequence, shotIndex, local]
  );
  const commitFire = useCallback(
    (strength: number) => {
      setPlaying(false);
      edit((current) => setFire(current, shotIndex, local, strength));
      setDraft(null);
    },
    [shotIndex, local, edit]
  );
  const shareShotLook = useCallback(() => {
    if (!frame) return;
    edit((current) => shareLook(current, frame.shot.look ?? {}));
    setStatus(`Image de ${frame.shot.id} donnée à tous les plans`);
  }, [frame, edit]);

  /** Met au point sur un point du décor. Le plan ne suit alors plus d’acteur. */
  const focusAt = useCallback(
    (point: Vec3) => {
      if (!frame?.camera) return;
      const focus = Math.round(focusOnPoint(frame.camera, point) * 100) / 100;
      edit((current) => setShotLook(setFocus(current, frame.shotIndex, frame.local, focus), frame.shotIndex, { ...frame.shot.look, focusOn: 'keys' }));
      setPlacing(null);
      setStatus(`Net à ${focus.toFixed(1)} m${frame.shot.look?.blur ? '' : ' : monter l’ouverture pour voir le flou'}`);
    },
    [frame, edit]
  );

  /** Cadre un acteur, par une clé de caméra à la tête de lecture. */
  const frameActor = useCallback(
    (actor: ActorId, size: ShotSize, place: Place) => {
      const view = project?.freeCamera();
      if (!project || !frame || !view) return;
      const from = frame.camera ?? { ...view, focus: DEFAULT_FOCUS };
      const framed = project.frameActor(frame, from, actor, { size, place, aspect: FRAME_ASPECT });
      if (!framed) return;
      const ease = frame.shot.camera.filter((key) => key.t <= frame.local).at(-1)?.ease ?? 'smooth';
      edit((current) => upsertCameraKey(current, frame.shotIndex, { t: frame.local, ...framed, ease }));
      setPlaying(false);
      setMode('shot');
      setStatus('Clé de caméra posée');
    },
    [project, frame, edit]
  );

  const duplicateSelected = useCallback(() => {
    if (sequence && sound) {
      const added = duplicateSound(sequence, sound.cue.id);
      edit(() => added.sequence);
      selectSound(added.id);
      setStatus(`Copié : ${soundLabel(sound.cue.file)}`);
      return;
    }
    if (!sequence || !prop) return;
    const { id: _source, ...copy } = prop;
    const added = addProp(sequence, setName, { ...copy, x: copy.x + 1 });
    edit(() => added.sequence);
    selectProp(added.id);
    setStatus(`Copié : ${modelLabel(prop.model)}`);
  }, [sequence, prop, sound, setName, edit, selectProp, selectSound]);

  const removeSelected = useCallback(() => {
    if (sound) {
      edit((current) => removeSound(current, sound.cue.id));
      selectSound(null);
      setStatus(`Son enlevé : ${soundLabel(sound.cue.file)}`);
      return;
    }
    if (prop) {
      edit((current) => removeProp(current, setName, prop.id));
      selectProp(null);
      setStatus(`Supprimé : ${modelLabel(prop.model)}`);
      return;
    }
    if (!selection) return;
    const { shotIndex, track, index } = selection;
    const face = faceOf(track);
    edit((current) => {
      if (face) return removeFaceKey(current, shotIndex, face, index);
      if (track === 'fire') return removeFireKey(current, shotIndex, index);
      return track === 'camera' ? removeCameraKey(current, shotIndex, index) : removeActorKey(current, shotIndex, track as ActorId, index);
    });
    setSelection(null);
  }, [selection, prop, sound, setName, edit, setSelection, selectProp, selectSound]);

  const filming = useFilm({ project, sequence, sounds, setPlaying, setStatus, now: clock.now });

  return {
    ...filming,
    project,
    sequence,
    frame,
    dirty,
    canUndo: (history?.past.length ?? 0) > 0,
    canRedo: (history?.future.length ?? 0) > 0,
    time,
    clock,
    catchUp,
    playing,
    loopShot,
    mode,
    placing,
    selection,
    props,
    catalog,
    setCatalog,
    prop,
    shown,
    shownSets: shown?.sets ?? null,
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
    placeModel,
    importModel,
    selectProp,
    hidden,
    hideProps,
    showAllProps,
    hovered,
    hoverProp,
    frameProp,
    patchProp,
    previewProp,
    dropDraft,
    commitProp,
    followGround,
    setFollowGround,
    guide,
    setGuide,
    raw,
    setRaw,
    paintedCostumes,
    setPaintedCostumes,
    previewFace,
    commitFace,
    previewFire,
    commitFire,
    previewLook,
    commitLook,
    shareShotLook,
    previewAmbiance,
    commitAmbiance,
    focusAt,
    frameActor,
    duplicateSelected,
    sounds,
    spans,
    sound,
    selectSound,
    soundFiles,
    setSoundFiles,
    importSound,
    placeSound,
    previewEdit,
    commitEdit,
    loudness,
    setLoudness,
    muted,
    setMuted,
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
