import { EngineBuilder, GPUManager, type IModelLoaderService } from '@naanouff/w3dts-core';
import { Logger } from '@naanouff/w3dts-logger';
import { createParticleSystem } from '@naanouff/w3dts-particles';
import { installInhabitantLook } from './mocup/blockout/inhabitantLook';
import { ValleyProject } from './mocup/ValleyProject';
import { mountAtelierPanel } from './mocup/atelierPanel';
import { applyCommand, createGame, tickGame } from './game/step';
import { isTargetSelectable, type SelectionTarget } from './gameView/selection';
import { rotateBuildYaw, startBuildDraft, type BuildDraft } from './gameView/buildPlacement';
import { placementTerrain, validateStructurePlacement } from './game/systems/placement';
import { bindGameHudEvents, mountGameHud } from './hud/gameHud';
import { isClickGesture } from './mocup/scene/valleyPick';
import { paintIcons } from './hud/icons';
import {
  loadMockupSettings,
  saveMockupSettings,
  type MockupSettings,
} from './mocup/mockupSettings';
import { WEBGPU_MISSING_MESSAGE, isWebGpuAvailable } from './webgpu';
import './style.css';

const emptyLoader: IModelLoaderService = {
  async load() {
    return null;
  },
};

async function boot(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#viewport');
  const status = document.querySelector<HTMLElement>('#status');
  const atelier = document.querySelector<HTMLElement>('#atelier');
  const debug = document.querySelector<HTMLElement>('#frame-debug');
  if (!canvas || !status || !atelier || !debug) return;

  if (!isWebGpuAvailable()) {
    status.hidden = false;
    status.textContent = WEBGPU_MISSING_MESSAGE;
    canvas.hidden = true;
    atelier.hidden = true;
    debug.hidden = true;
    return;
  }

  const logger = new Logger();
  await GPUManager.initialize(logger);
  const engine = await new EngineBuilder(canvas)
    .setLogger(logger)
    .withModelLoader(emptyLoader)
    .addPreComputeSystemFactory((context) => createParticleSystem({ device: context.device }))
    .build();
  const project = new ValleyProject();
  engine.director.register(project);
  await engine.start('ValleyProject');
  engine.scheduler.prependSystems(project.createNavSystems(engine));
  installInhabitantLook(
    engine.scheduler,
    () => project.isColonyPaused(),
    () => project.colonyPace()
  );
  engine.setInputTarget(canvas);

  let settings = loadMockupSettings(localStorage);
  project.applyMockupSettings(settings);

  const persist = (next: MockupSettings): void => {
    settings = next;
    saveMockupSettings(settings, localStorage);
    panel.sync(settings, project);
  };

  const panel = mountAtelierPanel(project, engine.perfMonitor, {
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
      persist(next);
    },
    onCamera(preset) {
      project.applyCameraPreset(preset);
    },
  });

  panel.sync(settings, project);

  let colony = createGame(Date.now() >>> 0);
  let selected: SelectionTarget | null = null;
  let hovered: SelectionTarget | null = null;
  let draft: BuildDraft | null = null;
  const hud = mountGameHud(
    (command) => {
      colony = applyCommand(colony, command);
    },
    (target) => {
      selected = target;
      project.setSelection(target);
    },
    (kind) => {
      draft = startBuildDraft(kind);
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
    () => draft,
    (next) => {
      draft = next;
    },
    (command) => {
      colony = applyCommand(colony, command);
    }
  );
  bindGameHudEvents((command) => {
    colony = applyCommand(colony, command);
  });
  paintIcons(document);
  hud.sync(colony);
  project.followColony(colony);

  let lastTick = performance.now();
  const follow = (): void => {
    const now = performance.now();
    colony = tickGame(colony, Math.min(0.1, (now - lastTick) / 1000));
    lastTick = now;
    selectionInput.resolveHover();
    if (selected && !isTargetSelectable(colony, selected)) selected = null;
    if (hovered && !isTargetSelectable(colony, hovered)) hovered = null;
    project.setSelection(selected);
    project.setHover(hovered);
    hud.sync(colony, selected);
    if (draft) {
      const check = validateStructurePlacement(colony, placementTerrain(), draft.kind, draft);
      project.setBuildDraft({ ...draft, valid: check.ok });
    } else {
      project.setBuildDraft(null);
    }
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

function bindValleySelection(
  canvas: HTMLCanvasElement,
  colonyOf: () => ReturnType<typeof createGame>,
  project: ValleyProject,
  onSelect: (target: SelectionTarget | null) => void,
  onHover: (target: SelectionTarget | null) => void,
  draftOf: () => BuildDraft | null,
  setDraft: (next: BuildDraft | null) => void,
  colonySetter: (command: { type: 'build'; kind: string; x: number; z: number; yaw: number }) => void
): { resolveHover: () => void } {
  let start: { x: number; y: number } | null = null;
  let hoverPoint: { x: number; y: number } | null = null;
  let hoverDirty = false;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    start = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointerup', (event) => {
    if (event.button !== 0 || !start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (!isClickGesture(dx, dy)) return;
    const click = project.clickPoint(canvas, event);
    const draft = draftOf();
    if (draft) {
      const ground = project.raycastGround(canvas, click);
      if (ground) {
        const next = { ...draft, x: ground.x, z: ground.z };
        const check = validateStructurePlacement(colonyOf(), placementTerrain(), next.kind, next);
        if (check.ok) {
          colonySetter({ type: 'build', kind: next.kind, x: next.x, z: next.z, yaw: next.yaw });
          setDraft(null);
        } else {
          setDraft(next);
        }
      }
      return;
    }
    onSelect(project.pickAt(canvas, colonyOf(), click));
  });
  canvas.addEventListener('pointermove', (event) => {
    const draft = draftOf();
    if (!draft || event.buttons !== 0) return;
    const ground = project.raycastGround(canvas, project.clickPoint(canvas, event));
    if (ground) setDraft({ ...draft, x: ground.x, z: ground.z });
  });
  window.addEventListener('keydown', (event) => {
    const draft = draftOf();
    if (!draft) return;
    if (event.key === 'r' || event.key === 'R') setDraft({ ...draft, yaw: rotateBuildYaw(draft.yaw) });
    if (event.key === 'Escape') setDraft(null);
  });
  canvas.addEventListener('contextmenu', (event) => {
    if (!draftOf()) return;
    event.preventDefault();
    setDraft(null);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.buttons !== 0) return;
    hoverPoint = { x: event.clientX, y: event.clientY };
    hoverDirty = true;
  });
  canvas.addEventListener('pointerleave', () => {
    hoverPoint = null;
    hoverDirty = false;
    onHover(null);
  });

  return {
    resolveHover() {
      if (draftOf() || !hoverDirty || !hoverPoint) return;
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
  status.hidden = false;
  status.textContent = error instanceof Error ? error.message : 'La maquette n’a pas pu démarrer.';
});
