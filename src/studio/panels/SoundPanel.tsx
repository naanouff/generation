import { Play, Plus, Square, Upload } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { matchesSearch } from '../../cinematic/setOutline';
import { soundLabel } from '../../cinematic/sounds';
import { SOUND_DRAG_TYPE } from '../modelDrag';
import { useStudio } from '../useStudioState';

/** Les sons du dossier : on les écoute, puis on les pose à la tête de lecture ou on les glisse sur une piste. */
export function SoundPanel() {
  const studio = useStudio();
  const { sounds, soundFiles, spans, clock } = studio;
  const [search, setSearch] = useState('');
  const [heard, setHeard] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const shown = soundFiles.filter((file) => matchesSearch(`${soundLabel(file)} ${file}`, search));

  const listen = (file: string): void => {
    if (heard === file) return sounds.stopListening();
    studio.setPlaying(false);
    setHeard(file);
    sounds
      .listen(file, () => setHeard((current) => (current === file ? null : current)))
      .catch(() => {
        setHeard(null);
        studio.setStatus(`Son illisible ou absent : public/sounds/${file}`);
      });
  };
  const importFiles = async (files: FileList | null): Promise<void> => {
    for (const each of [...(files ?? [])]) await studio.importSound(each);
  };
  const isFiles = (event: DragEvent): boolean => event.dataTransfer.types.includes('Files');

  return (
    <div
      className={`studio-panel studio-library ${dropping ? 'is-dropping' : ''}`}
      onDragOver={(event) => {
        if (!isFiles(event)) return;
        event.preventDefault();
        setDropping(true);
      }}
      onDragLeave={() => setDropping(false)}
      onDrop={(event) => {
        if (!isFiles(event)) return;
        event.preventDefault();
        setDropping(false);
        void importFiles(event.dataTransfer.files);
      }}
    >
      <div className="studio-library-bar">
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Chercher un son" aria-label="Chercher un son" />
        <span className="studio-spacer" />
        <button type="button" onClick={() => input.current?.click()} title="Copier des sons dans public/sounds/ (ou les déposer ici)">
          <Upload size={14} /> Importer
        </button>
        <input
          ref={input}
          type="file"
          accept=".mp3,.ogg,.opus,.wav,.flac"
          multiple
          hidden
          onChange={(event) => {
            const field = event.currentTarget;
            void importFiles(field.files).then(() => (field.value = ''));
          }}
        />
      </div>
      <div className="studio-library-items studio-sounds">
        {shown.map((file) => {
          const uses = spans.filter(({ cue }) => cue.file === file).length;
          return (
            <div
              key={file}
              className="studio-sound"
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData(SOUND_DRAG_TYPE, file);
                event.dataTransfer.effectAllowed = 'copy';
              }}
            >
              <button type="button" className={heard === file ? 'is-on' : ''} onClick={() => listen(file)} title={heard === file ? 'Arrêter' : 'Écouter'} aria-label={`${heard === file ? 'Arrêter' : 'Écouter'} ${file}`}>
                {heard === file ? <Square size={13} /> : <Play size={13} />}
              </button>
              <span className="studio-library-name" title={file}>
                {soundLabel(file)}
              </span>
              <small>{uses > 0 ? `posé ${uses} fois` : ''}</small>
              <button type="button" onClick={() => void studio.placeSound(file, clock.now())} title="Poser à la tête de lecture">
                <Plus size={13} /> Poser
              </button>
            </div>
          );
        })}
        {shown.length === 0 && <p className="studio-hint">{soundFiles.length === 0 ? 'Aucun son : importer des fichiers, ou les déposer ici.' : 'Aucun son de ce nom.'}</p>}
      </div>
      <p className="studio-hint">Glisser un son sur une piste de la timeline, ou « Poser » à la tête de lecture.</p>
    </div>
  );
}
