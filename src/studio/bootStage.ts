import { CinematicProject } from '../cinematic/stage/CinematicProject';
import { bootProject } from './bootProject';

export async function bootStage(canvas: HTMLCanvasElement, onProgress: (share: number) => void): Promise<CinematicProject> {
  const project = await bootProject(canvas, onProgress, new CinematicProject());
  await project.mountStage();
  return project;
}
