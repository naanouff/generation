import {
  DirectionalLightComponent,
  LitAbstractProject,
  NameComponent,
  OrbitalCameraController,
  PointLightComponent,
  TransformComponent,
  type Engine,
  type ProjectLoadParams,
  type RasterPassConfig,
} from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { buildCamp } from './blockout/camp';
import {
  resetMaterialCache,
  setPbrGraph,
  setValleyGrassGraph,
  setValleyGroundGraph,
} from './blockout/materials';
import { loadPbrGraph, loadValleyGrassGraph, loadValleyGroundGraph } from './blockout/pbrGraph';
import { registerValleyGroundFunctions } from './blockout/valleyGroundFunctions';
import { buildInhabitants } from './blockout/inhabitants';
import { buildTreesAndRocks } from './blockout/trees';
import { attachEntityToScene } from './blockout/spawn';
import { type GrassLodHandle } from './blockout/grassField';
import { buildValley } from './blockout/valley';
import { CAMERA, clampOrbitDistance, clampPolar, orbitEyePosition } from './camera';
import {
  advanceSkyHour,
  lightingFor,
  dayAmountForHour,
  lightingForHour,
  sunRotationForHour,
  timeOfDayFromHour,
  type TimeOfDay,
} from './lighting';
import { VALLEY_LIT_GRAPH_PATH, VALLEY_SHADOW_VOLUME } from './renderGraph';

export class ValleyProject extends LitAbstractProject {
  public readonly skipDefaultEditorLight = true;
  public readonly skipDefaultGameCamera = true;

  private timeOfDay: TimeOfDay = 'day';
  private skyHour = lightingFor('day').skyHour;
  private engineRef: Engine | null = null;
  private cameraParams: ProjectLoadParams | null = null;
  private grassLod: GrassLodHandle | null = null;
  private fireLight: PointLightComponent | null = null;
  private sunLight: DirectionalLightComponent | null = null;
  private sunEntity: number | null = null;

  constructor() {
    super('ValleyProject');
  }

  public setTimeOfDay(time: TimeOfDay): void {
    this.skyHour = lightingFor(time).skyHour;
    this.timeOfDay = time;
    this.applyLighting();
    if (this.engineRef) {
      this.setSkyboxPassSource(this.engineRef, 'procedural');
      this.updateTime(this.skyHour);
    }
  }

  public getTimeOfDay(): TimeOfDay {
    return this.timeOfDay;
  }

  public override update(deltaTime: number, _totalTime: number): void {
    this.clampCamera();
    this.syncGrassLod();
    this.skyHour = advanceSkyHour(this.skyHour, deltaTime);
    this.timeOfDay = timeOfDayFromHour(this.skyHour);
    if (this.engineRef) {
      this.updateTime(this.skyHour);
    } else {
      this.applyReadableSun();
    }
  }

  public override updateTime(hour: number): void {
    this.skyHour = hour;
    this.timeOfDay = timeOfDayFromHour(hour);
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
    engine.renderer.csmFit = 'extent';
    engine.renderer.csmIncludeAabb = {
      min: [...VALLEY_SHADOW_VOLUME.min],
      max: [...VALLEY_SHADOW_VOLUME.max],
    };
  }

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    resetMaterialCache();
    this.engineRef = params.engine as Engine;
    await registerValleyGroundFunctions(this.engineRef);
    setPbrGraph(await loadPbrGraph());
    setValleyGroundGraph(await loadValleyGroundGraph());
    setValleyGrassGraph(await loadValleyGrassGraph());
    const valley = buildValley(
      params.scene,
      params.world,
      params.resourceManager,
      params.engine.webGPUContext.device
    );
    this.grassLod = valley.grass;
    const field = valley.field;
    buildTreesAndRocks(params.scene, params.world, params.resourceManager, field);
    const camp = buildCamp(params.scene, params.world, params.resourceManager, field);
    buildInhabitants(params.scene, params.world, params.resourceManager, field);

    this.spawnSun(params);
    this.spawnFireLight(params, camp.fireY);
    this.cameraParams = params;
    this.configureCamera();
    this.syncGrassLod();
    this.setTimeOfDay(this.timeOfDay);
  }

  private spawnSun(params: ProjectLoadParams): void {
    const entity = params.world.createEntity();
    const transform = new TransformComponent();
    const sun = sunRotationForHour(this.skyHour);
    quat.fromEuler(transform.rotation, sun.pitchDeg, sun.yawDeg, 0);
    transform.updateLocalTransform();
    const light = new DirectionalLightComponent({
      intensity: lightingForHour(this.skyHour).sunIntensity,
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
    const sun = sunRotationForHour(this.skyHour);
    quat.fromEuler(transform.rotation, sun.pitchDeg, sun.yawDeg, 0);
    transform.updateLocalTransform();
  }

  private spawnFireLight(params: ProjectLoadParams, fireY: number): void {
    const entity = params.world.createEntity();
    const transform = new TransformComponent();
    vec3.set(transform.position, 0, fireY, 0);
    transform.updateLocalTransform();
    const light = new PointLightComponent({
      intensity: lightingForHour(this.skyHour).fireIntensity,
      range: 14,
      shadowsEnabled: false,
    });
    params.world.addComponent(entity, transform);
    params.world.addComponent(entity, light);
    params.world.addComponent(entity, new NameComponent('FireLight'));
    attachEntityToScene(params.scene, params.world, entity);
    this.fireLight = light;
  }

  private configureCamera(): void {
    const controller = this.cameraParams?.cameraControllerManager.getActiveController();
    if (!(controller instanceof OrbitalCameraController)) return;

    controller.minDistance = CAMERA.minDistance;
    controller.maxDistance = CAMERA.maxDistance;
    controller.leftMouseMode = 'rotate';
    controller.setFovDegrees(54);
    controller.setTarget(vec3.fromValues(CAMERA.focus[0], CAMERA.focus[1], CAMERA.focus[2]));
    const polar = clampPolar(CAMERA.defaultPolar);
    const distance = clampOrbitDistance(CAMERA.defaultDistance);
    controller.setOrbitAngles(CAMERA.defaultAzimuth, polar, true);
    const eye = orbitEyePosition(CAMERA.focus, distance, CAMERA.defaultAzimuth, polar);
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
    const dayWeight = dayAmountForHour(hour);
    for (const graph of [this.engineRef.sceneRenderGraph, this.engineRef.gameRenderGraph]) {
      const sky = graph.getPasses().find((pass) => pass.name === '03_Skybox') as RasterPassConfig | undefined;
      if (!sky?.skyboxParams) continue;
      sky.skyboxParams.timeOfDay = hour;
      sky.skyboxParams.gradientStops = lighting.skyGradient.map((stop) => ({
        offset: stop.offset,
        color: [stop.color[0], stop.color[1], stop.color[2]],
      }));
      sky.skyboxParams.clouds = {
        density: 0.12 + dayWeight * 0.16,
        scale: 2.5,
        speed: 0.04,
        brightness: 0.25 + dayWeight * 0.75,
      };
    }
  }

  private applyLighting(): void {
    const lighting = lightingForHour(this.skyHour);
    if (this.sunLight) {
      this.sunLight.intensity = lighting.sunIntensity;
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
}
