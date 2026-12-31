import { Camera, Crosshair, MapPin, Video } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { SetProp } from '../../cinematic/sequence';
import { canvasClickPoint, type ScreenPoint } from '../../mocup/scene/valleyPick';
import { useStudio } from '../useStudioState';

/** Au-delà, le geste est une rotation de la vue, pas un clic de pose. */
const CLICK_SLOP = 5;
/** Maj + glisser : un demi-tour en trois cents pixels. */
const TURN_PER_PIXEL = Math.PI / 300;

type Grab = {
  setName: string;
  /** Le modèle tel qu’il était au début du geste. */
  prop: SetProp;
  click: ScreenPoint;
  /** De la souris à la base du modèle, à l’écran. */
  offset: ScreenPoint;
  moved: boolean;
};

export function ViewportPanel() {
  const studio = useStudio();
  const { canvas, sequence, frame, mode, placing, project } = studio;
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(studio);
  latest.current = studio;

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.appendChild(canvas);
    // Le moteur relit la taille du canvas quand la fenêtre change : un panneau redimensionné doit faire de même.
    const observer = new ResizeObserver(() => window.dispatchEvent(new Event('resize')));
    observer.observe(element);
    return () => observer.disconnect();
  }, [canvas]);

  useEffect(() => {
    let start: { x: number; y: number } | null = null;
    let grab: Grab | null = null;

    const down = (event: PointerEvent): void => {
      const s = latest.current;
      start = { x: event.clientX, y: event.clientY };
      if (event.button !== 0 || !s.project || !s.frame || !s.prop || s.placing) return;
      const setName = s.frame.shot.set;
      const click = canvasClickPoint(canvas, event);
      if (s.project.propUnder(canvas, setName, click) !== s.prop.id) return;
      // Le modèle choisi se saisit : la vue ne doit pas tourner en même temps.
      event.preventDefault();
      event.stopImmediatePropagation();
      canvas.setPointerCapture(event.pointerId);
      s.setPlaying(false);
      const base = s.project.propOnScreen(canvas, setName, s.prop.id) ?? click;
      grab = { setName, prop: s.prop, click, offset: { x: base.x - click.x, y: base.y - click.y }, moved: false };
    };

    const move = (event: PointerEvent): void => {
      const s = latest.current;
      if (!grab || !s.project) return;
      event.stopImmediatePropagation();
      const click = canvasClickPoint(canvas, event);
      if (!grab.moved && Math.hypot(click.x - grab.click.x, click.y - grab.click.y) <= CLICK_SLOP) return;
      grab.moved = true;
      const { setName, prop, offset } = grab;
      if (event.shiftKey) {
        s.previewProp(setName, prop.id, { yaw: prop.yaw + (click.x - grab.click.x) * TURN_PER_PIXEL });
        return;
      }
      const point = s.project.setPointUnder(canvas, setName, { x: click.x + offset.x, y: click.y + offset.y });
      if (point) s.previewProp(setName, prop.id, point);
    };

    const up = (event: PointerEvent): void => {
      const s = latest.current;
      if (grab) {
        event.stopImmediatePropagation();
        s.commitDraft();
        grab = null;
        start = null;
        return;
      }
      if (!start || event.button !== 0 || !s.frame || !s.project) return;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      start = null;
      if (moved > CLICK_SLOP) return;
      const click = canvasClickPoint(canvas, event);
      const setName = s.frame.shot.set;
      if (!s.placing) {
        s.selectProp(s.project.propUnder(canvas, setName, click));
      } else if ('actor' in s.placing) {
        const point = s.project.groundUnder(canvas, setName, click);
        if (point) s.placeActor(s.placing.actor, point);
      } else {
        const point = s.project.setPointUnder(canvas, setName, click);
        if (point) s.placeModel(s.placing.model, point);
        else s.setStatus('Rien à cet endroit : cliquer sur le sol du décor');
      }
    };

    const cancel = (): void => {
      if (grab) latest.current.dropDraft();
      grab = null;
      start = null;
    };

    // Avant les écouteurs du moteur, posés sur le même canvas.
    const capture = { capture: true };
    canvas.addEventListener('pointerdown', down, capture);
    canvas.addEventListener('pointermove', move, capture);
    canvas.addEventListener('pointerup', up, capture);
    canvas.addEventListener('pointercancel', cancel, capture);
    return () => {
      canvas.removeEventListener('pointerdown', down, capture);
      canvas.removeEventListener('pointermove', move, capture);
      canvas.removeEventListener('pointerup', up, capture);
      canvas.removeEventListener('pointercancel', cancel, capture);
    };
  }, [canvas]);

  const placedActor = placing && 'actor' in placing ? placing.actor : null;
  const format = sequence?.format ?? 'fullscreen';
  return (
    <div className="studio-viewport">
      <div ref={host} className={`studio-frame studio-frame-${format}`} data-mode={mode} />
      <div className="studio-overlay">
        <button type="button" className={mode === 'shot' ? 'is-on' : ''} onClick={() => studio.setMode('shot')} title="Vue du plan (V)">
          <Video size={14} /> Plan
        </button>
        <button type="button" className={mode === 'free' ? 'is-on' : ''} onClick={() => studio.setMode('free')} title="Vue libre (V)">
          <Camera size={14} /> Libre
        </button>
        <button type="button" disabled={mode !== 'free' || !project} onClick={studio.keyCameraHere} title="La vue libre devient une clé, à la tête de lecture (K)">
          <Crosshair size={14} /> Poser une clé ici
        </button>
        {(['awa', 'tor'] as const).map((actor) => (
          <button
            key={actor}
            type="button"
            className={placedActor === actor ? 'is-on' : ''}
            onClick={() => studio.setPlacing(placedActor === actor ? null : { actor })}
            title="Un clic au sol pose une clé de l’acteur (Échap pour arrêter)"
          >
            <MapPin size={14} /> {actor === 'awa' ? 'Poser Awa' : 'Poser Tor'}
          </button>
        ))}
        <button
          type="button"
          disabled={!frame || !project}
          onClick={() => {
            if (!frame || !project) return;
            studio.setMode('free');
            project.frameSet(frame.shot.set);
          }}
          title="Passe en vue libre, cadrée sur le décor du plan"
        >
          Cadrer le décor
        </button>
      </div>
      {!project && <p className="studio-loading">{studio.status}</p>}
    </div>
  );
}
