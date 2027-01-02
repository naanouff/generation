import { Box, ChevronDown, ChevronRight, Eye, EyeOff, Home, Minus, Mountain, Plus, TreePine, X, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { resetSet } from '../../cinematic/compose';
import { cinematicSet } from '../../cinematic/sets';
import { setOutline } from '../../cinematic/setOutline';
import { useStudio } from '../useStudioState';

const GROUP_ICONS: Record<string, LucideIcon> = { Bâtiments: Home, Végétation: TreePine, 'Roche et eau': Mountain, Objets: Box };

/** L’arbre des modèles du décor courant : on y choisit, on y cadre, on y masque. */
export function DecorPanel() {
  const studio = useStudio();
  const { frame, sequence, props, prop, catalog, hidden } = studio;
  const [search, setSearch] = useState('');
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const tree = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => setOutline(props, catalog, search), [props, catalog, search]);
  const searching = search.trim() !== '';
  const picked = prop?.id;

  // Un modèle choisi dans la vue se montre dans l’arbre, même si sa catégorie est repliée.
  useEffect(() => {
    if (!picked) return;
    const home = groups.find(({ items }) => items.some(({ id }) => id === picked))?.group;
    setClosed((current) => (home && current.has(home) ? new Set([...current].filter((name) => name !== home)) : current));
    const handle = requestAnimationFrame(() => tree.current?.querySelector('.is-on')?.scrollIntoView({ block: 'nearest' }));
    return () => cancelAnimationFrame(handle);
    // Seul un nouveau choix déroule l’arbre : replier ensuite la catégorie doit rester possible.
  }, [picked]);

  if (!frame || !sequence) return <div className="studio-panel">Chargement de la séquence…</div>;

  const setName = frame.shot.set;
  const sharedWith = sequence.shots.filter((shot) => shot.set === setName && shot.id !== frame.shot.id);
  const toggle = (group: string): void => {
    const next = new Set(closed);
    if (!next.delete(group)) next.add(group);
    setClosed(next);
  };
  const eye = (ids: readonly string[], name: string) => {
    const off = ids.every((id) => hidden.has(`${setName}/${id}`));
    const title = `${off ? 'Montrer' : 'Masquer'} ${name}`;
    return (
      <button type="button" className="studio-tree-eye" onClick={() => studio.hideProps(ids, !off)} title={title} aria-label={title}>
        {off ? <EyeOff size={12} /> : <Eye size={12} />}
      </button>
    );
  };

  return (
    <div className="studio-panel studio-decor">
      <div className="studio-tree-bar">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Chercher dans le décor"
          aria-label="Chercher dans le décor"
        />
        <button type="button" onClick={() => setClosed(new Set(groups.map(({ group }) => group)))} title="Tout replier" aria-label="Tout replier">
          <Minus size={12} />
        </button>
        <button type="button" onClick={() => setClosed(new Set())} title="Tout déplier" aria-label="Tout déplier">
          <Plus size={12} />
        </button>
      </div>
      <h3>
        {cinematicSet(setName)?.label ?? setName} <small>{props.length}</small>
      </h3>
      {sharedWith.length > 0 && (
        <p className="studio-hint">Décor partagé avec {sharedWith.map((shot) => shot.id).join(', ')} : tout changement s’y voit aussi.</p>
      )}
      <div className="studio-tree" ref={tree} onMouseLeave={() => studio.hoverProp(null)}>
        {groups.map(({ group, items }) => {
          const Icon = GROUP_ICONS[group] ?? Box;
          const open = searching || !closed.has(group);
          return (
            <div key={group}>
              <div className="studio-tree-row" onMouseEnter={() => studio.hoverProp(null)}>
                <button type="button" className="studio-tree-name" aria-expanded={open} disabled={searching} onClick={() => toggle(group)}>
                  {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  <Icon size={12} />
                  <span>{group}</span>
                  <small>{items.length}</small>
                </button>
                {eye(items.map(({ id }) => id), group)}
              </div>
              {open &&
                items.map(({ id, label, shot }) => {
                  const away = hidden.has(`${setName}/${id}`) || (shot !== undefined && shot !== frame.shot.id);
                  return (
                    <div
                      key={id}
                      className={`studio-tree-row is-item ${picked === id ? 'is-on' : ''} ${away ? 'is-away' : ''}`}
                      onMouseEnter={() => studio.hoverProp(id)}
                    >
                      <button
                        type="button"
                        className="studio-tree-name"
                        onClick={() => studio.selectProp(id)}
                        onDoubleClick={() => studio.frameProp(id)}
                        title="Double-clic : cadrer dans la vue libre"
                      >
                        <span>{label}</span>
                        {shot && <small>{shot}</small>}
                      </button>
                      {eye([id], label)}
                    </div>
                  );
                })}
            </div>
          );
        })}
        {groups.length === 0 && (
          <p className="studio-hint">{searching ? 'Aucun modèle de ce nom.' : 'Aucun modèle. Ceux à poser sont dans l’onglet Ressources.'}</p>
        )}
      </div>
      {hidden.size > 0 && (
        <button type="button" onClick={studio.showAllProps} title="Masquer aide à travailler : le fichier de la séquence n’en garde rien">
          <X size={12} /> Montrer les {hidden.size} masqués
        </button>
      )}
      {setName in sequence.sets && (
        <button type="button" className="studio-danger" onClick={() => studio.edit((current) => resetSet(current, setName))} title="Annulable avec Ctrl+Z">
          Revenir au décor d’origine
        </button>
      )}
    </div>
  );
}
