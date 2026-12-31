import { Camera, Crosshair, MapPin, Video } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { canvasClickPoint } from '../../mocup/scene/valleyPick';
import { useStudio } from '../useStudioState';

/** Au-delà, le geste est une rotation de la vue, pas un clic de pose. */
const CLICK_SLOP = 5;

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
    const down = (event: PointerEvent): void => {
      start = { x: event.clientX, y: event.clientY };
    };
    const up = (event: PointerEvent): void => {
      const s = latest.current;
      if (!start || !s.placing || !s.frame || !s.project) return;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      start = null;
      if (moved > CLICK_SLOP) return;
      const point = s.project.groundUnder(canvas, s.frame.shot.set, canvasClickPoint(canvas, event));
      if (point) s.placeActor(s.placing, point);
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointerup', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', up);
    };
  }, [canvas]);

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
            className={placing === actor ? 'is-on' : ''}
            onClick={() => studio.setPlacing(placing === actor ? null : actor)}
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
