import { useEffect, useState } from 'react';
import type { SoundFile } from '../cinematic/player/soundPlayer';
import { useStudio } from './useStudioState';

/** Un fichier son et sa courbe : rien tant qu’il se charge, `missing` s’il est illisible ou absent. */
export function useSoundFile(file: string): SoundFile | 'missing' | null {
  const { sounds } = useStudio();
  const [loaded, setLoaded] = useState<{ file: string; sound: SoundFile | 'missing' } | null>(null);
  useEffect(() => {
    let shown = true;
    sounds.load(file).then(
      (sound) => shown && setLoaded({ file, sound }),
      () => shown && setLoaded({ file, sound: 'missing' })
    );
    return () => {
      shown = false;
    };
  }, [sounds, file]);
  return loaded?.file === file ? loaded.sound : null;
}
