import { EngineBuilder, GPUManager, type IModelLoaderService } from '@naanouff/w3dts-core';
import { Logger } from '@naanouff/w3dts-logger';
import { createParticleSystem } from '@naanouff/w3dts-particles';
import { installInhabitantLook } from './mocup/blockout/inhabitantLook';
import { ValleyProject } from './mocup/ValleyProject';
import { mountAtelierPanel } from './mocup/atelierPanel';
import { scriptMemory, type FrameSource } from './mocup/frameDebug';
import { trackGpuMemory } from './mocup/gpuMemory';
import type { Colony } from './game/colony';
import { createGame, dispatchCommand, openColony, stepGame, type GameCommand } from './game/step';
import { createJournal } from './gameView/journal';
import { eraseGame, hasBegun, readGame, resumeColony, writeGame } from './gameView/savedGame';
import { newsOf } from './gameView/news';
import { colonyView } from './gameView/colonyView';
import { selectAgentMarks } from './gameView/agentMarks';
import { isTargetSelectable, type SelectionTarget } from './gameView/selection';
import { draftCheck } from './gameView/placementLabels';
import { createDraftController, type BuildCommand } from './gameView/draftController';
import { structureDef } from './game/model/structures';
import { placementTerrain, validateStructurePlacement } from './game/systems/placement';
import { paintAgentMarks } from './hud/agentMarksHud';
import { bindGameHudEvents, mountGameHud } from './hud/gameHud';
import { mountNewsCard } from './hud/newsCard';
import { mountStatsPanel } from './hud/statsPanel';
import { mountJournalPanel } from './hud/journalPanel';
import { mountLoadingScreen } from './hud/loadingScreen';
import { askResume } from './hud/resumeChoice';
import { mountTooltip } from './hud/tooltip';
import { paintIcons } from './hud/icons';
import { prefetchCampModels } from './mocup/blockout/modelPrefetch';
import { createWarmup, type Warmup } from './mocup/warmup';
import {
  loadMockupSettings,
  saveMockupSettings,
  type MockupSettings,
} from './mocup/mockupSettings';
import { paintVersion } from './version';
import { WEBGPU_MISSING_MESSAGE, isWebGpuAvailable } from './webgpu';

const emptyLoader: IModelLoaderService = {
  async load() {
    return null;
  },
};

/** Les modèles font l’essentiel de l’attente ; le reste est la mise en place de la vallée. */
const MODELS_SHARE = 0.7;
const SCENE_SHARE = 0.9;

async function boot(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#viewport');
  const status = document.querySelector<HTMLElement>('#status');
  const debug = document.querySelector<HTMLElement>('#frame-debug');
  if (!canvas || !status || !debug) return;
  paintVersion(document, __APP_VERSION__, __APP_BUILD__);

  if (!isWebGpuAvailable()) {
    document.querySelector<HTMLElement>('#loading')?.setAttribute('hidden', '');
    status.hidden = false;
    status.textContent = WEBGPU_MISSING_MESSAGE;
    canvas.hidden = true;
    debug.hidden = true;
    return;
  }

  const loading = mountLoadingScreen();
  // La question se pose pendant le chargement : la vallée se prépare derrière elle.
  const saved = readGame(localStorage);
  let colony = saved.status === 'ready' ? resumeColony(saved.colony) : openColony(Date.now() >>> 0);
  let journal = createJournal(colony, saved.status === 'ready' ? saved.journal : undefined);
  let choosing = saved.status !== 'none';
  let abandoned = false;
  askResume(saved, (answer) => {
    choosing = false;
    abandoned = answer === 'new';
  });
  const modelsReady = prefetchCampModels((share) => loading.progress(share * MODELS_SHARE));
  // Une panne de réseau se signale plus bas, à l’attente des modèles.
  modelsReady.catch(() => undefined);

  const logger = new Logger();
  await GPUManager.initialize(logger);
  const gpuMemory = trackGpuMemory(GPUManager.instance.device);
  const engine = await new EngineBuilder(canvas)
    .setLogger(logger)
    .withModelLoader(emptyLoader)
    .addPreComputeSystemFactory((context) => createParticleSystem({ device: context.device }))
    .build();
  const project = new ValleyProject();
  engine.director.register(project);
  await modelsReady;
  await engine.start('ValleyProject');
  engine.scheduler.prependSystems(project.createNavSystems(engine));
  installInhabitantLook(
    engine.scheduler,
    () => project.isColonyPaused(),
    () => project.colonyPace(),
    () => project.hasGuest()
  );
  engine.setInputTarget(canvas);

  let settings = loadMockupSettings(localStorage);
  project.applyMockupSettings(settings);

  const persist = (next: MockupSettings): void => {
    settings = next;
    saveMockupSettings(settings, localStorage);
    panel.sync(settings, project);
  };

  const journalPanel = mountJournalPanel(localStorage, () => {
    statsPanel.setOpen(false);
    if (settings.panelOpen) persist({ ...settings, panelOpen: false });
  });

  const statsPanel = mountStatsPanel(() => {
    journalPanel.setOpen(false);
    if (settings.panelOpen) persist({ ...settings, panelOpen: false });
  });

  const monitor = engine.perfMonitor;
  const frameSource: FrameSource = {
    getFPS: () => monitor.getFPS(),
    getFrameTime: () => monitor.getFrameTime(),
    getDrawCalls: () => monitor.getDrawCalls(),
    scriptBytes: scriptMemory,
    gpuBytes: () => gpuMemory.bytes(),
  };
  const panel = mountAtelierPanel(project, frameSource, {
    onChange(patch) {
      const next = { ...settings, ...patch };
      if (patch.lightMode) project.setLightMode(patch.lightMode);
      if (patch.skyHour !== undefined) project.setSkyHour(patch.skyHour);
      if (patch.cyclePaused !== undefined && patch.lightMode === undefined && patch.skyHour === undefined) {
        project.setCyclePaused(patch.cyclePaused);
      }
      if (patch.grassVisible !== undefined) project.setGrassVisible(patch.grassVisible);
      if (patch.grassDensity !== undefined) project.setGrassDensity(patch.grassDensity);
      if (patch.grassDrawDistance !== undefined) project.setGrassDrawDistance(patch.grassDrawDistance);
      if (patch.grassWind !== undefined) project.setGrassWind(patch.grassWind);
      if (patch.shadows !== undefined) project.setShadows(patch.shadows);
      if (patch.hbao !== undefined) project.setHbao(patch.hbao);
      if (patch.depthOfField !== undefined) project.setDepthOfField(patch.depthOfField);
      if (patch.motionBlur !== undefined) project.setMotionBlur(patch.motionBlur);
      if (patch.weather !== undefined) project.setWeather(patch.weather);
      if (
        patch.navMeshVisible !== undefined ||
        patch.agentVisionVisible !== undefined ||
        patch.agentWaypointsVisible !== undefined ||
        patch.agentFootprintVisible !== undefined
      ) {
        project.setNavDebug({
          navMeshVisible: next.navMeshVisible,
          agentVisionVisible: next.agentVisionVisible,
          agentWaypointsVisible: next.agentWaypointsVisible,
          agentFootprintVisible: next.agentFootprintVisible,
        });
      }
      if (patch.panelOpen) {
        journalPanel.setOpen(false);
        statsPanel.setOpen(false);
      }
      persist(next);
    },
    onCamera(preset) {
      project.applyCameraPreset(preset);
    },
  });

  panel.sync(settings, project);

  loading.progress(SCENE_SHARE);

  const news = mountNewsCard((place) => project.lookAt(place));
  let warmup: Warmup | null = createWarmup();
  const startOver = (fresh: Colony): void => {
    colony = fresh;
    journal = createJournal(colony);
    project.freshenGround();
    news.clear();
    warmup = createWarmup();
    loading.show();
  };
  if (saved.status === 'ready') {
    journalPanel.resume(journal);
    if (saved.trails) project.restoreGroundTrails(saved.trails);
  }
  let warnedUnsaved = false;
  const keepGame = (): void => {
    // Tant que le joueur n’a pas choisi, la partie enregistrée reste la sienne.
    if (choosing || abandoned) return;
    if (colony.outcome !== 'playing') return eraseGame(localStorage);
    if (!hasBegun(colony, journal) || writeGame(localStorage, colony, journal, project.groundTrails()) || warnedUnsaved) return;
    warnedUnsaved = true;
    journal.warn(colony, 'Ce navigateur refuse d’enregistrer la partie : elle sera perdue à la fermeture');
  };
  const dispatch = (command: GameCommand): void => {
    if (warmup) return;
    const before = colony;
    colony = dispatchCommand(before, command).colony;
    if (command.type === 'restart') {
      startOver(colony);
    } else journal.recordCommand(command, before, colony);
  };
  let selected: SelectionTarget | null = null;
  let hovered: SelectionTarget | null = null;
  const draftInput = createDraftController();
  const applyBuild = (command: BuildCommand | null): void => {
    if (command) dispatch(command);
  };
  const hud = mountGameHud(
    (command) => {
      dispatch(command);
      if (command.type === 'cancelSite') selected = null;
    },
    (target) => {
      selected = target;
      project.setSelection(target);
    },
    (kind) => {
      // Un champ prend la place de sa terre : rien à placer.
      if (structureDef(kind)?.constructible?.on) dispatch({ type: 'build', kind });
      else draftInput.toggleKind(kind);
    },
    () => {
      draftInput.cancel();
    },
    () => {
      const draft = draftInput.draft();
      if (!draft) return;
      const check = validateStructurePlacement(colony, placementTerrain(), draft.kind, draft);
      applyBuild(draftInput.confirm(check.ok));
    }
  );
  const selectionInput = bindValleySelection(
    canvas,
    () => colony,
    project,
    (target) => {
      selected = target;
      project.setSelection(target);
    },
    (target) => {
      hovered = target;
      project.setHover(target);
    },
    draftInput,
    applyBuild
  );
  bindGameHudEvents(dispatch);
  // Fermer l’onglet, changer d’application ou recharger : la partie se range à chaque fois.
  window.addEventListener('pagehide', keepGame);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') keepGame();
  });
  paintIcons(document);
  mountTooltip();
  hud.sync(colony);
  project.followColony(colony);

  let lastTick = performance.now();
  const follow = (): void => {
    const now = performance.now();
    if (project.hasGuest()) {
      // Une cut scene tient la vallée : le temps de la partie attend.
      lastTick = now;
      requestAnimationFrame(follow);
      return;
    }
    if (abandoned) {
      abandoned = false;
      eraseGame(localStorage);
      if (saved.status === 'ready') startOver(openColony(Date.now() >>> 0));
    }
    if (warmup) {
      const seconds = (now - lastTick) / 1000;
      lastTick = now;
      // Derrière le rideau la scène tourne sans que la partie avance : chacun y prend sa pose avant la pause.
      project.followColony({ ...colony, paused: false });
      if (!choosing && warmup.tick(project.isSceneSettled(), seconds)) {
        warmup = null;
        loading.hide();
      }
      requestAnimationFrame(follow);
      return;
    }
    const step = stepGame(colony, Math.min(0.1, (now - lastTick) / 1000));
    journal.recordStep(colony, step.colony, step.events);
    colony = step.colony;
    if (colony.outcome === 'playing') news.tell(newsOf(colony, step.events, journal.days));
    else news.clear();
    if (step.events.some((event) => event.type === 'daySettled')) keepGame();
    lastTick = now;
    selectionInput.resolveHover();
    if (selected && !isTargetSelectable(colony, selected)) selected = null;
    if (hovered && !isTargetSelectable(colony, hovered)) hovered = null;
    project.setSelection(selected);
    project.setHover(hovered);
    const draft = draftInput.draft();
    project.setCameraOrbitLocked(draftInput.dragging() !== null);
    const draftView = draft
      ? {
          ...draft,
          ...draftCheck(validateStructurePlacement(colony, placementTerrain(), draft.kind, draft)),
        }
      : null;
    project.setBuildDraft(draftView);
    const bounds = canvas.getBoundingClientRect();
    const projected = project.projectDraftAnchor(canvas);
    const anchor = projected ? { x: projected.x + bounds.left, y: projected.y + bounds.top } : null;
    // Avant que le HUD n’écrive dans la page : lire les tailles après lui referait toute la mise en page.
    paintColonyAgentMarks(canvas, bounds, colony, selected, hovered, project);
    hud.sync(colony, selected, draftView, anchor);
    journalPanel.sync(journal, colony);
    statsPanel.sync(journal, colony);
    project.followColony(colony);

    const clock = project.getSkyClock();
    settings = {
      ...settings,
      lightMode: clock.mode,
      cyclePaused: clock.paused,
      skyHour: clock.hour,
    };
    panel.sync(settings, project);
    panel.tickDebug();
    requestAnimationFrame(follow);
  };
  follow();
}

function paintColonyAgentMarks(
  canvas: HTMLCanvasElement,
  bounds: DOMRect,
  colony: ReturnType<typeof createGame>,
  selected: SelectionTarget | null,
  hovered: SelectionTarget | null,
  project: ValleyProject
): void {
  const root = document.querySelector<HTMLElement>('#hud-agent-marks');
  if (!root) return;
  const projected = project.projectAgentMarkAnchors(canvas, colony);
  const anchors = new Map<string, { x: number; y: number } | null>();
  for (const [id, point] of projected) {
    anchors.set(id, point ? { x: point.x + bounds.left, y: point.y + bounds.top } : null);
  }
  const view = colonyView(colony);
  const shown = project.shownAgents();
  const marks = selectAgentMarks(
    colony.people.map((person, index) => ({
      id: person.id,
      name: person.name,
      shown: shown[index] ?? false,
      view: view.people[index]!,
    })),
    hovered,
    selected
  );
  paintAgentMarks(root, marks, anchors);
}

function bindValleySelection(
  canvas: HTMLCanvasElement,
  colonyOf: () => ReturnType<typeof createGame>,
  project: ValleyProject,
  onSelect: (target: SelectionTarget | null) => void,
  onHover: (target: SelectionTarget | null) => void,
  draftInput: ReturnType<typeof createDraftController>,
  applyBuild: (command: BuildCommand | null) => void
): { resolveHover: () => void } {
  let start: { x: number; y: number } | null = null;
  let hoverPoint: { x: number; y: number } | null = null;
  let hoverDirty = false;
  const groundOf = (event: PointerEvent): { x: number; z: number } | null =>
    project.raycastGround(canvas, project.clickPoint(canvas, event));
  const draftPlaneOf = (
    event: PointerEvent,
    draft: NonNullable<ReturnType<typeof draftInput.draft>>
  ): { x: number; z: number } | null =>
    project.raycastDraftPlane(canvas, draft, project.clickPoint(canvas, event));

  const releaseDrag = (pointerId?: number): void => {
    project.setCameraOrbitLocked(false);
    if (pointerId !== undefined && canvas.hasPointerCapture(pointerId)) {
      canvas.releasePointerCapture(pointerId);
    }
  };

  window.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0 || event.target !== canvas) return;
      start = { x: event.clientX, y: event.clientY };
      const draft = draftInput.draft();
      const hitPoint = draft?.pinned
        ? (draftPlaneOf(event, draft) ?? groundOf(event))
        : groundOf(event);
      let result = draftInput.pointerDown(hitPoint);
      if (
        !result.capture &&
        draft?.pinned &&
        project.hitDraftBody(canvas, draft, project.clickPoint(canvas, event))
      ) {
        result = draftInput.pointerDown({ x: draft.x, z: draft.z });
      }
      if (!result.capture) return;
      project.setCameraOrbitLocked(true);
      event.preventDefault();
      event.stopImmediatePropagation();
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic DOM pointer events may not carry an active OS pointer id.
      }
    },
    true
  );
  window.addEventListener(
    'mousedown',
    (event) => {
      if (event.button !== 0 || !draftInput.dragging()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true
  );
  window.addEventListener(
    'touchstart',
    (event) => {
      if (!draftInput.dragging()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { capture: true, passive: false }
  );
  window.addEventListener('pointerup', (event) => {
    if (event.button !== 0 || !start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    releaseDrag(event.pointerId);
    if (draftInput.draft()) {
      const result = draftInput.pointerUp(groundOf(event), dx, dy);
      applyBuild(result.command);
      return;
    }
    if (event.target !== canvas || Math.hypot(dx, dy) > 6) return;
    onSelect(project.pickAt(canvas, colonyOf(), project.clickPoint(canvas, event)));
  });
  window.addEventListener('pointercancel', (event) => {
    start = null;
    draftInput.pointerUp(null, 99, 99);
    releaseDrag(event.pointerId);
  });
  window.addEventListener('blur', () => {
    start = null;
    draftInput.pointerUp(null, 99, 99);
    releaseDrag();
  });
  window.addEventListener('pointermove', (event) => {
    const draft = draftInput.draft();
    if (draft) {
      if (!draft.pinned && event.buttons !== 0) return;
      const point =
        draftInput.dragging() === 'rotate'
          ? (draftPlaneOf(event, draft) ?? groundOf(event))
          : groundOf(event);
      draftInput.pointerMove(point);
      return;
    }
    if (event.target !== canvas || event.buttons !== 0) return;
    hoverPoint = { x: event.clientX, y: event.clientY };
    hoverDirty = true;
  });
  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement) return;
    const draft = draftInput.draft();
    const valid = draft
      ? validateStructurePlacement(colonyOf(), placementTerrain(), draft.kind, draft).ok
      : false;
    if (event.key === 'Escape' || ((event.key === 'r' || event.key === 'R' || event.key === 'Enter') && draft)) {
      event.preventDefault();
    }
    const result = draftInput.key(event.key, valid);
    applyBuild(result.command);
    if (result.deselect) onSelect(null);
  });
  canvas.addEventListener('contextmenu', (event) => {
    if (!draftInput.draft()) return;
    event.preventDefault();
    draftInput.cancel();
  });
  canvas.addEventListener('pointerleave', () => {
    hoverPoint = null;
    hoverDirty = false;
    onHover(null);
  });

  return {
    resolveHover() {
      if (draftInput.draft() || !hoverDirty || !hoverPoint) return;
      hoverDirty = false;
      const bounds = canvas.getBoundingClientRect();
      onHover(
        project.pickAt(canvas, colonyOf(), {
          x: hoverPoint.x - bounds.left,
          y: hoverPoint.y - bounds.top,
        })
      );
    },
  };
}

void boot().catch((error: unknown) => {
  const status = document.querySelector<HTMLElement>('#status');
  if (!status) return;
  document.querySelector<HTMLElement>('#loading')?.setAttribute('hidden', '');
  status.hidden = false;
  status.textContent = error instanceof Error ? error.message : 'La maquette n’a pas pu démarrer.';
});
