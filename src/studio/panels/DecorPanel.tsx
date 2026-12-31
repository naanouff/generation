import { useMemo, useState } from 'react';
import { resetSet } from '../../cinematic/compose';
import { modelLabel, type CatalogModel } from '../../cinematic/modelCatalog';
import { cinematicSet } from '../../cinematic/sets';
import { useStudio } from '../useStudioState';

const plain = (text: string): string => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Le catalogue des modèles à poser, et la liste de ceux du décor courant. */
export function DecorPanel() {
  const studio = useStudio();
  const { frame, sequence, props, prop, placing, catalog } = studio;
  const [search, setSearch] = useState('');
  const groups = useMemo(() => {
    const found = catalog.filter(({ label, model }) => plain(`${label} ${model}`).includes(plain(search.trim())));
    return [...new Set(found.map(({ group }) => group))].map((group) => ({ group, models: found.filter((model) => model.group === group) }));
  }, [catalog, search]);
  if (!frame || !sequence) return <div className="studio-panel">Chargement de la séquence…</div>;

  const setName = frame.shot.set;
  const placed = placing && 'model' in placing ? placing.model.model : null;
  const sharedWith = sequence.shots.filter((shot) => shot.set === setName && shot.id !== frame.shot.id);
  const choose = (model: CatalogModel): void => {
    if (placed === model.model) return studio.setPlacing(null);
    studio.setPlaying(false);
    studio.setPlacing({ model });
  };
  return (
    <div className="studio-panel studio-decor">
      <h3>{cinematicSet(setName)?.label ?? setName}</h3>
      {sharedWith.length > 0 && (
        <p className="studio-hint">Décor partagé avec {sharedWith.map((shot) => shot.id).join(', ')} : tout changement s’y voit aussi.</p>
      )}
      <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Chercher un modèle" aria-label="Chercher un modèle" />
      <p className="studio-hint">{placed ? 'Cliquer sur le sol pour poser, Échap pour arrêter.' : 'Choisir un modèle, puis cliquer sur le sol.'}</p>
      <div className="studio-catalog">
        {groups.map(({ group, models }) => (
          <section key={group}>
            <h4>{group}</h4>
            {models.map((model) => (
              <button key={model.model} type="button" className={placed === model.model ? 'is-on' : ''} onClick={() => choose(model)} title={model.model}>
                {model.label}
              </button>
            ))}
          </section>
        ))}
        {groups.length === 0 && <p className="studio-hint">Aucun modèle de ce nom.</p>}
      </div>
      <h4>Dans ce décor ({props.length})</h4>
      <div className="studio-placed">
        {props.map(({ id, model, shot }) => (
          <button key={id} type="button" className={prop?.id === id ? 'is-on' : ''} onClick={() => studio.selectProp(id)}>
            {modelLabel(model)}
            {shot && <small>{shot}</small>}
          </button>
        ))}
      </div>
      {setName in sequence.sets && (
        <button type="button" className="studio-danger" onClick={() => studio.edit((current) => resetSet(current, setName))} title="Annulable avec Ctrl+Z">
          Revenir au décor d’origine
        </button>
      )}
    </div>
  );
}
