import { Pause, Play, Redo2, Repeat, Save, SkipBack, SkipForward, Undo2 } from 'lucide-react';
import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { sequenceDuration, shotStart } from '../../cinematic/evaluate';
import { ACTOR_IDS } from '../../cinematic/sequence';
import { keysOf, useStudio, type Track } from '../useStudioState';

const TRACKS: readonly { track: Track; label: string }[] = [
  { track: 'camera', label: 'Caméra' },
  ...ACTOR_IDS.flatMap((id): { track: Track; label: string }[] => {
    const name = id === 'awa' ? 'Awa' : 'Tor';
    return [
      { track: id, label: name },
      { track: `${id}-face`, label: `Visage ${name}` },
    ];
  }),
  { track: 'fire', label: 'Tison' },
];

export function TimelinePanel() {
  const studio = useStudio();
  const { sequence, frame, time, playing, loopShot, selection, dirty } = studio;
  const lane = useRef<HTMLDivElement>(null);
  if (!sequence || !frame) return <div className="studio-panel">Chargement de la séquence…</div>;

  const duration = sequenceDuration(sequence);
  const share = (seconds: number): string => `${(seconds / duration) * 100}%`;
  const timeAt = (event: ReactPointerEvent): number => {
    const box = lane.current!.getBoundingClientRect();
    return ((event.clientX - box.left) / box.width) * duration;
  };
  const scrub = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.target !== event.currentTarget && !(event.target as HTMLElement).dataset.scrub) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    studio.setPlaying(false);
    studio.seek(timeAt(event));
  };
  const drag = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) studio.seek(timeAt(event));
  };

  return (
    <div className="studio-panel studio-timeline">
      <div className="studio-transport">
        <button type="button" onClick={() => studio.seekShot(-1)} title="Plan précédent (Page précédente)">
          <SkipBack size={14} />
        </button>
        <button type="button" onClick={() => studio.setPlaying(!playing)} title="Lire ou arrêter (Espace)">
          {playing ? <Pause size={14} /> : <Play size={14} />}
        </button>
        <button type="button" onClick={() => studio.seekShot(1)} title="Plan suivant (Page suivante)">
          <SkipForward size={14} />
        </button>
        <button type="button" className={loopShot ? 'is-on' : ''} onClick={() => studio.setLoopShot(!loopShot)} title="Boucler sur le plan courant">
          <Repeat size={14} />
        </button>
        <span className="studio-time">
          {time.toFixed(2)} s / {duration.toFixed(0)} s · {frame.shot.id} · {frame.local.toFixed(2)} s
        </span>
        <span className="studio-spacer" />
        <button type="button" disabled={!studio.canUndo} onClick={studio.undo} title="Annuler (Ctrl+Z)">
          <Undo2 size={14} />
        </button>
        <button type="button" disabled={!studio.canRedo} onClick={studio.redo} title="Rétablir (Ctrl+Y)">
          <Redo2 size={14} />
        </button>
        <button type="button" className={dirty ? 'is-dirty' : ''} onClick={() => void studio.save()} title="Enregistrer dans cinematics/ (Ctrl+S)">
          <Save size={14} /> Enregistrer
        </button>
      </div>
      <div className="studio-tracks">
        <div className="studio-labels">
          <span>Plans</span>
          {TRACKS.map(({ label }) => (
            <span key={label}>{label}</span>
          ))}
        </div>
        <div ref={lane} className="studio-lane" onPointerDown={scrub} onPointerMove={drag}>
          <div className="studio-row" data-scrub="1">
            {sequence.shots.map((shot, index) => (
              <button
                key={shot.id}
                type="button"
                className={`studio-shot ${index === frame.shotIndex ? 'is-on' : ''}`}
                style={{ left: share(shotStart(sequence, index)), width: share(shot.duration) }}
                onClick={() => studio.seek(shotStart(sequence, index))}
                title={shot.note}
              >
                {shot.id.replace('intro-', '')}
              </button>
            ))}
          </div>
          {TRACKS.map(({ track }) => (
            <div key={track} className="studio-row" data-scrub="1">
              {sequence.shots.flatMap((shot, shotIndex) => {
                return keysOf(shot, track).map((key, index) => {
                  const chosen = selection?.shotIndex === shotIndex && selection.track === track && selection.index === index;
                  return (
                    <button
                      key={`${shot.id}-${index}`}
                      type="button"
                      className={`studio-key ${chosen ? 'is-on' : ''}`}
                      style={{ left: share(shotStart(sequence, shotIndex) + key.t) }}
                      onClick={() => {
                        studio.setPlaying(false);
                        studio.seek(shotStart(sequence, shotIndex) + key.t);
                        studio.setSelection({ shotIndex, track, index });
                      }}
                      title={`${shot.id} · ${key.t.toFixed(2)} s`}
                    />
                  );
                });
              })}
            </div>
          ))}
          <div className="studio-playhead" style={{ left: share(time) }} />
        </div>
      </div>
    </div>
  );
}
