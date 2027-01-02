import { NumericStepper, ThemedSelect } from '@naanouff/w3dts-editor-ui';
import { Copy, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { modelLabel } from '../../cinematic/modelCatalog';
import { keyIndexAfter, setShotDuration, setShotEntry, setShotTitle, updateActorKey, updateCameraKey, updateFaceKey, updateFireKey, updateShot } from '../../cinematic/edit';
import { CARRIES, EASES, LONGEST_ENTRY, LOUDEST, SOUND_TRACKS, type ActorId, type ActorKey, type CameraKey, type Entry, type SetProp, type Shot, type SoundTrack, type Vec3 } from '../../cinematic/sequence';
import { CINEMATIC_SETS } from '../../cinematic/sets';
import { moveSound, soundLabel, updateSound, type SoundPatch, type SoundSpan } from '../../cinematic/sounds';
import { TRACK_LABELS } from '../soundTracks';
import { useSoundFile } from '../useSoundFile';
import { faceOf, keysOf, useStudio, type StudioState } from '../useStudioState';
import { LiveInput } from './fields';

const SET_OPTIONS = Object.values(CINEMATIC_SETS).map((set) => ({ value: set.name, label: set.label }));
/** La durée d’un passage qu’on vient de choisir, en secondes. */
const USUAL_ENTRY = 1;
const ENTRY_OPTIONS: { value: Entry['kind'] | 'cut'; label: string }[] = [
  { value: 'cut', label: 'Coupe franche' },
  { value: 'dissolve', label: 'Fondu enchaîné' },
  { value: 'black', label: 'Par le noir' },
  { value: 'white', label: 'Par le blanc' },
];
const DEGREES = 180 / Math.PI;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="studio-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function NumberField({ label, value, step = 0.1, min, max, onCommit }: { label: string; value: number; step?: number; min?: number; max?: number; onCommit: (value: number) => void }) {
  return (
    <Field label={label}>
      <NumericStepper value={value} step={step} min={min} max={max} compact onCommit={(next) => next !== undefined && onCommit(next)} />
    </Field>
  );
}

function VectorField({ label, value, onCommit }: { label: string; value: Vec3; onCommit: (value: Vec3) => void }) {
  return (
    <Field label={label}>
      <span className="studio-vector">
        {value.map((component, axis) => (
          <NumericStepper
            key={axis}
            value={Number(component.toFixed(2))}
            step={0.1}
            dense
            hideButtons
            aria-label={`${label} ${'xyz'[axis]}`}
            onCommit={(next) => next !== undefined && onCommit(value.map((old, index) => (index === axis ? next : old)) as unknown as Vec3)}
          />
        ))}
      </span>
    </Field>
  );
}

function ShotSection({ studio, shot, shotIndex }: { studio: StudioState; shot: Shot; shotIndex: number }) {
  const patch = (change: Partial<Omit<Shot, 'duration'>>): void => studio.edit((current) => updateShot(current, shotIndex, change));
  const enter = (next: Entry | null): void => studio.edit((current) => setShotEntry(current, shotIndex, next));
  const name = (at: number | null): void => studio.edit((current) => setShotTitle(current, shotIndex, at));
  const { entry, title } = shot;
  return (
    <section>
      <h3>Plan {shot.id}</h3>
      <NumberField label="Durée (s)" value={shot.duration} min={0.1} onCommit={(duration) => studio.edit((current) => setShotDuration(current, shotIndex, duration))} />
      <Field label="Arrivée">
        <ThemedSelect
          value={entry?.kind ?? 'cut'}
          options={ENTRY_OPTIONS}
          onChange={(kind) => enter(kind === 'cut' ? null : { kind: kind as Entry['kind'], duration: entry?.duration ?? USUAL_ENTRY })}
        />
      </Field>
      {entry && <NumberField label="Passage (s)" value={entry.duration} min={0.1} max={LONGEST_ENTRY} onCommit={(duration) => enter({ ...entry, duration })} />}
      <label className="studio-field">
        <span>Titre du jeu</span>
        <input type="checkbox" checked={title !== undefined} onChange={(event) => name(event.target.checked ? shot.duration / 2 : null)} />
      </label>
      {title !== undefined && <NumberField label="Titre à (s)" value={title} min={0} max={shot.duration} onCommit={name} />}
      <Field label="Décor">
        <ThemedSelect value={shot.set} options={SET_OPTIONS} onChange={(set) => patch({ set })} />
      </Field>
      <Field label="Note">
        <textarea
          key={`${shot.id}-${shot.note}`}
          defaultValue={shot.note}
          rows={3}
          onBlur={(event) => event.target.value !== shot.note && patch({ note: event.target.value })}
        />
      </Field>
    </section>
  );
}

function CameraKeySection({ studio, keyValue, onPatch }: { studio: StudioState; keyValue: CameraKey; onPatch: (patch: Partial<CameraKey>) => void }) {
  const replaceByFreeView = (): void => {
    const view = studio.project?.freeCamera();
    if (view) onPatch(view);
  };
  return (
    <>
      <VectorField label="Œil" value={keyValue.eye} onCommit={(eye) => onPatch({ eye })} />
      <VectorField label="Cible" value={keyValue.target} onCommit={(target) => onPatch({ target })} />
      <NumberField label="Focale (°)" value={keyValue.fov} step={1} min={5} max={120} onCommit={(fov) => onPatch({ fov })} />
      <NumberField label="Mise au point (m)" value={keyValue.focus} step={0.5} min={0.1} onCommit={(focus) => onPatch({ focus })} />
      <button type="button" disabled={studio.mode !== 'free'} onClick={replaceByFreeView} title="Passer en vue libre pour cadrer, puis remplacer">
        Remplacer par la vue libre
      </button>
    </>
  );
}

function ActorKeySection({ studio, actor, keyValue, onPatch }: { studio: StudioState; actor: 'awa' | 'tor'; keyValue: ActorKey; onPatch: (patch: Partial<ActorKey>) => void }) {
  const clips = studio.project?.actorClips(actor) ?? [];
  const clipOptions = clips.includes(keyValue.clip) ? clips : [keyValue.clip, ...clips];
  return (
    <>
      <NumberField label="X" value={Number(keyValue.x.toFixed(2))} onCommit={(x) => onPatch({ x })} />
      <NumberField label="Z" value={Number(keyValue.z.toFixed(2))} onCommit={(z) => onPatch({ z })} />
      <NumberField label="Cap (°)" value={Math.round(keyValue.yaw * DEGREES)} step={5} onCommit={(yaw) => onPatch({ yaw: yaw / DEGREES })} />
      <Field label="Clip">
        <ThemedSelect value={keyValue.clip} options={clipOptions} onChange={(clip) => onPatch({ clip })} />
      </Field>
      <Field label="Porte">
        <ThemedSelect value={keyValue.carry} options={CARRIES} onChange={(carry) => onPatch({ carry: carry as ActorKey['carry'] })} />
      </Field>
    </>
  );
}

function PropSection({ studio, shot, prop }: { studio: StudioState; shot: Shot; prop: SetProp }) {
  const { patchProp } = studio;
  return (
    <section>
      <h3>{modelLabel(prop.model)}</h3>
      <NumberField label="X" value={Number(prop.x.toFixed(2))} onCommit={(x) => patchProp({ x })} />
      <NumberField label="Z" value={Number(prop.z.toFixed(2))} onCommit={(z) => patchProp({ z })} />
      <NumberField label="Au-dessus du sol (m)" value={prop.lift} step={0.05} onCommit={(lift) => patchProp({ lift })} />
      <NumberField label="Rotation (°)" value={Math.round(prop.yaw * DEGREES)} step={5} onCommit={(yaw) => patchProp({ yaw: yaw / DEGREES })} />
      <NumberField label="Taille (m)" value={prop.height} min={0.02} onCommit={(height) => patchProp({ height })} />
      <Field label="Visible dans">
        <ThemedSelect
          value={prop.shot ?? ''}
          options={[
            { value: '', label: 'Tous les plans du décor' },
            { value: shot.id, label: `Seulement ${shot.id}` },
            ...(prop.shot && prop.shot !== shot.id ? [{ value: prop.shot, label: `Seulement ${prop.shot}` }] : []),
          ]}
          onChange={(only) => patchProp({ shot: only || undefined })}
        />
      </Field>
      <p className="studio-hint">Glisser pour déplacer, Maj + glisser ou R pour tourner.</p>
      <button type="button" onClick={studio.duplicateSelected} title="Dupliquer (Ctrl+D)">
        <Copy size={14} /> Dupliquer
      </button>
      <button type="button" className="studio-danger" onClick={studio.removeSelected} title="Supprimer le modèle (Suppr)">
        <Trash2 size={14} /> Supprimer le modèle
      </button>
    </section>
  );
}

function SoundSection({ studio, span }: { studio: StudioState; span: SoundSpan }) {
  const { cue } = span;
  const file = useSoundFile(cue.file);
  const fileDuration = file && file !== 'missing' ? file.duration : Infinity;
  const patch = (change: SoundPatch): void => studio.edit((current) => updateSound(current, cue.id, change, fileDuration));
  const seconds = (value: number): number => Number(value.toFixed(2));
  return (
    <section>
      <h3>{soundLabel(cue.file)}</h3>
      {file === 'missing' && <p className="studio-hint">Fichier absent ou illisible : public/sounds/{cue.file}</p>}
      <Field label="Piste">
        <ThemedSelect value={cue.track} options={SOUND_TRACKS.map((track) => ({ value: track, label: TRACK_LABELS[track] }))} onChange={(track) => patch({ track: track as SoundTrack })} />
      </Field>
      <div className="studio-dial studio-volume">
        <span>Volume</span>
        <LiveInput
          type="range"
          value={String(cue.volume)}
          min={0}
          max={LOUDEST}
          step={0.05}
          label="Volume"
          onPreview={(value) => studio.previewEdit((current) => updateSound(current, cue.id, { volume: Number(value) }, fileDuration))}
          onCommit={(value) => studio.commitEdit((current) => updateSound(current, cue.id, { volume: Number(value) }, fileDuration))}
        />
        <output>{Math.round(cue.volume * 100)} %</output>
      </div>
      <NumberField label="Début (s)" value={seconds(span.start)} min={0} onCommit={(start) => studio.edit((current) => moveSound(current, cue.id, start))} />
      <NumberField label="Durée (s)" value={seconds(cue.length)} min={0.05} onCommit={(length) => patch({ length })} />
      <NumberField label="Sauté au début (s)" value={seconds(cue.offset)} min={0} onCommit={(offset) => patch({ offset })} />
      <NumberField label="Fondu d’entrée (s)" value={seconds(cue.fadeIn)} min={0} onCommit={(fadeIn) => patch({ fadeIn })} />
      <NumberField label="Fondu de sortie (s)" value={seconds(cue.fadeOut)} min={0} onCommit={(fadeOut) => patch({ fadeOut })} />
      <label className="studio-field">
        <span>En boucle</span>
        <input type="checkbox" checked={cue.loop} onChange={(event) => patch({ loop: event.target.checked })} />
      </label>
      <p className="studio-hint">Glisser le son sur la timeline pour le déplacer, tirer un bord pour le raccourcir. En boucle, tirer le bord droit le prolonge.</p>
      <button type="button" onClick={studio.duplicateSelected} title="Dupliquer (Ctrl+D)">
        <Copy size={14} /> Dupliquer
      </button>
      <button type="button" className="studio-danger" onClick={studio.removeSelected} title="Enlever le son (Suppr)">
        <Trash2 size={14} /> Enlever le son
      </button>
    </section>
  );
}

/** Le visage se règle dans l’onglet « Jeu » : ici, seulement sa place dans le temps. */
function FaceKeySection({ studio, shot, shotIndex, actor, index }: { studio: StudioState; shot: Shot; shotIndex: number; actor: ActorId; index: number }) {
  const key = shot.faces[actor][index];
  if (!key) return <p className="studio-hint">Cette clé n’existe plus.</p>;
  const moveKey = (t: number): void => {
    studio.edit((current) => updateFaceKey(current, shotIndex, actor, index, { t }));
    studio.setSelection({ shotIndex, track: `${actor}-face`, index: keyIndexAfter(shot.faces[actor], index, t, shot.duration) });
  };
  return (
    <section>
      <h3>Visage {actor === 'awa' ? 'd’Awa' : 'de Tor'}</h3>
      <NumberField label="Temps (s)" value={Number(key.t.toFixed(2))} min={0} max={shot.duration} onCommit={moveKey} />
      <p className="studio-hint">L’expression et le regard se règlent dans l’onglet « Jeu ».</p>
      <button type="button" className="studio-danger" onClick={studio.removeSelected} title="Supprimer la clé (Suppr)">
        <Trash2 size={14} /> Supprimer la clé
      </button>
    </section>
  );
}

function FireKeySection({ studio, shot, shotIndex, index }: { studio: StudioState; shot: Shot; shotIndex: number; index: number }) {
  const key = shot.fire[index];
  if (!key) return <p className="studio-hint">Cette clé n’existe plus.</p>;
  const moveKey = (t: number): void => {
    studio.edit((current) => updateFireKey(current, shotIndex, index, { t }));
    studio.setSelection({ shotIndex, track: 'fire', index: keyIndexAfter(shot.fire, index, t, shot.duration) });
  };
  return (
    <section>
      <h3>Clé du tison</h3>
      <NumberField label="Temps (s)" value={Number(key.t.toFixed(2))} min={0} max={shot.duration} onCommit={moveKey} />
      <NumberField label="Force" value={key.strength} step={0.05} min={0} max={1} onCommit={(strength) => studio.edit((current) => updateFireKey(current, shotIndex, index, { strength }))} />
      <button type="button" className="studio-danger" onClick={studio.removeSelected} title="Supprimer la clé (Suppr)">
        <Trash2 size={14} /> Supprimer la clé
      </button>
    </section>
  );
}

function KeySection({ studio, shot, shotIndex }: { studio: StudioState; shot: Shot; shotIndex: number }) {
  const { selection, prop, sound } = studio;
  if (sound) return <SoundSection studio={studio} span={sound} />;
  if (prop) return <PropSection studio={studio} shot={shot} prop={prop} />;
  if (!selection) return <p className="studio-hint">Cliquer un losange de la timeline pour éditer une clé, un son pour le régler, ou un modèle dans la vue pour le déplacer.</p>;
  const { index } = selection;
  const face = faceOf(selection.track);
  if (face) return <FaceKeySection studio={studio} shot={shot} shotIndex={shotIndex} actor={face} index={index} />;
  if (selection.track === 'fire') return <FireKeySection studio={studio} shot={shot} shotIndex={shotIndex} index={index} />;
  const track = selection.track as 'camera' | ActorId;
  const keyValue = track === 'camera' ? shot.camera[index] : shot.actors[track][index];
  if (!keyValue) return <p className="studio-hint">Cette clé n’existe plus.</p>;

  const cameraPatch = (patch: Partial<CameraKey>): void => studio.edit((current) => updateCameraKey(current, shotIndex, index, patch));
  const actorPatch = (patch: Partial<ActorKey>): void => {
    if (track !== 'camera') studio.edit((current) => updateActorKey(current, shotIndex, track, index, patch));
  };
  const patch = track === 'camera' ? cameraPatch : actorPatch;
  const moveKey = (t: number): void => {
    patch({ t });
    studio.setSelection({ shotIndex, track, index: keyIndexAfter(keysOf(shot, track), index, t, shot.duration) });
  };
  return (
    <section>
      <h3>Clé {track === 'camera' ? 'caméra' : track === 'awa' ? 'Awa' : 'Tor'}</h3>
      <NumberField label="Temps (s)" value={Number(keyValue.t.toFixed(2))} min={0} max={shot.duration} onCommit={moveKey} />
      <Field label="Transition">
        <ThemedSelect value={keyValue.ease} options={EASES} onChange={(ease) => patch({ ease: ease as CameraKey['ease'] })} />
      </Field>
      {track === 'camera' ? (
        <CameraKeySection studio={studio} keyValue={keyValue as CameraKey} onPatch={cameraPatch} />
      ) : (
        <ActorKeySection studio={studio} actor={track} keyValue={keyValue as ActorKey} onPatch={actorPatch} />
      )}
      <button type="button" className="studio-danger" onClick={studio.removeSelected} title="Supprimer la clé (Suppr)">
        <Trash2 size={14} /> Supprimer la clé
      </button>
    </section>
  );
}

export function InspectorPanel() {
  const studio = useStudio();
  const { frame } = studio;
  if (!frame) return <div className="studio-panel">Chargement de la séquence…</div>;
  return (
    <div className="studio-panel studio-inspector">
      <KeySection studio={studio} shot={frame.shot} shotIndex={frame.shotIndex} />
      <ShotSection studio={studio} shot={frame.shot} shotIndex={frame.shotIndex} />
    </div>
  );
}
