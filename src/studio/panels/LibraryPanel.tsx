import { Box, LayoutGrid, List, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import type { CatalogModel } from '../../cinematic/modelCatalog';
import { matchesSearch } from '../../cinematic/setOutline';
import { loadLibraryPrefs, saveLibraryPrefs, type LibraryPrefs } from '../libraryPrefs';
import { MODEL_DRAG_TYPE } from '../modelDrag';
import { modelThumbnail } from '../modelThumbnails';
import { useStudio } from '../useStudioState';

const TILE_SIZES = [1, 2, 3] as const;

function Thumbnail({ model }: { model: string }) {
  const [image, setImage] = useState<string | null>(null);
  useEffect(() => {
    let shown = true;
    modelThumbnail(model).then(
      (loaded) => shown && setImage(loaded),
      (error: unknown) => console.warn(`Vignette de ${model} :`, error)
    );
    return () => {
      shown = false;
    };
  }, [model]);
  return <span className="studio-thumb">{image ? <img src={image} alt="" draggable={false} /> : <Box size={18} />}</span>;
}

/** Les modèles du dossier, par catégorie : on en choisit un puis on clique au sol, ou on le glisse dans la vue. */
export function LibraryPanel() {
  const studio = useStudio();
  const { catalog, placing, props } = studio;
  const [prefs, setPrefs] = useState(loadLibraryPrefs);
  const [search, setSearch] = useState('');
  const [dropping, setDropping] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const change = (patch: Partial<LibraryPrefs>): void => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    saveLibraryPrefs(next);
  };
  const found = useMemo(
    () => catalog.filter(({ label, model }) => matchesSearch(`${label} ${model}`, search)),
    [catalog, search]
  );
  const groups = useMemo(() => [...new Set(catalog.map(({ group }) => group))], [catalog]);
  const group = prefs.group && groups.includes(prefs.group) ? prefs.group : null;
  const shown = group ? found.filter((entry) => entry.group === group) : found;
  const chosen = placing && 'model' in placing ? placing.model : null;

  const choose = (model: CatalogModel): void => {
    if (chosen?.model === model.model) return studio.setPlacing(null);
    studio.setPlaying(false);
    studio.setPlacing({ model });
  };
  const importFiles = async (files: FileList | null): Promise<void> => {
    for (const each of files ?? []) await studio.importModel(each);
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
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Chercher un modèle" aria-label="Chercher un modèle" />
        <button type="button" className={prefs.view === 'tiles' ? 'is-on' : ''} onClick={() => change({ view: 'tiles' })} title="Vignettes" aria-label="Vignettes">
          <LayoutGrid size={14} />
        </button>
        <button type="button" className={prefs.view === 'list' ? 'is-on' : ''} onClick={() => change({ view: 'list' })} title="Liste" aria-label="Liste">
          <List size={14} />
        </button>
        {prefs.view === 'tiles' && (
          <input
            type="range"
            min={1}
            max={3}
            value={prefs.tile}
            onChange={(event) => change({ tile: TILE_SIZES[Number(event.target.value) - 1]! })}
            title="Taille des vignettes"
            aria-label="Taille des vignettes"
          />
        )}
        <span className="studio-spacer" />
        <button type="button" onClick={() => file.current?.click()} title="Copier un fichier .glb dans public/models/ (ou le déposer ici)">
          <Upload size={14} /> Importer
        </button>
        <input
          ref={file}
          type="file"
          accept=".glb"
          multiple
          hidden
          onChange={(event) => {
            const input = event.currentTarget;
            void importFiles(input.files).then(() => (input.value = ''));
          }}
        />
      </div>
      <div className="studio-library-body">
        <nav className="studio-library-groups">
          {[null, ...groups].map((name) => (
            <button key={name ?? 'all'} type="button" className={group === name ? 'is-on' : ''} onClick={() => change({ group: name })}>
              {name ?? 'Tous'}
              <small>{name ? found.filter((entry) => entry.group === name).length : found.length}</small>
            </button>
          ))}
        </nav>
        <div className={`studio-library-items is-${prefs.view} is-size-${prefs.tile}`}>
          {shown.map((model) => (
            <button
              key={model.model}
              type="button"
              className={chosen?.model === model.model ? 'is-on' : ''}
              onClick={() => choose(model)}
              draggable
              onDragStart={(event) => {
                studio.setPlacing(null);
                event.dataTransfer.setData(MODEL_DRAG_TYPE, model.model);
                event.dataTransfer.effectAllowed = 'copy';
              }}
              title={`${model.model}.glb`}
            >
              <Thumbnail model={model.model} />
              <span className="studio-library-name">{model.label}</span>
              {prefs.view === 'list' && (
                <>
                  <small>{model.group}</small>
                  <small>{model.height} m</small>
                </>
              )}
            </button>
          ))}
          {shown.length === 0 && <p className="studio-hint">Aucun modèle de ce nom.</p>}
        </div>
      </div>
      <p className="studio-hint">
        {chosen
          ? `${chosen.label} · ${chosen.model}.glb · ${props.filter(({ model }) => model === chosen.model).length} dans ce décor. Cliquer sur le sol pour poser, Échap pour arrêter.`
          : 'Glisser un modèle dans la vue, ou le choisir puis cliquer sur le sol.'}
      </p>
    </div>
  );
}
