import {
  createDecalSystem,
  DirectionalLightComponent,
  LitAbstractProject,
  NameComponent,
  OrbitalCameraController,
  PointLightComponent,
  TransformComponent,
  type DecalSystemOutput,
  type Engine,
  type ProjectLoadParams,
  type RasterPassConfig,
  type SceneNode,
  type System,
  type World,
} from '@naanouff/w3dts-core';
import { initializeParticleEmitters } from '@naanouff/w3dts-particles';
import { quat, vec3 } from 'gl-matrix';
import { buildCamp } from './blockout/camp';
import { spawnCampFire } from './blockout/campFire';
import { spawnCampHuts } from './blockout/hutModels';
import { spawnActivityMarks, syncActivityMarks, type ActivityMarkHandle } from './blockout/activityMarks';
import { spawnCampGhosts, type CampGhostHandle } from './blockout/campGhost';
import { prefetchCampModels } from './blockout/modelPrefetch';
import { spawnMeadowScatter } from './blockout/meadowScatter';
import { spawnRiverBankPlants } from './blockout/riverBankPlants';
import { spawnRiverEnds } from './blockout/riverEnds';
import { spawnRiverLilies } from './blockout/riverLilies';
import { spawnRiverStones } from './blockout/riverStones';
import { spawnCampDryer, spawnCampProps } from './blockout/propModels';
import {
  resetMaterialCache,
  setFoliageWind,
  setConstructionGhostGraph,
  setPbrGraph,
  setValleyFoliageGraph,
  setValleyGrassGraph,
  setValleyGroundGraph,
  setValleyPuddleGraph,
  setValleyLilyGraph,
  setValleyWaterGraph,
  setValleyWaterCaustics,
  setValleyWeather,
} from './blockout/materials';
import {
  loadConstructionGhostGraph,
  loadParticleGraph,
  loadPbrGraph,
  loadValleyFoliageGraph,
  loadValleyGrassGraph,
  loadValleyGroundGraph,
  loadValleyPuddleGraph,
  loadValleyLilyGraph,
  loadValleyWaterGraph,
} from './blockout/pbrGraph';
import { spawnWeatherPrecip, type WeatherPrecipHandle } from './blockout/weatherPrecip';
import {
  rainPuddlesVisible,
  spawnRainPuddles,
  type RainPuddleHandle,
} from './blockout/rainPuddles';
import { registerValleyGroundFunctions } from './blockout/valleyGroundFunctions';
import { registerValleyPuddleFunctions } from './blockout/valleyPuddleFunctions';
import { registerValleyWaterFunctions } from './blockout/valleyWaterFunctions';
import { buildInhabitants } from './blockout/inhabitants';
import { buildTreesAndRocks } from './blockout/trees';
import { attachEntityToScene } from './blockout/spawn';
import { type GrassLodHandle } from './blockout/grassField';
import { buildValley } from './blockout/valley';
import {
  createValleyNavRuntime,
  createValleyNavSystems,
  setValleyNavDebug,
  spawnCampNavSurface,
  type ValleyNavRuntime,
} from './navRuntime';
import type { NavDebugFlags } from './navDebug';
import {
  CAMERA,
  cameraPresetPose,
  clampOrbitDistance,
  clampPolar,
  orbitEyePosition,
  type CameraPreset,
} from './camera';
import {
  applySkyClockMode,
  createSkyClock,
  lightingForHour,
  setSkyClockHour,
  setSkyClockPaused,
  sunRotationForHour,
  tickSkyClock,
  timeOfDayFromHour,
  type LightMode,
  type SkyClock,
  type TimeOfDay,
} from './lighting';
import {
  DEFAULT_MOCKUP_SETTINGS,
  type MockupSettings,
} from './mockupSettings';
import {
  applyValleyShadowCascades,
  HBAO_PARAMS_OFF,
  HBAO_PARAMS_ON,
  VALLEY_LIT_GRAPH_PATH,
} from './renderGraph';
import { skyClouds } from './sky';
import { weatherLook, type WeatherMode } from './weather';
import type { ValleyHeightfield } from './blockout/valleyHeight';
import { DRYER_SITE } from '../gameView/jobPosts';
import { colonyView } from '../gameView/colonyView';
import { applyValleyPresentation } from '../gameView/applyValleyPresentation';
import {
  setValleyInhabitantDrives,
  setValleyPace,
  setValleyPaused,
  setValleyWalkSpeed,
} from './navRuntime';
import type { Colony } from '../game/colony';

export class ValleyProject extends LitAbstractProject {
  public readonly skipDefaultEditorLight = true;
  public readonly skipDefaultGameCamera = true;

  private clock: SkyClock = createSkyClock();
  private engineRef: Engine | null = null;
  private resourceManager: ProjectLoadParams['resourceManager'] | null = null;
  private cameraParams: ProjectLoadParams | null = null;
  private grassLod: GrassLodHandle | null = null;
  private navRuntime: ValleyNavRuntime | null = null;
  private fireLight: PointLightComponent | null = null;
  private sunLight: DirectionalLightComponent | null = null;
  private sunEntity: number | null = null;
  private weatherPrecip: WeatherPrecipHandle | null = null;
  private rainPuddles: RainPuddleHandle | null = null;
  private decalOutput: DecalSystemOutput | null = null;
  private settings: MockupSettings = { ...DEFAULT_MOCKUP_SETTINGS };
  private gameOwnsClock = false;
  private world: World | null = null;
  private field: ValleyHeightfield | null = null;
  private hutHandles: Array<{ node: SceneNode; scale: number }> = [];
  private woodHandle: { node: SceneNode; scale: number } | null = null;
  private foodHandle: { node: SceneNode; scale: number } | null = null;
  private dryerHandle: { node: SceneNode; scale: number } | null = null;
  private campGhost: CampGhostHandle | null = null;
  private activityMarks: ActivityMarkHandle | null = null;
  private indoor = new Map<string, boolean>();
  private inhabitantEntities: number[] = [];

  constructor() {
    super('ValleyProject');
  }

  public applyMockupSettings(settings: MockupSettings): void {
    this.settings = settings;
    this.clock = clockFromSettings(settings);
    this.applyLighting();
    this.applyGrassSettings();
    this.applyRenderSettings();
    this.applyWeather();
    this.applyNavDebug();
    if (this.engineRef) {
      this.setSkyboxPassSource(this.engineRef, 'procedural');
      this.updateTime(this.clock.hour);
    }
  }

  public setLightMode(mode: LightMode): void {
    this.clock = applySkyClockMode(this.clock, mode);
    this.settings = {
      ...this.settings,
      lightMode: this.clock.mode,
      cyclePaused: this.clock.paused,
      skyHour: this.clock.hour,
    };
    this.syncHour();
  }

  public setSkyHour(hour: number): void {
    this.clock = setSkyClockHour(this.clock, hour);
    this.settings = {
      ...this.settings,
      lightMode: this.clock.mode,
      cyclePaused: this.clock.paused,
      skyHour: this.clock.hour,
    };
    this.syncHour();
  }

  public setCyclePaused(paused: boolean): void {
    this.clock = setSkyClockPaused(this.clock, paused);
    this.settings = { ...this.settings, cyclePaused: this.clock.paused };
  }

  public setTimeOfDay(time: TimeOfDay): void {
    this.setLightMode(time);
  }

  public getTimeOfDay(): TimeOfDay {
    return timeOfDayFromHour(this.clock.hour);
  }

  public getSkyClock(): SkyClock {
    return this.clock;
  }

  public setGrassVisible(visible: boolean): void {
    this.settings = { ...this.settings, grassVisible: visible };
    this.grassLod?.setVisible(visible);
  }

  public setGrassDensity(density: number): void {
    this.settings = { ...this.settings, grassDensity: density };
    this.grassLod?.setDensity(density);
  }

  public setGrassDrawDistance(distance: number): void {
    this.settings = { ...this.settings, grassDrawDistance: distance };
    this.grassLod?.setDrawDistance(distance);
  }

  public setGrassWind(enabled: boolean): void {
    this.settings = { ...this.settings, grassWind: enabled };
    this.grassLod?.setWind(enabled);
    if (this.resourceManager) setFoliageWind(this.resourceManager, enabled);
  }

  public setShadows(enabled: boolean): void {
    this.settings = { ...this.settings, shadows: enabled };
    this.applyRenderSettings();
  }

  public setHbao(enabled: boolean): void {
    this.settings = { ...this.settings, hbao: enabled };
    this.applyRenderSettings();
  }

  public setWeather(weather: WeatherMode): void {
    this.settings = { ...this.settings, weather };
    this.applyWeather();
    this.applyLighting();
    if (this.engineRef) this.applySkyHour(this.clock.hour);
  }

  public applyCameraPreset(preset: CameraPreset): void {
    this.configureCamera(preset);
    this.syncGrassLod();
  }

  public createNavSystems(engine: Engine): System[] {
    if (!this.navRuntime) return [];
    return createValleyNavSystems(this.navRuntime, engine, this.resourceManager);
  }

  public isColonyPaused(): boolean {
    return this.navRuntime?.paused ?? false;
  }

  public colonyPace(): number {
    return this.navRuntime?.pace ?? 1;
  }

  public setNavDebug(flags: NavDebugFlags): void {
    this.settings = { ...this.settings, ...flags };
    this.applyNavDebug();
  }

  public override update(deltaTime: number, _totalTime: number): void {
    this.clampCamera();
    this.syncGrassLod();
    if (!this.gameOwnsClock) {
      this.clock = tickSkyClock(this.clock, deltaTime);
    }
    if (this.engineRef) {
      this.updateTime(this.clock.hour);
    } else {
      this.applyReadableSun();
    }
  }

  public followColony(colony: Colony): void {
    this.gameOwnsClock = true;
    const view = colonyView(colony);
    if (this.settings.weather !== view.weather) this.setWeather(view.weather);
    if (Math.abs(this.clock.hour - colony.hour) > 0.01) {
      this.clock = { mode: 'auto', paused: false, hour: colony.hour };
      this.syncHour();
    }
    if (
      !this.world ||
      !this.field ||
      !this.navRuntime ||
      !this.woodHandle ||
      !this.foodHandle ||
      !this.dryerHandle ||
      !this.campGhost ||
      !this.activityMarks ||
      !this.resourceManager
    ) {
      return;
    }
    const presented = applyValleyPresentation(
      {
        world: this.world,
        field: this.field,
        inhabitantEntities: this.inhabitantEntities,
        huts: this.hutHandles,
        wood: this.woodHandle,
        food: this.foodHandle,
        dryer: this.dryerHandle,
        ghost: this.campGhost,
        indoor: this.indoor,
      },
      view
    );
    setValleyInhabitantDrives(this.navRuntime, presented.drives);
    setValleyPaused(this.navRuntime, colony.paused);
    setValleyPace(this.navRuntime, colony.speed, colony.paused);
    setValleyWalkSpeed(this.world, colony.speed, colony.paused);
    this.weatherPrecip?.setPaused(colony.paused);
    syncActivityMarks(
      this.world,
      this.resourceManager,
      this.activityMarks,
      view.people,
      this.inhabitantEntities,
      presented.visible
    );
  }

  public override updateTime(hour: number): void {
    this.clock = { ...this.clock, hour };
    super.updateTime(hour);
    this.applyReadableSun();
    this.applySkyHour(hour);
    this.applyLighting();
  }

  protected override getSceneRenderGraphPath(): string {
    return VALLEY_LIT_GRAPH_PATH;
  }

  protected override getGameRenderGraphPath(): string {
    return VALLEY_LIT_GRAPH_PATH;
  }

  protected override async initializeEnvironment(engine: Engine): Promise<void> {
    await super.initializeEnvironment(engine);
    engine.renderer.iblIntensity = 0.38;
    engine.renderer.shadowsEnabled = true;
    engine.renderer.shadowFilter = 'hard';
    applyValleyShadowCascades(engine.renderer);
  }

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    resetMaterialCache();
    this.engineRef = params.engine as Engine;
    this.resourceManager = params.resourceManager;
    const modelsReady = prefetchCampModels();
    await registerValleyGroundFunctions(this.engineRef);
    await registerValleyWaterFunctions(this.engineRef);
    await registerValleyPuddleFunctions(this.engineRef);
    setPbrGraph(await loadPbrGraph());
    setConstructionGhostGraph(await loadConstructionGhostGraph());
    setValleyGroundGraph(await loadValleyGroundGraph());
    setValleyGrassGraph(await loadValleyGrassGraph());
    setValleyFoliageGraph(await loadValleyFoliageGraph());
    setValleyWaterGraph(await loadValleyWaterGraph());
    setValleyLilyGraph(await loadValleyLilyGraph());
    setValleyPuddleGraph(await loadValleyPuddleGraph());
    const particleGraph = await loadParticleGraph();
    const valley = buildValley(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device
    );
    this.grassLod = valley.grass;
    const field = valley.field;
    this.world = params.world;
    this.field = field;
    await modelsReady;
    this.navRuntime = createValleyNavRuntime(field);
    spawnCampNavSurface(params.world, field, this.navRuntime);
    await buildTreesAndRocks(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device,
      field
    );
    await spawnMeadowScatter(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device,
      field
    );
    await spawnRiverStones(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device,
      field
    );
    await spawnRiverLilies(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device,
      field
    );
    await spawnRiverBankPlants(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device,
      field
    );
    await spawnRiverEnds(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device,
      field,
      particleGraph
    );
    const camp = buildCamp(field);
    spawnCampFire(params.scene, params.world, params.resourceManager, particleGraph, field);
    this.weatherPrecip = spawnWeatherPrecip(
      params.scene,
      params.world,
      params.resourceManager,
      particleGraph,
      field
    );
    this.rainPuddles = spawnRainPuddles(
      params.scene,
      params.world,
      params.resourceManager,
      field
    );
    this.hutHandles = await spawnCampHuts(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device,
      field
    );
    const props = await spawnCampProps(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device,
      field
    );
    this.woodHandle = props['r8-s2'] ?? null;
    this.foodHandle = props['r8-s4'] ?? null;
    this.dryerHandle = await spawnCampDryer(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device,
      field,
      DRYER_SITE
    );
    this.campGhost = await spawnCampGhosts(
      params.scene,
      params.world,
      params.resourceManager,
      field
    );
    this.inhabitantEntities = await buildInhabitants(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device,
      field
    );
    this.activityMarks = spawnActivityMarks(
      params.scene,
      params.world,
      params.resourceManager,
      this.inhabitantEntities.length
    );

    this.spawnSun(params);
    this.spawnFireLight(params, camp.fireY);
    this.cameraParams = params;
    this.configureCamera('management');
    this.syncGrassLod();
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

  private spawnSun(params: ProjectLoadParams): void {
    const entity = params.world.createEntity();
    const transform = new TransformComponent();
    const sun = sunRotationForHour(this.clock.hour);
    quat.fromEuler(transform.rotation, sun.pitchDeg, sun.yawDeg, 0);
    transform.updateLocalTransform();
    const light = new DirectionalLightComponent({
      intensity: lightingForHour(this.clock.hour).sunIntensity,
      shadowsEnabled: true,
    });
    params.world.addComponent(entity, transform);
    params.world.addComponent(entity, light);
    params.world.addComponent(entity, new NameComponent('Sun'));
    attachEntityToScene(params.scene, params.world, entity);
    this.sunLight = light;
    this.sunEntity = entity;
  }

  private applyReadableSun(): void {
    if (!this.engineRef || this.sunEntity === null) return;
    const transform = this.engineRef.ecsWorld.getComponent(this.sunEntity, TransformComponent);
    if (!transform) return;
    const sun = sunRotationForHour(this.clock.hour);
    quat.fromEuler(transform.rotation, sun.pitchDeg, sun.yawDeg, 0);
    transform.updateLocalTransform();
  }

  private spawnFireLight(params: ProjectLoadParams, fireY: number): void {
    const entity = params.world.createEntity();
    const transform = new TransformComponent();
    vec3.set(transform.position, 0, fireY, 0);
    transform.updateLocalTransform();
    const light = new PointLightComponent({
      intensity: lightingForHour(this.clock.hour).fireIntensity,
      range: 14,
      shadowsEnabled: false,
    });
    params.world.addComponent(entity, transform);
    params.world.addComponent(entity, light);
    params.world.addComponent(entity, new NameComponent('FireLight'));
    attachEntityToScene(params.scene, params.world, entity);
    this.fireLight = light;
  }

  private configureCamera(preset: CameraPreset): void {
    const controller = this.cameraParams?.cameraControllerManager.getActiveController();
    if (!(controller instanceof OrbitalCameraController)) return;

    const pose = cameraPresetPose(preset);
    controller.minDistance = CAMERA.minDistance;
    controller.maxDistance = CAMERA.maxDistance;
    controller.leftMouseMode = 'rotate';
    controller.setFovDegrees(54);
    controller.setTarget(vec3.fromValues(pose.focus[0], pose.focus[1], pose.focus[2]));
    const polar = clampPolar(pose.polar);
    const distance = clampOrbitDistance(pose.distance);
    controller.setOrbitAngles(pose.azimuth, polar, true);
    const eye = orbitEyePosition(pose.focus, distance, pose.azimuth, polar);
    controller.setPosition(vec3.fromValues(eye[0], eye[1], eye[2]));
  }

  private syncGrassLod(): void {
    const camera = this.engineRef?.getEditorCamera();
    if (!camera || !this.grassLod) return;
    const dx = camera.transform.position[0] - CAMERA.focus[0];
    const dy = camera.transform.position[1] - CAMERA.focus[1];
    const dz = camera.transform.position[2] - CAMERA.focus[2];
    this.grassLod.syncLod(Math.hypot(dx, dy, dz));
  }

  private clampCamera(): void {
    const controller = this.cameraParams?.cameraControllerManager.getActiveController();
    if (!(controller instanceof OrbitalCameraController)) return;
    const polar = clampPolar(controller.polar);
    if (polar !== controller.polar) {
      controller.setOrbitAngles(controller.azimuth, polar, true);
    }
    controller.minDistance = CAMERA.minDistance;
    controller.maxDistance = CAMERA.maxDistance;
  }

  private applySkyHour(hour: number): void {
    if (!this.engineRef) return;
    const lighting = lightingForHour(hour);
    const look = weatherLook(this.settings.weather);
    const overcast: [number, number, number] = [0.52, 0.56, 0.6];
    for (const graph of [this.engineRef.sceneRenderGraph, this.engineRef.gameRenderGraph]) {
      const sky = graph.getPasses().find((pass) => pass.name === '03_Skybox') as RasterPassConfig | undefined;
      if (!sky?.skyboxParams) continue;
      sky.skyboxParams.timeOfDay = hour;
      sky.skyboxParams.gradientStops = lighting.skyGradient.map((stop) => ({
        offset: stop.offset,
        color: [
          mixChannel(stop.color[0], overcast[0], look.skyMute),
          mixChannel(stop.color[1], overcast[1], look.skyMute),
          mixChannel(stop.color[2], overcast[2], look.skyMute),
        ],
      }));
      sky.skyboxParams.clouds = skyClouds();
    }
  }

  private applyLighting(): void {
    const lighting = lightingForHour(this.clock.hour);
    const look = weatherLook(this.settings.weather);
    if (this.sunLight) {
      this.sunLight.intensity = lighting.sunIntensity * look.sunScale;
      vec3.set(this.sunLight.color, lighting.sunColor[0], lighting.sunColor[1], lighting.sunColor[2]);
    }
    if (this.fireLight) {
      this.fireLight.intensity = lighting.fireIntensity;
      vec3.set(
        this.fireLight.color,
        lighting.fireColor[0],
        lighting.fireColor[1],
        lighting.fireColor[2]
      );
    }
  }

  private applyNavDebug(): void {
    if (!this.navRuntime || !this.engineRef) return;
    setValleyNavDebug(this.navRuntime, this.engineRef.ecsWorld, {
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
    if (this.resourceManager) setFoliageWind(this.resourceManager, this.settings.grassWind);
  }

  private applyWeather(): void {
    const look = weatherLook(this.settings.weather);
    this.weatherPrecip?.setPrecip(look.precip);
    this.rainPuddles?.setVisible(rainPuddlesVisible(look.precip));
    if (this.resourceManager) {
      setValleyWeather(this.resourceManager, look.wetness, look.snow);
      setValleyWaterCaustics(this.resourceManager, look.caustics);
    }
    if (!this.engineRef) return;
    for (const graph of [this.engineRef.sceneRenderGraph, this.engineRef.gameRenderGraph]) {
      const pass = graph.getPasses().find((entry) => entry.name === '04e_Fog') as
        | { uniforms?: { fogParams?: { value: number[] } } }
        | undefined;
      if (pass?.uniforms?.fogParams) {
        pass.uniforms.fogParams.value = [
          look.fogDensity,
          look.fogHeightFalloff,
          look.fogHeight,
          look.fogScattering,
          24,
        ];
      }
    }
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

  private applyRenderSettings(): void {
    if (!this.engineRef) return;
    this.engineRef.renderer.shadowsEnabled = this.settings.shadows;
    if (this.sunLight) this.sunLight.shadowsEnabled = this.settings.shadows;
    this.engineRef.togglePass('01_Shadows', this.settings.shadows);
    this.engineRef.toggleGamePass('01_Shadows', this.settings.shadows);
    const params = this.settings.hbao ? HBAO_PARAMS_ON : HBAO_PARAMS_OFF;
    for (const graph of [this.engineRef.sceneRenderGraph, this.engineRef.gameRenderGraph]) {
      const pass = graph.getPasses().find((entry) => entry.name === '04b_HBAO') as
        | { uniforms?: { hbaoParams?: { value: number[] } } }
        | undefined;
      if (pass?.uniforms?.hbaoParams) {
        pass.uniforms.hbaoParams.value = [...params];
      }
    }
  }

  private syncHour(): void {
    this.applyLighting();
    if (this.engineRef) {
      this.setSkyboxPassSource(this.engineRef, 'procedural');
      this.updateTime(this.clock.hour);
    }
  }
}

function mixChannel(from: number, to: number, t: number): number {
  return from + (to - from) * t;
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
