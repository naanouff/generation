import { useStudio } from '../useStudioState';

export function BoardPanel() {
  const { frame } = useStudio();
  if (!frame) return <div className="studio-panel">Chargement de la séquence…</div>;
  const { shot } = frame;
  return (
    <div className="studio-panel studio-board">
      <img src={shot.board} alt={`Croquis du plan ${shot.id}`} />
      <p>{shot.note}</p>
    </div>
  );
}
