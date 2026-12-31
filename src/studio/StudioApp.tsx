import { EditorDock, loadThemeFromStorage, resolveThemeForDom, subscribeResolvedTheme, type ResolvedThemeId } from '@naanouff/w3dts-editor-ui';
import type { DockviewApi } from 'dockview';
import { useEffect, useMemo, useRef, useState } from 'react';
import { advancePlayhead } from '../cinematic/playback';
import type { CinematicProject } from '../cinematic/stage/CinematicProject';
import { bootStage } from './bootStage';
import { BoardPanel } from './panels/BoardPanel';
import { InspectorPanel } from './panels/InspectorPanel';
import { TimelinePanel } from './panels/TimelinePanel';
import { ViewportPanel } from './panels/ViewportPanel';
import { loadSequence } from './sequenceClient';
import { StudioContext, useStudioState, type StudioState } from './useStudioState';
import { useStudioKeys } from './useStudioKeys';

const SEQUENCE_ID = new URLSearchParams(location.search).get('sequence') ?? 'intro';
const PANELS = ['viewport', 'timeline', 'inspector', 'board'] as const;
/** Le cadre des cinématiques : l’aspect de la trajectoire dessinée en vue libre. */
const FRAME_ASPECT = 16 / 9;

const components = {
  viewport: ViewportPanel,
  timeline: TimelinePanel,
  inspector: InspectorPanel,
  board: BoardPanel,
};

function buildDefaultLayout(api: DockviewApi): void {
  api.addPanel({ id: 'viewport', component: 'viewport', title: 'Vue' });
  api.addPanel({ id: 'inspector', component: 'inspector', title: 'Inspecteur', position: { referencePanel: 'viewport', direction: 'right' }, initialWidth: 340 });
  api.addPanel({ id: 'board', component: 'board', title: 'Croquis', position: { referencePanel: 'inspector', direction: 'below' } });
  api.addPanel({ id: 'timeline', component: 'timeline', title: 'Timeline', position: { referencePanel: 'viewport', direction: 'below' }, initialHeight: 220 });
}

export function StudioApp() {
  const canvas = useMemo(() => document.createElement('canvas'), []);
  const [project, setProject] = useState<CinematicProject | null>(null);
  const [theme, setTheme] = useState<ResolvedThemeId>(() => resolveThemeForDom(loadThemeFromStorage()));
  const state = useStudioState(project);
  const studio: StudioState = useMemo(() => ({ ...state, canvas }), [state, canvas]);
  const latest = useRef(studio);
  latest.current = studio;

  useEffect(() => subscribeResolvedTheme(loadThemeFromStorage(), setTheme), []);

  useEffect(() => {
    let cancelled = false;
    const { open, setStatus } = latest.current;
    loadSequence(SEQUENCE_ID)
      .then((sequence) => !cancelled && open(sequence))
      .catch((error: unknown) => setStatus(String(error instanceof Error ? error.message : error)));
    bootStage(canvas, (share) => setStatus(`Chargement des modèles… ${Math.round(share * 100)} %`))
      .then((booted) => {
        if (cancelled) return;
        setProject(booted);
        setStatus('Prêt');
      })
      .catch((error: unknown) => setStatus(String(error instanceof Error ? error.message : error)));
    return () => {
      cancelled = true;
    };
  }, [canvas]);

  useEffect(() => {
    let last = performance.now();
    let handle = 0;
    const tick = (now: number): void => {
      const elapsed = Math.min(0.1, (now - last) / 1000);
      last = now;
      const current = latest.current;
      if (current.sequence && current.playing) {
        const next = advancePlayhead(current.sequence, current.time, elapsed, current.loopShot);
        current.setTime(next.time);
        if (!next.playing) current.setPlaying(false);
      }
      if (current.frame && current.project?.isReady()) {
        current.project.showFrame(current.frame, { mode: current.mode, playing: current.playing, aspect: FRAME_ASPECT });
      }
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, []);

  useStudioKeys(studio);

  const title = studio.sequence ? `${studio.sequence.id}${studio.dirty ? ' •' : ''}` : '…';
  return (
    <StudioContext.Provider value={studio}>
      <EditorDock
        resolvedTheme={theme}
        components={components}
        storageKey="tison.studio.layout.v1"
        requiredPanelIds={PANELS}
        buildDefaultLayout={buildDefaultLayout}
        header={
          <header className="studio-header">
            <strong>Studio de cut scenes</strong>
            <span>{title}</span>
            <span className="studio-status" role="status">
              {studio.status}
            </span>
          </header>
        }
      />
    </StudioContext.Provider>
  );
}
