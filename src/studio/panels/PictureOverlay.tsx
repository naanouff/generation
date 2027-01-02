import { useEffect, useRef } from 'react';
import { mountPictureOverlay } from '../../cinematic/player/pictureOverlay';
import { useStudio } from '../useStudioState';

/** L’habillage de l’image, le même que dans le jeu. Il suit l’horloge sans passer par React : l’opacité change à chaque image. */
export function PictureOverlay() {
  const { canvas, clock, project, shown } = useStudio();
  const host = useRef<HTMLDivElement>(null);
  const overlay = useRef<ReturnType<typeof mountPictureOverlay> | null>(null);

  useEffect(() => {
    overlay.current = mountPictureOverlay(host.current!);
    return () => overlay.current?.remove();
  }, []);

  useEffect(() => {
    if (!shown) return;
    const draw = (): void => overlay.current!.draw(shown, clock.now());
    draw();
    const leave = clock.follow(draw);
    const leaveStage = project?.onDrawn(() => overlay.current!.keep(shown, clock.now(), canvas));
    return () => {
      leave();
      leaveStage?.();
    };
  }, [canvas, clock, project, shown]);

  return <div ref={host} />;
}
