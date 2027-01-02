import { EditorDock, loadThemeFromStorage, resolveThemeForDom, subscribeResolvedTheme, type ResolvedThemeId } from '@naanouff/w3dts-editor-ui';
import type { DockviewApi } from 'dockview';
import { useEffect, useState } from 'react';
import { CastPanel } from './panels/CastPanel';
import { ExpressionPanel } from './panels/ExpressionPanel';
import { FeetPanel } from './panels/FeetPanel';
import { GazePanel } from './panels/GazePanel';
import { HandsPanel } from './panels/HandsPanel';
import { SpeechPanel } from './panels/SpeechPanel';
import { ShapePanel } from './panels/ShapePanel';
import { ViewportPanel } from './panels/ViewportPanel';
import { AvatarStudioContext, useAvatarStudioState } from './useAvatarStudio';

const components = {
  viewport: ViewportPanel,
  cast: CastPanel,
  shape: ShapePanel,
  expression: ExpressionPanel,
  gaze: GazePanel,
  hands: HandsPanel,
  feet: FeetPanel,
  speech: SpeechPanel,
};

function buildDefaultLayout(api: DockviewApi): void {
  // Une disposition enregistrée avant l’ajout d’un panneau est déjà là, incomplète.
  api.clear();
  api.addPanel({ id: 'viewport', component: 'viewport', title: 'Vue' });
  api.addPanel({ id: 'speech', component: 'speech', title: 'Parole', position: { referencePanel: 'viewport', direction: 'below' }, initialHeight: 270 });
  api.addPanel({ id: 'cast', component: 'cast', title: 'Personnage', position: { referencePanel: 'viewport', direction: 'left' }, initialWidth: 290 });
  api.addPanel({ id: 'shape', component: 'shape', title: 'Morphologie', position: { referencePanel: 'cast', direction: 'below' } });
  api.addPanel({ id: 'expression', component: 'expression', title: 'Expression', position: { referencePanel: 'viewport', direction: 'right' }, initialWidth: 300 });
  api.addPanel({ id: 'gaze', component: 'gaze', title: 'Regard et vie', position: { referencePanel: 'expression', direction: 'below' }, initialHeight: 330 });
  api.addPanel({ id: 'hands', component: 'hands', title: 'Mains', position: { referencePanel: 'gaze', direction: 'within' }, inactive: true });
  api.addPanel({ id: 'feet', component: 'feet', title: 'Jambes', position: { referencePanel: 'gaze', direction: 'within' }, inactive: true });
}

export function AvatarApp() {
  const [theme, setTheme] = useState<ResolvedThemeId>(() => resolveThemeForDom(loadThemeFromStorage()));
  const studio = useAvatarStudioState();
  const { dirty, save, undo, redo } = studio.cast;

  useEffect(() => subscribeResolvedTheme(loadThemeFromStorage(), setTheme), []);

  useEffect(() => {
    const press = (event: KeyboardEvent): void => {
      if (!event.ctrlKey && !event.metaKey) return;
      const act = { s: () => void save(), z: event.shiftKey ? redo : undo, y: redo }[event.key.toLowerCase()];
      if (!act) return;
      // Dans un texte, on annule ce qu’on vient d’écrire, pas le personnage.
      if (event.target instanceof HTMLTextAreaElement && event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      act();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [save, undo, redo]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  return (
    <AvatarStudioContext.Provider value={studio}>
      <EditorDock
        resolvedTheme={theme}
        components={components}
        storageKey="tison.avatar.layout.v1"
        requiredPanelIds={Object.keys(components)}
        buildDefaultLayout={buildDefaultLayout}
        header={
          <header className="studio-header">
            <strong>Studio d’avatar</strong>
            <button type="button" onClick={undo}>
              Annuler
            </button>
            <button type="button" onClick={redo}>
              Rétablir
            </button>
            <button type="button" className={dirty ? 'is-on' : ''} disabled={!dirty} onClick={() => void save()}>
              Enregistrer
            </button>
            <span className="studio-status" role="status">
              {studio.status || (dirty ? 'Modifié, pas encore enregistré' : '')}
            </span>
          </header>
        }
      />
    </AvatarStudioContext.Provider>
  );
}
