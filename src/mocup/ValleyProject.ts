import {
  createDecalSystem,
  LitAbstractProject,
  type DecalSystemOutput,
  type Engine,
  type ProjectLoadParams,
  type System,
} from '@naanouff/w3dts-core';
import { initializeParticleEmitters } from '@naanouff/w3dts-particles';
import { resetMaterialCache } from './blockout/materials';
import { resetUploadedPropCache } from './blockout/propModels';
import type { GrassLodHandle } from './blockout/grassField';
import type { CameraPreset } from './camera';
import type { Colony } from '../game/colony';
import { colonyView } from '../gameView/colonyView';
import type { SelectionTarget } from '../gameView/selection';
import type { BuildDraft } from '../gameView/buildPlacement';
import {
  applySkyClockMode,
  createSkyClock,
  type LightMode,
  type SkyClock,
  type TimeOfDay,
} from './lighting';
import { DEFAULT_MOCKUP_SETTINGS, type MockupSettings } from './mockupSettings';
import { VALLEY_LIT_GRAPH_PATH } from './renderGraph';
import type { WeatherMode } from './weather';
import {
  createValleyNavSystems,
  setValleyNavDebug,
  type ValleyNavRuntime,
} from './navRuntime';
import type { NavDebugFlags } from './navDebug';
import { followColonyScene } from './scene/colonySceneAdapter';
import { syncSelectionOutlines } from './scene/selectionOutline';
import { canvasClickPoint, pickValleyTarget, raycastValleyTerrain, type ScreenPoint } from './scene/valleyPick';
import { loadValleyShaderGraphs } from './scene/shaderGraphs';
import {
  clampValleyCamera,
  configureValleyCamera,
  syncValleyGrassLod,
} from './scene/valleyCamera';
import {
  applyFoliageWind,
  applyReadableSun,
  applyValleyLighting,
  applyValleyRenderSettings,
  applyValleySkyHour,
  applyValleyWeather,
  createValleyEnvironment,
  initializeValleyRenderer,
  setValleyCyclePaused,
  setValleyEnvironmentWeather,
  setValleyLightMode,
  setValleySkyHour,
  spawnValleyLights,
  tickValleyEnvironment,
  valleyTimeOfDay,
  type ValleyEnvironment,
} from './scene/valleyEnvironment';
import { buildValleyWorld, type ValleySceneHandles } from './scene/valleyWorldBuilder';

export class ValleyProject extends LitAbstractProject {
  public readonly skipDefaultEditorLight = true;
  public readonly skipDefaultGameCamera = true;

  private settings: MockupSettings = { ...DEFAULT_MOCKUP_SETTINGS };
  private env: ValleyEnvironment = createValleyEnvironment(this.settings);
  private cameraParams: ProjectLoadParams | null = null;
  private grassLod: GrassLodHandle | null = null;
  private navRuntime: ValleyNavRuntime | null = null;
  private scene: ValleySceneHandles | null = null;
  private indoor = new Map<string, boolean>();
  private selected: SelectionTarget | null = null;
  private hovered: SelectionTarget | null = null;
  private draft: (BuildDraft & { valid: boolean }) | null = null;
  private decalOutput: DecalSystemOutput | null = null;

  constructor() {
    super('ValleyProject');
  }

  public applyMockupSettings(settings: MockupSettings): void {
    this.settings = settings;
    this.env.settings = settings;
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

  public setWeather(weather: WeatherMode): void {
    setValleyEnvironmentWeather(this.env, weather);
    this.settings = this.env.settings;
    if (this.env.engine) applyValleySkyHour(this.env, this.env.clock.hour);
  }

  public applyCameraPreset(preset: CameraPreset): void {
    configureValleyCamera(this.cameraParams, preset);
    syncValleyGrassLod(this.env.engine, this.grassLod);
  }

  public createNavSystems(engine: Engine): System[] {
    if (!this.navRuntime) return [];
    return createValleyNavSystems(this.navRuntime, engine, this.env.resourceManager);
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
    clampValleyCamera(this.cameraParams);
    syncValleyGrassLod(this.env.engine, this.grassLod);
    tickValleyEnvironment(this.env, deltaTime);
    if (this.env.engine) this.updateTime(this.env.clock.hour);
    else applyReadableSun(this.env);
  }

  public followColony(colony: Colony): void {
    this.env.gameOwnsClock = true;
    const viewHour = colony.hour;
    if (Math.abs(this.env.clock.hour - viewHour) > 0.01) {
      this.env.clock = { mode: 'auto', paused: false, hour: viewHour };
      this.syncHour();
    }
    if (!this.scene || !this.env.resourceManager) {
      return;
    }
    const view = colonyView(colony);
    if (this.settings.weather !== view.weather) this.setWeather(view.weather);
    if (this.navRuntime && this.scene.woodHandle && this.scene.foodHandle) {
      followColonyScene(
        {
          world: this.scene.world,
          field: this.scene.field,
          inhabitantEntities: this.scene.inhabitantEntities,
          huts: this.scene.hutHandles,
          wood: this.scene.woodHandle,
          food: this.scene.foodHandle,
          dryer: this.scene.dryerHandle,
          ghost: this.scene.campGhost,
          indoor: this.indoor,
          activityMarks: this.scene.activityMarks,
          navRuntime: this.navRuntime,
          resourceManager: this.env.resourceManager,
          weatherPrecip: this.scene.weatherPrecip,
          resourceNodes: this.scene.resourceNodes,
          dynamicStructures: this.scene.dynamicStructures,
          valleyTrees: this.scene.valleyTrees,
          scene: this.scene.scene,
          device: this.env.engine!.webGPUContext.device,
          draft: this.draft,
        },
        colony,
        view
      );
    }
    syncSelectionOutlines(
      this.scene.world,
      this.scene.selectionOutlines,
      colony,
      colony.people.map((person) => person.id),
      this.selected,
      this.hovered
    );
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
        inhabitantEntities: this.scene.inhabitantEntities,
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
    super.updateTime(hour);
    applyReadableSun(this.env);
    applyValleySkyHour(this.env, hour);
    applyValleyLighting(this.env);
  }

  protected override getSceneRenderGraphPath(): string {
    return VALLEY_LIT_GRAPH_PATH;
  }

  protected override getGameRenderGraphPath(): string {
    return VALLEY_LIT_GRAPH_PATH;
  }

  protected override async initializeEnvironment(engine: Engine): Promise<void> {
    await super.initializeEnvironment(engine);
    initializeValleyRenderer(engine);
  }

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    resetMaterialCache();
    resetUploadedPropCache();
    this.env.engine = params.engine as Engine;
    this.env.resourceManager = params.resourceManager;
    const particleGraph = await loadValleyShaderGraphs(this.env.engine);
    this.scene = await buildValleyWorld(params, particleGraph);
    this.grassLod = this.scene.grassLod;
    this.navRuntime = this.scene.navRuntime;
    this.env.weatherPrecip = this.scene.weatherPrecip;
    this.env.rainPuddles = this.scene.rainPuddles;
    spawnValleyLights(this.env, params, this.scene.fireY);
    this.cameraParams = params;
    configureValleyCamera(this.cameraParams, 'management');
    syncValleyGrassLod(this.env.engine, this.grassLod);
    this.applyMockupSettings(this.settings);
  }

  public async postLoadGpuInit(params: ProjectLoadParams): Promise<void> {
    await initializeParticleEmitters(
      params.world,
      params.engine.webGPUContext,
      params.resourceManager,
      params.logger
    );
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
    this.decalOutput = {
      decals: [],
      buffer: null as unknown as GPUBuffer,
      data: new Float32Array(),
      count: 0,
    };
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

