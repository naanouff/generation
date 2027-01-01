import { ThemedSelect } from '@naanouff/w3dts-editor-ui';
import { Camera, Clapperboard } from 'lucide-react';
import { useState } from 'react';
import { sequenceDuration, shotStart } from '../../cinematic/evaluate';
import { EXPORTS_FOLDER } from '../film/exportStore';
import { useStudio } from '../useStudioState';

const SIZES = [
  { value: '2160', label: '4K (3840 × 2160)' },
  { value: '1080', label: 'Full HD (1920 × 1080)' },
];
const RATES = [
  { value: '60', label: '60' },
  { value: '30', label: '30' },
];
const PARTS = [
  { value: 'all', label: 'Toute la séquence' },
  { value: 'shot', label: 'Le plan courant' },
];

/** Fabrique un film ou une photo de la séquence, à la taille voulue, sans dépendre de la vitesse de la machine. */
export function ExportPanel() {
  const { sequence, frame, project, film, photograph } = useStudio();
  const [height, setHeight] = useState('2160');
  const [fps, setFps] = useState('60');
  const [part, setPart] = useState('all');
  const [text, setText] = useState(true);
  if (!sequence || !frame || !project) return <div className="studio-panel">Chargement de la séquence…</div>;

  const size = { width: (Number(height) * 16) / 9, height: Number(height) };
  const start = shotStart(sequence, frame.shotIndex);
  const range = part === 'all' ? { from: 0, to: sequenceDuration(sequence) } : { from: start, to: start + frame.shot.duration };
  return (
    <div className="studio-panel">
      <section>
        <h3>Image</h3>
        <label className="studio-field">
          <span>Taille</span>
          <ThemedSelect value={height} options={SIZES} onChange={setHeight} />
        </label>
        <label className="studio-field">
          <span>Titre, sous-titres</span>
          <input type="checkbox" checked={text} onChange={(event) => setText(event.target.checked)} />
        </label>
      </section>
      <section>
        <h3>Vidéo</h3>
        <label className="studio-field">
          <span>Partie</span>
          <ThemedSelect value={part} options={PARTS} onChange={setPart} />
        </label>
        <label className="studio-field">
          <span>Images par seconde</span>
          <ThemedSelect value={fps} options={RATES} onChange={setFps} />
        </label>
        <button type="button" onClick={() => void film({ size, text, fps: Number(fps), range, subject: part === 'all' ? sequence.id : frame.shot.id })}>
          <Clapperboard size={14} /> Filmer {Math.round(range.to - range.from)} s en MP4
        </button>
        <p className="studio-hint">Le son part avec l’image, même celui des pistes coupées à l’écoute. Le studio est occupé pendant ce temps.</p>
      </section>
      <section>
        <h3>Photo</h3>
        <button type="button" onClick={() => void photograph({ size, text })}>
          <Camera size={14} /> Photographier l’image courante en PNG
        </button>
      </section>
      <p className="studio-hint">Les fichiers arrivent dans le dossier « {EXPORTS_FOLDER} » du projet, que Git ignore.</p>
    </div>
  );
}
