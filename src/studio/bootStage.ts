import { CinematicProject } from '../cinematic/stage/CinematicProject';
import { bootProject } from './bootProject';

export function bootStage(canvas: HTMLCanvasElement, onProgress: (share: number) => void): Promise<CinematicProject> {
  return bootProject(canvas, onProgress, new CinematicProject());
}
