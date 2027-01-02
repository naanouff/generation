import {
  createDecalOutput,
  createDecalSystem,
  LitAbstractProject,
  type DecalSystemOutput,
  Scene,
  type Engine,
  type ProjectLoadParams,
  type System,
} from '@naanouff/w3dts-core';
import { prepareParticleEmitters } from './blockout/particleEmitters';
import { clearGroundWear, groundWearText, resetGroundWear, restoreGroundWear } from './blockout/groundWear';
import { resetValleyPathMask } from './blockout/groundWearGpu';
import { resetMaterialCache } from './blockout/materials';
import { resetUploadedPropCache } from './blockout/propModels';
import type { GrassLodHandle } from './blockout/grassField';
import type { CameraPreset } from './camera';
import { createChangeGate } from '../changeGate';
import type { Colony } from '../game/colony';
import { colonyView, type ColonyView } from '../gameView/colonyView';
import { heatZoneOf } from '../gameView/heatZone';
import type { SelectionTarget } from '../gameView/selection';
import type { Ear, Strike } from '../impacts/workSounds';
import {
  draftAnchorHeight,
  draftHelperRadius,
  type BuildDraft,
} from '../gameView/buildPlacement';
import {
  applySkyClockMode,
  createSkyClock,
  type LightMode,
  type SkyClock,
  type TimeOfDay,
} from './lighting';
import { DEFAULT_MOCKUP_SETTINGS, type MockupSettings } from './mockupSettings';
import { createSeasonScene, syncSeasonScene } from './scene/seasonScene';
import { VALLEY_IDLE_GRAPH_PATH, VALLEY_LIT_GRAPH_PATH } from './renderGraph';
import type { WeatherMode } from './weather';
import {
  createValleyNavSystems,
  setValleyNavDebug,
  type ValleyNavRuntime,
} from './navRuntime';
import type { NavDebugFlags } from './navDebug';
import { followColonyScene } from './scene/colonySceneAdapter';
import { projectColonyAgentMarks } from './scene/agentMarkAnchor';
import { createHeatZoneOverlay, syncHeatZoneOverlay } from './scene/heatZoneOverlay';
import { syncSelectionOutlines } from './scene/selectionOutline';
import {
  cameraViewProjection,
  canvasClickPoint,
  isClickInsideDraftBody,
  pickValleyTarget,
  projectWorldToScreen,
  raycastHorizontalPlane,
  raycastValleyTerrain,
  type ScreenPoint,
} from './scene/valleyPick';
import { landRingOf } from '../gameView/landRing';
import { syncLandStakes } from './scene/landStakes';
import { createRoadFolk } from '../gameView/roadFolk';
import { syncSeedSack } from './scene/seedSack';
import { syncSownField } from './scene/sownField';
import { draftHelperGroundY } from './blockout/draftHelper';
import { sampleValleyHeight } from './blockout/valleyHeight';
import { loadValleyShaderGraphs } from './scene/shaderGraphs';
import {
  bindCameraKeys,
  configureValleyCamera,
  createCameraGuide,
  aimValleyCamera,
  guideValleyCamera,
  shownCameraDistance,
  setValleyCameraOrbitLocked,
  syncValleyGrassLod,
} from './scene/valleyCamera';
import {
  AMBIENT_SKY,
  applyAmbientSky,
  applyFoliageWind,
  applyReadableSun,
  applyValleyLighting,
  followFireLight,
  applyValleyRenderSettings,
  applyValleySkyHour,
  applyValleyWeather,
  createValleyEnvironment,
  initializeValleyRenderer,
  setValleyCyclePaused,
  syncOptionalPasses,
  setValleyEnvironmentWeather,
  settleValleyWeather,
  skyParts,
  setValleyLightMode,
  setValleySkyHour,
  spawnValleyLights,
  tickValleyEnvironment,
  valleyTimeOfDay,
  type ValleyEnvironment,
} from './scene/valleyEnvironment';
import { createValleyLens, syncValleyLens } from './scene/valleyLens';
import { prefetchModels } from './blockout/modelPrefetch';
import { INHABITANT_BODIES, type InhabitantBody } from './layout';
import { buildValleyWorld, type ValleySceneHandles } from './scene/valleyWorldBuilder';

/** Ce qui s’installe un temps dans la vallée, comme une cut scene : prévenu après chaque image préparée. */
export type ValleyGuest = { update: () => void };

/** Ce qu’un invité de la vallée peut toucher. */
export type ValleyGrounds = {
  params: ProjectLoadParams;
  engine: Engine;
  env: ValleyEnvironment;
  handles: ValleySceneHandles;
};

export class ValleyProject extends LitAbstractProject {
  public readonly skipDefaultEditorLight = true;
  public readonly skipDefaultGameCamera = true;

  private settings: MockupSettings = { ...DEFAULT_MOCKUP_SETTINGS };
  protected env: ValleyEnvironment = createValleyEnvironment(this.settings);
  private cameraGuided = true;
  private cameraParams: ProjectLoadParams | null = null;
  private cameraGuide = createCameraGuide();
  private readonly lens = createValleyLens();
  private readonly cameraKeys = typeof window === 'undefined' ? null : bindCameraKeys(window);
  protected grassLod: GrassLodHandle | null = null;
  private guest: ValleyGuest | null = null;
  private navRuntime: ValleyNavRuntime | null = null;
  protected scene: ValleySceneHandles | null = null;
  private indoor = new Map<string, boolean>();
  private readonly roadFolk = createRoadFolk();
  private selected: SelectionTarget | null = null;
  private hovered: SelectionTarget | null = null;
  private worked: Colony | null = null;
  private onStrike: (strike: Strike, ear: Ear) => void = () => undefined;
  private presentedVisible: boolean[] = [];
  private draft: (BuildDraft & { valid: boolean }) | null = null;
  private decalOutput: DecalSystemOutput | null = null;
  private season = createSeasonScene();
  private readonly skyGate = createChangeGate();
  private followed: { colony: Colony; view: ColonyView } | null = null;
  private readonly heatZone = createHeatZoneOverlay();

  private firstBodies: readonly InhabitantBody[] = INHABITANT_BODIES;

  constructor() {
    super('ValleyProject');
  }

  /** À dire avant le démarrage : les corps de la partie. Les autres arrivent avec `loadLate`. */
  public expectBodies(bodies: readonly InhabitantBody[]): void {
    this.firstBodies = bodies;
  }

  /** Une fois la partie à l’écran, prépare en fond ce qu’elle montrera plus tard : une naissance ou un chantier n’attend plus. */
  public async loadLate(urls: readonly string[], rest: () => Promise<void>): Promise<void> {
    if (!this.scene) return;
    await prefetchModels(urls);
    for (const body of INHABITANT_BODIES) {
      await rest();
      await this.scene.inhabitantBodies.prepare(body);
    }
    await rest();
    await this.scene.campGhost.loadAll();
  }

  public applyMockupSettings(settings: MockupSettings): void {
    // En partie, le temps qu’il fait vient de la colonie, pas des réglages.
    this.settings = this.env.gameOwnsClock ? { ...settings, weather: this.settings.weather } : settings;
    this.env.settings = this.settings;
    if (!this.env.gameOwnsClock) settleValleyWeather(this.env);
    this.env.clock = clockFromSettings(settings);
    applyValleyLighting(this.env);
    this.applyGrassSettings();
    applyValleyRenderSettings(this.env);
    applyValleyWeather(this.env);
    this.applyNavDebug();
    if (this.env.engine) {
      this.setSkyboxPassSource(this.env.engine, 'procedural');
      this.updateTime(this.env.clock.hour);
    }
  }

  public setLightMode(mode: LightMode): void {
    setValleyLightMode(this.env, mode);
    this.settings = this.env.settings;
    this.syncHour();
  }

  public setSkyHour(hour: number): void {
    setValleySkyHour(this.env, hour);
    this.settings = this.env.settings;
    this.syncHour();
  }

  public setCyclePaused(paused: boolean): void {
    setValleyCyclePaused(this.env, paused);
    this.settings = this.env.settings;
  }

  public setTimeOfDay(time: TimeOfDay): void {
    this.setLightMode(time);
  }

  public getTimeOfDay(): TimeOfDay {
    return valleyTimeOfDay(this.env);
  }

  public getSkyClock(): SkyClock {
    return this.env.clock;
  }

  public setGrassVisible(visible: boolean): void {
    this.settings = { ...this.settings, grassVisible: visible };
    this.env.settings = this.settings;
    this.grassLod?.setVisible(visible);
  }

  public setGrassDensity(density: number): void {
    this.settings = { ...this.settings, grassDensity: density };
    this.env.settings = this.settings;
    this.grassLod?.setDensity(density);
  }

  public setGrassDrawDistance(distance: number): void {
    this.settings = { ...this.settings, grassDrawDistance: distance };
    this.env.settings = this.settings;
    this.grassLod?.setDrawDistance(distance);
  }

  public setGrassWind(enabled: boolean): void {
    this.settings = { ...this.settings, grassWind: enabled };
    this.env.settings = this.settings;
    this.grassLod?.setWind(enabled);
    applyFoliageWind(this.env, enabled);
  }

  public setShadows(enabled: boolean): void {
    this.settings = { ...this.settings, shadows: enabled };
    this.env.settings = this.settings;
    applyValleyRenderSettings(this.env);
  }

  public setHbao(enabled: boolean): void {
    this.settings = { ...this.settings, hbao: enabled };
    this.env.settings = this.settings;
    applyValleyRenderSettings(this.env);
  }

  public setDepthOfField(enabled: boolean): void {
    this.settings = { ...this.settings, depthOfField: enabled };
    this.env.settings = this.settings;
  }

  public setMotionBlur(enabled: boolean): void {
    this.settings = { ...this.settings, motionBlur: enabled };
    this.env.settings = this.settings;
  }

  public setWeather(weather: WeatherMode): void {
    setValleyEnvironmentWeather(this.env, weather);
    this.settings = this.env.settings;
    if (this.env.engine) applyValleySkyHour(this.env, this.env.clock.hour);
  }

  public applyCameraPreset(preset: CameraPreset): void {
    this.cameraGuide = createCameraGuide();
    configureValleyCamera(this.cameraParams, preset);
    syncValleyGrassLod(this.env.engine, this.grassLod, this.cameraGuide);
  }

  public createNavSystems(engine: Engine): System[] {
    if (!this.navRuntime) return [];
    return createValleyNavSystems(this.navRuntime, engine, this.env.resourceManager, {
      grassLod: this.grassLod,
      meadowScatter: this.scene?.meadowScatter ?? null,
    });
  }

  /** La scène ne reviendra pas : son calcul des chemins s’arrête avec elle. */
  public stopNav(): void {
    this.navRuntime?.planner?.stop?.();
  }

  /** Vrai quand tout ce que la colonie demande est chargé et posé. */
  public isSceneSettled(): boolean {
    if (!this.scene) return false;
    const { resourceNodes, dynamicStructures } = this.scene;
    return resourceNodes.appliedSignature !== '' && resourceNodes.pendingSyncs === 0 && dynamicStructures.inFlight.size === 0;
  }

  /** Les chemins tracés par les pas, à ranger avec la partie. */
  public groundTrails(): string {
    return groundWearText();
  }

  public restoreGroundTrails(trails: string): void {
    restoreGroundWear(trails);
  }

  /** Une nouvelle partie commence dans l’herbe : les chemins et les flaques de la précédente s’effacent. */
  public freshenGround(): void {
    clearGroundWear();
    this.scene?.rainPuddles.dry();
  }

  public lookAt(place: { x: number; z: number }): void {
    aimValleyCamera(this.cameraParams, this.cameraGuide, place);
  }

  public isColonyPaused(): boolean {
    return this.navRuntime?.paused ?? false;
  }

  public colonyPace(): number {
    return this.navRuntime?.pace ?? 1;
  }

  public setNavDebug(flags: NavDebugFlags): void {
    this.settings = { ...this.settings, ...flags };
    this.env.settings = this.settings;
    this.applyNavDebug();
  }

  public override update(deltaTime: number, _totalTime: number): void {
    if (this.scene && this.cameraGuided) {
      guideValleyCamera(this.cameraParams, this.cameraGuide, this.scene.field, {
        deltaTime,
        zooming: this.env.engine?.inputManager.getAxis('cameraZoom') !== 0,
        keys: this.cameraKeys?.(),
      });
    }
    this.followCameraPlace();
    syncValleyLens(this.env.engine, this.lens, {
      distance: shownCameraDistance(this.cameraParams),
      deltaTime,
      depthOfField: this.settings.depthOfField,
      motionBlur: this.settings.motionBlur,
    });
    syncValleyGrassLod(this.env.engine, this.grassLod, this.cameraGuide);
    tickValleyEnvironment(this.env, deltaTime, this.colonyPace(), this.isColonyPaused());
    // Une cut scene règle elle-même le soleil : elle doit le retrouver juste à chaque image.
    if (this.skyGate.changed(...skyParts(this.env)) || this.guest) {
      if (this.env.engine) this.updateTime(this.env.clock.hour);
      else applyReadableSun(this.env);
    }
    this.guest?.update();
    this.stepImpacts(deltaTime);
  }

  /** Prévient quand un outil ou une main touche au but. */
  public listenToStrikes(listener: (strike: Strike, ear: Ear) => void): void {
    this.onStrike = listener;
  }

  private stepImpacts(deltaTime: number): void {
    const camera = this.env.engine?.getEditorCamera();
    if (!this.scene || !this.navRuntime || !this.worked || !camera) return;
    if (this.guest) return this.scene.impacts.clear();
    const view = camera.component.viewMatrix;
    const strikes = this.scene.impacts.step({
      seconds: this.isColonyPaused() ? 0 : deltaTime * this.colonyPace(),
      colony: this.worked,
      drives: this.navRuntime.drives,
      riverFrozen: this.navRuntime.riverFrozen,
      view,
    });
    const [x, y, z] = camera.transform.position;
    for (const strike of strikes) this.onStrike(strike, { x, y, z, right: { x: view[0], z: view[8] } });
  }

  private readonly drawn = new Set<() => void>();

  public afterFrameSubmit(): void {
    for (const listener of [...this.drawn]) listener();
  }

  /** Prévient à chaque image dessinée, tant que le canvas peut encore se copier. */
  public readonly onDrawn = (listener: () => void): (() => void) => {
    this.drawn.add(listener);
    return () => this.drawn.delete(listener);
  };

  public receive(guest: ValleyGuest | null): void {
    this.guest = guest;
    this.skyGate.forget();
    if (this.scene) this.scene.dynamicStructures.shown = null;
  }

  public hasGuest(): boolean {
    return this.guest !== null;
  }

  public grounds(): ValleyGrounds {
    const { engine } = this.env;
    if (!this.cameraParams || !engine || !this.scene) throw new Error('La vallée n’est pas encore chargée.');
    return { params: this.cameraParams, engine, env: this.env, handles: this.scene };
  }

  public followColony(colony: Colony): void {
    this.worked = colony;
    this.env.gameOwnsClock = true;
    const viewHour = colony.hour;
    if (Math.abs(this.env.clock.hour - viewHour) > 0.01) {
      this.env.clock = { mode: 'auto', paused: false, hour: viewHour };
      this.syncHour();
    }
    if (!this.scene || !this.env.resourceManager) {
      this.presentedVisible = [];
      return;
    }
    if (this.followed?.colony !== colony) this.followed = { colony, view: colonyView(colony) };
    const { view } = this.followed;
    this.scene.campFire.follow(view.fire);
    followFireLight(this.env, this.scene.field, view.fire);
    if (this.settings.weather !== view.weather) this.setWeather(view.weather);
    const seasonLook = syncSeasonScene(this.season, colony, {
      resourceManager: this.env.resourceManager,
      meadow: this.scene.meadowScatter,
      river: this.scene.riverLife,
    });
    if (this.navRuntime) {
      const followed = followColonyScene(
        {
          world: this.scene.world,
          field: this.scene.field,
          inhabitantBodies: this.scene.inhabitantBodies,
          stockPiles: this.scene.stockPiles,
          ghost: this.scene.campGhost,
          draftHelper: this.scene.draftHelper,
          indoor: this.indoor,
          roadFolk: this.roadFolk,
          navRuntime: this.navRuntime,
          resourceManager: this.env.resourceManager,
          weatherPrecip: this.scene.weatherPrecip,
          resourceNodes: this.scene.resourceNodes,
          seasonLook,
          dynamicStructures: this.scene.dynamicStructures,
          wildlife: this.scene.wildlife,
          riverFish: this.scene.riverFish,
          scene: this.scene.scene,
          device: this.env.engine!.webGPUContext.device,
          draft: this.draft,
        },
        colony,
        view
      );
      this.presentedVisible = followed.visible;
    }
    syncSownField(this.scene.sownField, this.scene.world, this.env.resourceManager, this.scene.field, colony);
    syncSeedSack(this.scene.seedSack, this.scene.world, colony);
    syncLandStakes(
      this.scene.landStakes,
      this.scene.world,
      this.env.resourceManager,
      this.scene.field,
      landRingOf(colony, this.draft, this.selected)
    );
    syncHeatZoneOverlay(
      this.env.resourceManager,
      this.heatZone,
      heatZoneOf(colony, this.selected),
      performance.now()
    );
    syncSelectionOutlines(
      this.scene.world,
      this.scene.selectionOutlines,
      colony,
      this.scene.inhabitantBodies.held,
      this.selected,
      this.hovered
    );
    const { activeHoverKey, activeSelectionKey } = this.scene.selectionOutlines;
    syncOptionalPasses(this.env, activeHoverKey !== null || activeSelectionKey !== null);
  }

  public setSelection(target: SelectionTarget | null): void {
    this.selected = target;
  }

  public setHover(target: SelectionTarget | null): void {
    this.hovered = target;
  }

  public setBuildDraft(draft: (BuildDraft & { valid: boolean }) | null): void {
    this.draft = draft;
  }

  /** Sans guide, la caméra n’est plus reposée sur le terrain ni retenue dans la vallée. */
  public setCameraGuided(guided: boolean): void {
    this.cameraGuided = guided;
  }

  public setCameraOrbitLocked(locked: boolean): void {
    setValleyCameraOrbitLocked(this.cameraParams, locked);
  }

  public raycastDraftPlane(
    canvas: HTMLCanvasElement,
    draft: BuildDraft,
    click: ScreenPoint
  ): { x: number; z: number } | null {
    if (!this.scene || !this.env.engine) return null;
    const planeY = draftHelperGroundY(
      this.scene.field,
      draft.x,
      draft.z,
      draftHelperRadius(draft.kind)
    );
    return raycastHorizontalPlane(this.env.engine, canvas, planeY, click);
  }

  public hitDraftBody(
    canvas: HTMLCanvasElement,
    draft: BuildDraft,
    click: ScreenPoint
  ): boolean {
    if (!this.scene || !this.env.engine) return false;
    return isClickInsideDraftBody(this.env.engine, canvas, this.scene.field, draft, click);
  }

  public shownAgents(): readonly boolean[] {
    return this.presentedVisible;
  }

  public projectAgentMarkAnchors(canvas: HTMLCanvasElement, colony: Colony): Map<string, ScreenPoint | null> {
    if (!this.scene || !this.env.engine) return new Map();
    return projectColonyAgentMarks(
      this.env.engine,
      canvas,
      this.scene.world,
      colony.people,
      this.scene.inhabitantBodies.entities,
      this.presentedVisible
    );
  }

  public projectDraftAnchor(canvas: HTMLCanvasElement): { x: number; y: number } | null {
    if (!this.scene || !this.env.engine || !this.draft?.pinned) return null;
    const viewProjection = cameraViewProjection(this.env.engine);
    if (!viewProjection) return null;
    const width = canvas.clientWidth || canvas.width;
    const height = canvas.clientHeight || canvas.height;
    const y =
      sampleValleyHeight(this.scene.field, this.draft.x, this.draft.z) +
      draftAnchorHeight(this.draft.kind);
    return projectWorldToScreen(viewProjection, [this.draft.x, y, this.draft.z], width, height);
  }

  public raycastGround(canvas: HTMLCanvasElement, click: { x: number; y: number }): { x: number; z: number } | null {
    if (!this.scene || !this.env.engine) return null;
    return raycastValleyTerrain(this.env.engine, canvas, this.scene.field, click);
  }

  public pickAt(canvas: HTMLCanvasElement, colony: Colony, click: ScreenPoint): SelectionTarget | null {
    if (!this.scene || !this.env.engine) return null;
    return pickValleyTarget(
      this.env.engine,
      canvas,
      {
        world: this.scene.world,
        field: this.scene.field,
        inhabitantEntities: this.scene.inhabitantBodies.entities,
        animals: this.scene.wildlife.bodies,
      },
      colony,
      click
    );
  }

  public clickPoint(canvas: HTMLCanvasElement, event: PointerEvent): ScreenPoint {
    return canvasClickPoint(canvas, event);
  }

  public override updateTime(hour: number): void {
    this.env.clock = { ...this.env.clock, hour };
    super.updateTime(AMBIENT_SKY.timeOfDay);
    applyReadableSun(this.env);
    applyValleySkyHour(this.env, hour);
    applyValleyLighting(this.env);
    if (this.env.engine) this.refreshFrameLightFromScene(this.env.engine);
  }

  protected override getSceneRenderGraphPath(): string {
    return VALLEY_LIT_GRAPH_PATH;
  }

  protected override getGameRenderGraphPath(): string {
    return VALLEY_IDLE_GRAPH_PATH;
  }

  protected override async initializeEnvironment(engine: Engine): Promise<void> {
    await super.initializeEnvironment(engine);
    initializeValleyRenderer(engine);
  }

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    resetMaterialCache();
    resetUploadedPropCache();
    resetGroundWear();
    resetValleyPathMask();
    this.env.engine = params.engine as Engine;
    this.env.resourceManager = params.resourceManager;
    const particleGraph = await loadValleyShaderGraphs(this.env.engine);
    this.scene = await buildValleyWorld(params, particleGraph, this.firstBodies, this.valleyRoot(params));
    this.grassLod = this.scene.grassLod;
    this.navRuntime = this.scene.navRuntime;
    this.env.weatherPrecip = this.scene.weatherPrecip;
    this.env.rainPuddles = this.scene.rainPuddles;
    this.season = createSeasonScene();
    this.skyGate.forget();
    spawnValleyLights(this.env, params);
    applyAmbientSky(params.engine.ecsWorld);
    this.cameraParams = params;
    configureValleyCamera(this.cameraParams, 'management');
    syncValleyGrassLod(this.env.engine, this.grassLod, this.cameraGuide);
    this.applyMockupSettings(this.settings);
  }

  /** À quoi la vallée est accrochée : une racine à part, pour qu’une cut scene puisse la cacher. */
  protected valleyRoot({ scene, world }: ProjectLoadParams): Scene {
    const root = new Scene(world);
    scene.add(root);
    return root;
  }

  public async postLoadGpuInit(params: ProjectLoadParams): Promise<void> {
    await prepareParticleEmitters(params);
    this.ensureDecalSystem(params);
  }

  public getDecalOutput(): DecalSystemOutput | null {
    return this.decalOutput;
  }

  private applyNavDebug(): void {
    if (!this.navRuntime || !this.env.engine) return;
    setValleyNavDebug(this.navRuntime, this.env.engine.ecsWorld, {
      navMeshVisible: this.settings.navMeshVisible,
      agentVisionVisible: this.settings.agentVisionVisible,
      agentWaypointsVisible: this.settings.agentWaypointsVisible,
      agentFootprintVisible: this.settings.agentFootprintVisible,
    });
  }

  private followCameraPlace(): void {
    const camera = this.env.engine?.getEditorCamera();
    if (!this.navRuntime || !camera) return;
    this.navRuntime.cameraPlace = { x: camera.transform.position[0], z: camera.transform.position[2] };
  }

  private applyGrassSettings(): void {
    if (!this.grassLod) return;
    this.grassLod.setVisible(this.settings.grassVisible);
    this.grassLod.setDensity(this.settings.grassDensity);
    this.grassLod.setDrawDistance(this.settings.grassDrawDistance);
    this.grassLod.setWind(this.settings.grassWind);
    applyFoliageWind(this.env, this.settings.grassWind);
  }

  private ensureDecalSystem(params: ProjectLoadParams): void {
    if (this.decalOutput) return;
    const engine = params.engine as Engine;
    this.decalOutput = createDecalOutput();
    engine.scheduler.addSystem(createDecalSystem(this.decalOutput, params.engine.webGPUContext));
  }

  private syncHour(): void {
    applyValleyLighting(this.env);
    if (this.env.engine) {
      this.setSkyboxPassSource(this.env.engine, 'procedural');
      this.updateTime(this.env.clock.hour);
    }
  }
}

function clockFromSettings(settings: MockupSettings): SkyClock {
  if (settings.lightMode === 'day') return applySkyClockMode(createSkyClock(), 'day');
  if (settings.lightMode === 'night') return applySkyClockMode(createSkyClock(), 'night');
  return {
    mode: 'auto',
    paused: settings.cyclePaused,
    hour: settings.skyHour,
  };
}

