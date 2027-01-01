import { parseSequence, type Sequence } from '../sequence';
import type { SoundPlayer } from './soundPlayer';

/** L’intro telle que le studio l’écrit. Elle ne se charge que si elle se joue. */
export async function loadIntro(): Promise<Sequence> {
  const parsed = parseSequence((await import('../../../cinematics/intro.sequence.json')).default);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.sequence;
}

/** Prépare les sons d’une séquence. Rend ceux qui manquent : elle se joue sans eux. */
export async function loadSounds(sounds: SoundPlayer, { shots }: Sequence): Promise<string[]> {
  const files = [...new Set(shots.flatMap((shot) => shot.sounds.map(({ file }) => file)))];
  const loaded = await Promise.allSettled(files.map((file) => sounds.load(file)));
  return files.filter((_, index) => loaded[index]!.status === 'rejected');
}

/** Attend, sauf si le joueur passe : un téléchargement qui ne répond jamais ne le retient pas. */
export function orSkipped<T>(work: Promise<T>, skip: AbortSignal): Promise<T | 'skipped'> {
  return new Promise((resolve, reject) => {
    const leave = (): void => resolve('skipped');
    if (skip.aborted) leave();
    skip.addEventListener('abort', leave, { once: true });
    work.then(resolve, reject);
  });
}
