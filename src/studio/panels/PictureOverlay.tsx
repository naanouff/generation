import { useEffect, useRef, useSyncExternalStore } from 'react';
import { locateShot } from '../../cinematic/evaluate';
import { subtitleAt } from '../../cinematic/lines';
import { shotToKeep, titleAt, veilAt } from '../../cinematic/transitions';
import { createTitlePainter, glowFilter } from '../title/titleDrawing';
import { useStudio } from '../useStudioState';

/** Ce qui se dit, dans la langue puis en français. En lecture, il ne se redessine que quand la réplique change. */
function Subtitle() {
  const { clock, shown } = useStudio();
  const line = useSyncExternalStore(clock.follow, () => shown && subtitleAt(shown, clock.now()));
  return line && (
    <p className="studio-subtitle">
      <i>{line.text}</i>
      {line.french}
    </p>
  );
}

/** Ce qui se pose sur l’image du plan : les passages d’un plan à l’autre, le titre et les sous-titres. */
export function PictureOverlay() {
  const { canvas, clock, project, shown } = useStudio();
  const veil = useRef<HTMLDivElement>(null);
  const kept = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLCanvasElement>(null);
  const paintTitle = useRef<ReturnType<typeof createTitlePainter> | null>(null);

  // Suit l’horloge sans passer par React : l’opacité change à chaque image.
  useEffect(() => {
    if (!shown) return;
    paintTitle.current ??= createTitlePainter(title.current!);
    let keptOf: number | null = null;
    const draw = (): void => {
      const now = clock.now();
      const over = veilAt(shown, now);
      const { shotIndex, local } = locateShot(shown, now);
      fade(veil.current!, over && over.kind !== 'dissolve' ? over.amount : 0);
      if (over) veil.current!.dataset.kind = over.kind;
      // Sans lecture juste avant, il n’y a pas d’image gardée : le plan se montre seul.
      fade(kept.current!, over?.kind === 'dissolve' && over.from === keptOf ? over.amount : 0);
      const written = titleAt(shown.shots[shotIndex]!, local);
      fade(title.current!, written?.amount ?? 0);
      if (written) title.current!.style.filter = glowFilter(paintTitle.current!(written.into), title.current!.clientWidth);
    };
    draw();
    const leave = clock.follow(draw);
    const leaveStage = project?.onDrawn(() => {
      const shot = shotToKeep(shown, clock.now());
      if (shot === null) return;
      keep(canvas, kept.current!);
      keptOf = shot;
    });
    return () => {
      leave();
      leaveStage?.();
    };
  }, [canvas, clock, project, shown]);

  return (
    <>
      <canvas ref={kept} className="studio-veil" />
      <div ref={veil} className="studio-veil" />
      <canvas ref={title} className="studio-title" role="img" aria-label="Tison" />
      <Subtitle />
    </>
  );
}

function fade(element: HTMLElement, amount: number): void {
  element.style.opacity = String(amount);
  element.style.visibility = amount > 0 ? 'visible' : 'hidden';
}

function keep(image: HTMLCanvasElement, into: HTMLCanvasElement): void {
  if (into.width !== image.width || into.height !== image.height) Object.assign(into, { width: image.width, height: image.height });
  into.getContext('2d')!.drawImage(image, 0, 0);
}
