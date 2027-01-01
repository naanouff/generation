import { EditorDock, loadThemeFromStorage, resolveThemeForDom, subscribeResolvedTheme, type ResolvedThemeId } from '@naanouff/w3dts-editor-ui';
import type { DockviewApi } from 'dockview';
import { startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { evaluateSequence } from '../cinematic/evaluate';
import { advancePlayhead } from '../cinematic/playback';
import type { CinematicProject } from '../cinematic/stage/CinematicProject';
import { bootStage } from './bootStage';
import { ActingPanel } from './panels/ActingPanel';
import { ShootingScreen } from './film/ShootingScreen';
import { ExportPanel } from './panels/ExportPanel';
import { DecorPanel } from './panels/DecorPanel';
import { BoardPanel } from './panels/BoardPanel';
import { LibraryPanel } from './panels/LibraryPanel';
import { InspectorPanel } from './panels/InspectorPanel';
import { PhotoPanel } from './panels/PhotoPanel';
import { SoundPanel } from './panels/SoundPanel';
import { TimelinePanel } from './panels/TimelinePanel';
import { ViewportPanel } from './panels/ViewportPanel';
import { WeatherPanel } from './panels/WeatherPanel';
import { loadCatalog, loadSequence, loadSoundFiles } from './sequenceClient';
import { FRAME_ASPECT, StudioContext, useStudioState, type StudioState } from './useStudioState';
import { useStudioKeys } from './useStudioKeys';

const SEQUENCE_ID = new URLSearchParams(location.search).get('sequence') ?? 'intro';
/** Avant de répondre à l’auteur, les panneaux se mettent à l’heure de la lecture : une clé se pose là où elle en est. */
const GESTURES = ['pointerdown', 'click', 'input', 'change', 'keydown', 'drop'] as const;
const PANELS = ['viewport', 'timeline', 'inspector', 'board', 'decor', 'library', 'photo', 'weather', 'acting', 'sounds', 'export'] as const;

const components = {
  viewport: ViewportPanel,
  timeline: TimelinePanel,
  inspector: InspectorPanel,
  board: BoardPanel,
  decor: DecorPanel,
  library: LibraryPanel,
  photo: PhotoPanel,
  weather: WeatherPanel,
  acting: ActingPanel,
  sounds: SoundPanel,
  export: ExportPanel,
};

function buildDefaultLayout(api: DockviewApi): void {
  api.addPanel({ id: 'viewport', component: 'viewport', title: 'Vue' });
  api.addPanel({ id: 'decor', component: 'decor', title: 'Décor', position: { referencePanel: 'viewport', direction: 'left' }, initialWidth: 200 });
  api.addPanel({ id: 'inspector', component: 'inspector', title: 'Inspecteur', position: { referencePanel: 'viewport', direction: 'right' }, initialWidth: 340 });
  api.addPanel({ id: 'photo', component: 'photo', title: 'Directeur photo', inactive: true, position: { referencePanel: 'inspector', direction: 'within' } });
  api.addPanel({ id: 'weather', component: 'weather', title: 'Heure et météo', inactive: true, position: { referencePanel: 'inspector', direction: 'within' } });
  api.addPanel({ id: 'acting', component: 'acting', title: 'Jeu', inactive: true, position: { referencePanel: 'inspector', direction: 'within' } });
  api.addPanel({ id: 'board', component: 'board', title: 'Croquis', position: { referencePanel: 'inspector', direction: 'below' } });
  api.addPanel({ id: 'timeline', component: 'timeline', title: 'Timeline', position: { referencePanel: 'viewport', direction: 'below' }, initialHeight: 360 });
  api.addPanel({ id: 'library', component: 'library', title: 'Ressources', inactive: true, position: { referencePanel: 'timeline', direction: 'within' } });
  api.addPanel({ id: 'sounds', component: 'sounds', title: 'Sons', inactive: true, position: { referencePanel: 'board', direction: 'within' } });
  api.addPanel({ id: 'export', component: 'export', title: 'Exporter', inactive: true, position: { referencePanel: 'board', direction: 'within' } });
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
    const { open, setCatalog, setSoundFiles, setStatus } = latest.current;
    loadSequence(SEQUENCE_ID)
      .then((sequence) => !cancelled && open(sequence))
      .catch((error: unknown) => setStatus(String(error instanceof Error ? error.message : error)));
    loadCatalog()
      .then((catalog) => !cancelled && setCatalog(catalog))
      .catch((error: unknown) => console.error(error));
    loadSoundFiles()
      .then((files) => !cancelled && setSoundFiles(files))
      .catch((error: unknown) => console.error(error));
    bootStage(canvas, (share) => setStatus(`Chargement des modèles… ${Math.round(share * 100)} %`))
      .then((booted) => {
        if (cancelled) return;
        booted.onPropFailure((message) => latest.current.setStatus(message));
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
    let told: number | null = null;
    const tick = (now: number): void => {
      const current = latest.current;
      // Le son n’attend pas : après une saccade, l’image le rattrape.
      const elapsed = Math.min(current.sounds.sounding() ? 1 : 0.1, (now - last) / 1000);
      last = now;
      handle = requestAnimationFrame(tick);
      if (current.shooting) return;
      let { frame } = current;
      if (current.sequence && current.shown && current.playing) {
        const next = advancePlayhead(current.sequence, current.clock.now(), elapsed, current.loopShot);
        current.clock.move(next.time);
        frame = evaluateSequence(current.shown, next.time);
        if (!next.playing) current.setPlaying(false);
        // Au changement de plan, les panneaux se redessinent par petits bouts, sans retenir l’image.
        else if (frame.shotIndex !== told) startTransition(current.catchUp);
        told = frame.shotIndex;
      }
      current.sounds.follow(current.spans, current.clock.now(), current.playing);
      if (frame && current.project?.isReady()) {
        current.project.showFrame(frame, {
          mode: current.mode,
          aspect: FRAME_ASPECT,
          sets: current.shownSets ?? {},
          hidden: current.hidden,
          hovered: current.playing ? null : current.hovered,
          raw: current.raw,
          paintedCostumes: current.paintedCostumes,
          gizmo: current.placing === null,
          outlined: current.playing ? null : (current.prop?.id ?? null),
        });
      }
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, []);

  useEffect(() => {
    const catchUp = (): void => {
      if (latest.current.playing) flushSync(latest.current.catchUp);
    };
    for (const gesture of GESTURES) window.addEventListener(gesture, catchUp, { capture: true });
    return () => {
      for (const gesture of GESTURES) window.removeEventListener(gesture, catchUp, { capture: true });
    };
  }, []);

  // Une page cachée ne dessine plus : ses sons continueraient seuls.
  useEffect(() => {
    const onHide = (): void => {
      if (document.hidden) latest.current.sounds.hush();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  useStudioKeys(studio);

  useEffect(() => {
    if (!studio.dirty) return;
    const warn = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [studio.dirty]);

  const title = studio.sequence ? `${studio.sequence.id}${studio.dirty ? ' •' : ''}` : '…';
  return (
    <StudioContext.Provider value={studio}>
      <ShootingScreen />
      <EditorDock
        resolvedTheme={theme}
        components={components}
        storageKey="tison.studio.layout.v9"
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
