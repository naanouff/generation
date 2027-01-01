import { Volume2, VolumeX } from 'lucide-react';
import { useMemo, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { sequenceDuration, shotStart } from '../../cinematic/evaluate';
import { SOUND_TRACKS, type Sequence, type SoundCue } from '../../cinematic/sequence';
import { fadeAt, moveSound, snapTime, soundLabel, soundPosition, soundRows, trimSound, type SoundEdge, type SoundSpan } from '../../cinematic/sounds';
import { SOUND_DRAG_TYPE } from '../modelDrag';
import { PEAKS_PER_SECOND, type SoundFile } from '../../cinematic/player/soundPlayer';
import { TRACK_LABELS } from '../soundTracks';
import { useSoundFile } from '../useSoundFile';
import { useStudio } from '../useStudioState';

/** À portée d’un repère, en pixels, un son s’y accroche. */
const SNAP = 6;
/** La largeur d’un bord à tirer, en pixels ; un son très court en garde la moitié pour se déplacer. */
const EDGE = 7;
const ROW_HEIGHT = 26;
const WAVE_POINTS = 2000;

export function SoundLabels() {
  const { spans, muted, setMuted } = useStudio();
  return SOUND_TRACKS.map((track) => {
    const off = muted.has(track);
    return (
      <span key={track} className="studio-sound-label" style={{ height: soundRows(spans, track).length * ROW_HEIGHT }}>
        {TRACK_LABELS[track]}
        <button
          type="button"
          aria-pressed={off}
          title={off ? 'Rendre le son à la piste' : 'Couper la piste, pour écouter le reste'}
          onClick={() => {
            const next = new Set(muted);
            if (off) next.delete(track);
            else next.add(track);
            setMuted(next);
          }}
        >
          {off ? <VolumeX size={13} /> : <Volume2 size={13} />}
        </button>
      </span>
    );
  });
}

/** La force du son telle qu’on l’entend : le fichier, son volume et ses fondus. */
function wavePath(cue: SoundCue, file: SoundFile, seconds: number): string {
  const count = Math.max(2, Math.min(WAVE_POINTS, Math.ceil(seconds * PEAKS_PER_SECOND)));
  const top: string[] = [];
  const bottom: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const into = (index / (count - 1)) * seconds;
    const from = Math.floor(soundPosition(cue, into, file.duration) * PEAKS_PER_SECOND);
    const until = Math.max(from + 1, Math.ceil(from + (seconds / count) * PEAKS_PER_SECOND));
    let peak = 0;
    for (let slot = from; slot < until; slot += 1) peak = Math.max(peak, file.peaks[slot] ?? 0);
    const level = Math.min(1, peak * cue.volume * fadeAt(cue, into));
    top.push(`${index} ${(1 - level).toFixed(3)}`);
    bottom.push(`${index} ${(1 + level).toFixed(3)}`);
  }
  return `M${top.join('L')}L${bottom.reverse().join('L')}Z`;
}

function Wave({ cue, file, seconds }: { cue: SoundCue; file: SoundFile; seconds: number }) {
  const path = useMemo(() => wavePath(cue, file, seconds), [cue, file, seconds]);
  const width = Math.max(2, Math.min(WAVE_POINTS, Math.ceil(seconds * PEAKS_PER_SECOND))) - 1;
  return (
    <svg viewBox={`0 0 ${width} 2`} preserveAspectRatio="none" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

type Gesture = { edge: SoundEdge | null; grabbed: number; change: ((current: Sequence) => Sequence) | null };

function SoundClip({ span, duration, timeAt, reach }: {
  span: SoundSpan;
  duration: number;
  timeAt: (event: ReactPointerEvent) => number;
  /** La portée de l’accroche, en secondes. */
  reach: () => number;
}) {
  const studio = useStudio();
  const { sequence, spans, clock } = studio;
  const { cue } = span;
  const file = useSoundFile(cue.file);
  /** Le son tel qu’il était au début du geste. */
  const origin = useRef<{ span: SoundSpan; gesture: Gesture } | null>(null);
  const shownEnd = Math.min(span.end, duration);

  const press = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    studio.selectSound(cue.id);
    const box = event.currentTarget.getBoundingClientRect();
    const grip = Math.min(EDGE, box.width / 4);
    const edge: SoundEdge | null = event.clientX < box.left + grip ? 'start' : event.clientX > box.right - grip ? 'end' : null;
    origin.current = { span, gesture: { edge, grabbed: timeAt(event), change: null } };
  };
  const pull = (event: ReactPointerEvent): void => {
    if (!origin.current || !sequence) return;
    const { span: from, gesture } = origin.current;
    const moved = timeAt(event) - gesture.grabbed;
    if (!gesture.change && Math.abs(moved) < reach() / 3) return;
    // Maj libère de l’accroche.
    const points = event.shiftKey
      ? []
      : [...marks(sequence, clock.now()), ...spans.filter((other) => other.cue.id !== cue.id).flatMap(({ start, end }) => [start, end])];
    const snap = (time: number): number => snapTime(time, points, reach());
    if (gesture.edge) {
      const { edge } = gesture;
      const time = snap((edge === 'start' ? from.start : from.end) + moved);
      const fileDuration = file && file !== 'missing' ? file.duration : from.cue.offset + from.cue.length;
      gesture.change = (current) => trimSound(current, cue.id, edge, time, fileDuration);
    } else {
      const start = from.start + moved;
      const byStart = snap(start);
      const byEnd = snap(start + from.cue.length) - from.cue.length;
      const time = byStart !== start ? byStart : byEnd;
      gesture.change = (current) => moveSound(current, cue.id, time);
    }
    studio.previewEdit(gesture.change);
  };
  const drop = (): void => {
    const change = origin.current?.gesture.change;
    origin.current = null;
    if (change) studio.commitEdit(change);
  };
  const cancel = (): void => {
    origin.current = null;
    studio.dropDraft();
  };

  return (
    <button
      type="button"
      className={`studio-clip is-${cue.track} ${studio.sound?.cue.id === cue.id ? 'is-on' : ''} ${file === 'missing' ? 'is-missing' : ''}`}
      style={{ left: `${(span.start / duration) * 100}%`, width: `${((shownEnd - span.start) / duration) * 100}%` }}
      onPointerDown={press}
      onPointerMove={pull}
      onPointerUp={drop}
      onPointerCancel={cancel}
      onFocus={() => studio.selectSound(cue.id)}
      title={file === 'missing' ? `${cue.file} : fichier absent ou illisible` : `${cue.file} · ${span.start.toFixed(2)} s à ${span.end.toFixed(2)} s`}
    >
      {file && file !== 'missing' && <Wave cue={cue} file={file} seconds={shownEnd - span.start} />}
      <span className="studio-clip-name">{soundLabel(cue.file)}</span>
      <span className="studio-clip-edge is-start" />
      <span className="studio-clip-edge is-end" />
    </button>
  );
}

/** Les repères où un son s’accroche : les coupes, la fin, et la tête de lecture. */
function marks(sequence: Sequence, playhead: number): number[] {
  return [...sequence.shots.map((_, index) => shotStart(sequence, index)), sequenceDuration(sequence), playhead];
}

/** Les pistes de son de la timeline : on y glisse un son, on le déplace, on tire ses bords. */
export function SoundLanes({ timeAt, laneWidth }: { timeAt: (event: { clientX: number }) => number; laneWidth: () => number }) {
  const { shown, spans, clock, placeSound } = useStudio();
  const duration = sequenceDuration(shown!);
  const reach = (): number => (SNAP / laneWidth()) * duration;
  return SOUND_TRACKS.map((track) => (
    <div
      key={track}
      data-scrub="1"
      data-track={track}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes(SOUND_DRAG_TYPE)) event.preventDefault();
      }}
      onDrop={(event) => {
        const file = event.dataTransfer.getData(SOUND_DRAG_TYPE);
        if (!file) return;
        event.preventDefault();
        void placeSound(file, snapTime(timeAt(event), marks(shown!, clock.now()), reach()), track);
      }}
    >
      {soundRows(spans, track).map((row, index) => (
        <div key={index} className="studio-row" data-scrub="1">
          {row.map((span) => (
            <SoundClip key={span.cue.id} span={span} duration={duration} timeAt={timeAt} reach={reach} />
          ))}
        </div>
      ))}
    </div>
  ));
}
