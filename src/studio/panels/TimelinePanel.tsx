import { Pause, Play, Redo2, Repeat, Save, SkipBack, SkipForward, Undo2, Volume2, ZoomIn } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { locateShot, sequenceDuration, shotStart } from '../../cinematic/evaluate';
import { ACTOR_IDS, type Sequence } from '../../cinematic/sequence';
import type { PlayClock } from '../../cinematic/player/playClock';
import { keysOf, useStudio, type Track } from '../useStudioState';
import { SoundLabels, SoundLanes } from './SoundTracks';

/** La timeline agrandie, pour caler un bruit à l’image près. */
const CLOSEST = 24;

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

/** Un élément que l’horloge met à jour elle-même : par React, chaque image retarderait les panneaux qui changent de plan. */
function useClock<T extends HTMLElement>(clock: PlayClock, write: (element: T, time: number) => void) {
  const element = useRef<T>(null);
  useLayoutEffect(() => {
    const update = (): void => write(element.current!, clock.now());
    update();
    return clock.follow(update);
  });
  return element;
}

function PlayTime({ clock, sequence }: { clock: PlayClock; sequence: Sequence }) {
  const element = useClock<HTMLSpanElement>(clock, (span, time) => {
    const { shotIndex, local } = locateShot(sequence, time);
    span.textContent = `${time.toFixed(2)} s / ${sequenceDuration(sequence).toFixed(0)} s · ${sequence.shots[shotIndex]!.id} · ${local.toFixed(2)} s`;
  });
  return <span ref={element} className="studio-time" />;
}

function Playhead({ clock, duration, playing }: { clock: PlayClock; duration: number; playing: boolean }) {
  const element = useClock<HTMLDivElement>(clock, (head, time) => {
    head.style.left = `${(time / duration) * 100}%`;
    // Agrandie, la timeline tourne la page quand la lecture sort de la vue.
    const scroller = head.closest('.studio-scroller');
    if (!playing || !scroller) return;
    const x = (time / duration) * scroller.scrollWidth - scroller.scrollLeft;
    if (x < 0 || x > scroller.clientWidth) scroller.scrollLeft += x;
  });
  return <div ref={element} className="studio-playhead" />;
}

export function TimelinePanel() {
  const studio = useStudio();
  const { sequence, frame, clock, playing, loopShot, selection, dirty } = studio;
  const lane = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  /** L’instant à garder en place pendant l’agrandissement, et sa distance au bord de la vue. */
  const pinned = useRef<{ share: number; x: number } | null>(null);
  const zoomTo = (next: number, clientX?: number): void => {
    const box = lane.current!.getBoundingClientRect();
    const view = scroller.current!.getBoundingClientRect();
    const share = clientX === undefined ? clock.now() / sequenceDuration(sequence!) : (clientX - box.left) / box.width;
    pinned.current = { share, x: clientX === undefined ? view.width / 2 : clientX - view.left };
    setZoom(Math.min(CLOSEST, Math.max(1, next)));
  };
  useLayoutEffect(() => {
    if (!pinned.current) return;
    scroller.current!.scrollLeft = pinned.current.share * scroller.current!.scrollWidth - pinned.current.x;
    pinned.current = null;
  }, [zoom]);
  // React écoute la molette sans droit de la retenir : Ctrl + molette agrandirait aussi la page.
  const wheel = useRef<(event: WheelEvent) => void>(() => undefined);
  wheel.current = (event) => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoomTo(zoom * Math.exp(-event.deltaY / 400), event.clientX);
  };
  const ready = sequence !== null;
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const onWheel = (event: WheelEvent): void => wheel.current(event);
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [ready]);
  if (!sequence || !frame) return <div className="studio-panel">Chargement de la séquence…</div>;

  const duration = sequenceDuration(sequence);
  const share = (seconds: number): string => `${(seconds / duration) * 100}%`;
  const timeAt = (event: { clientX: number }): number => {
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
        <PlayTime clock={clock} sequence={sequence} />
        <span className="studio-spacer" />
        <label className="studio-slider" title="Agrandir la timeline (Ctrl + molette)">
          <ZoomIn size={14} />
          <input type="range" min={0} max={1} step={0.01} value={Math.log(zoom) / Math.log(CLOSEST)} aria-label="Agrandir la timeline" onChange={(event) => zoomTo(CLOSEST ** Number(event.target.value))} />
        </label>
        <label className="studio-slider" title="Volume d’écoute : il ne s’enregistre pas">
          <Volume2 size={14} />
          <input type="range" min={0} max={1} step={0.01} value={studio.loudness} aria-label="Volume d’écoute" onChange={(event) => studio.setLoudness(Number(event.target.value))} />
        </label>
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
          <SoundLabels />
        </div>
        <div ref={scroller} className="studio-scroller">
          <div ref={lane} className="studio-lane" style={{ width: `${zoom * 100}%` }} onPointerDown={scrub} onPointerMove={drag}>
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
            <SoundLanes timeAt={timeAt} laneWidth={() => lane.current!.clientWidth} />
            <Playhead clock={clock} duration={duration} playing={playing} />
          </div>
        </div>
      </div>
    </div>
  );
}
