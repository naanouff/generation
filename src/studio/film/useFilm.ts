import { useCallback, useRef, useState } from 'react';
import type { Sequence } from '../../cinematic/sequence';
import { soundSpans } from '../../cinematic/sounds';
import type { CinematicProject } from '../../cinematic/stage/CinematicProject';
import type { SoundPlayer } from '../../cinematic/player/soundPlayer';
import { EXPORTS_FOLDER, exportName } from './exportStore';
import { shootFilm, shootPhoto, type PictureSize } from './filmer';

/** Ce qui se fabrique, ce qui en est fait de 0 à 1, et depuis quand, en millisecondes. */
export type Shooting = { name: string; done: number; since: number };
type Picture = { size: PictureSize; text: boolean };
export type FilmOrder = Picture & { fps: number; range: { from: number; to: number }; subject: string };

type Needs = {
  project: CinematicProject | null;
  sequence: Sequence | null;
  sounds: SoundPlayer;
  setPlaying: (playing: boolean) => void;
  setStatus: (status: string) => void;
  now: () => number;
};

/** Pendant qu’on filme, le moteur n’obéit plus à l’écran : le reste du studio attend. */
export function useFilm({ project, sequence, sounds, setPlaying, setStatus, now }: Needs) {
  const [shooting, setShooting] = useState<Shooting | null>(null);
  const stop = useRef<AbortController | null>(null);

  const shoot = useCallback(
    async (name: string, work: (signal: AbortSignal) => Promise<void>) => {
      if (stop.current) return;
      const abort = new AbortController();
      stop.current = abort;
      setPlaying(false);
      setShooting({ name, done: 0, since: performance.now() });
      try {
        await work(abort.signal);
        setStatus(`Exporté : ${EXPORTS_FOLDER}/${name}`);
      } catch (error) {
        setStatus(abort.signal.aborted ? 'Export arrêté' : `Export impossible : ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        stop.current = null;
        setShooting(null);
      }
    },
    [setPlaying, setStatus]
  );

  const film = useCallback(
    async ({ subject, ...order }: FilmOrder) => {
      const canvas = project?.canvas();
      if (!project || !sequence || !canvas) return;
      const name = exportName(subject, 'mp4', new Date());
      await shoot(name, async (signal) => {
        const spans = soundSpans(sequence);
        const buffers = await sounds.loadAll(spans.map(({ cue }) => cue.file));
        const since = performance.now();
        let told = 0;
        const onProgress = (done: number): void => {
          // Quatre fois par seconde : l’auteur suit, et React ne freine pas le film.
          if (performance.now() - told < 250) return;
          told = performance.now();
          setShooting({ name, done, since });
        };
        await shootFilm({ ...order, project, canvas, sequence, spans, buffers, name, onProgress, signal });
      });
    },
    [project, sequence, sounds, shoot]
  );

  const photograph = useCallback(
    async (picture: Picture) => {
      const canvas = project?.canvas();
      if (!project || !sequence || !canvas) return;
      const name = exportName(sequence.id, 'png', new Date());
      await shoot(name, () => shootPhoto({ ...picture, project, canvas, sequence, time: now(), name }));
    },
    [project, sequence, now, shoot]
  );

  const stopFilm = useCallback(() => stop.current?.abort(), []);
  return { shooting, film, photograph, stopFilm };
}
