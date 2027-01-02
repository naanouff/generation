import { Square } from 'lucide-react';
import { useStudio } from '../useStudioState';
import { remaining } from './remaining';

/** Couvre le studio pendant qu’on filme : toucher à la scène la changerait dans le film. */
export function ShootingScreen() {
  const { shooting, stopFilm } = useStudio();
  if (!shooting) return null;
  const left = remaining(shooting.done, performance.now() - shooting.since);
  return (
    <div className="studio-shooting" role="dialog" aria-modal="true" aria-label="Export en cours">
      <div>
        <strong>{shooting.name}</strong>
        <progress value={shooting.done} max={1} />
        <span>
          {Math.floor(shooting.done * 100)} %{left && ` · encore ${left}`}
        </span>
        <button type="button" onClick={stopFilm}>
          <Square size={14} /> Arrêter
        </button>
      </div>
    </div>
  );
}
