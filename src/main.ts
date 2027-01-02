import { EngineBuilder, GPUManager, type IModelLoaderService } from '@naanouff/w3dts-core';
import { Logger } from '@naanouff/w3dts-logger';
import { createParticleSystem } from '@naanouff/w3dts-particles';
import { installInhabitantLook } from './mocup/blockout/inhabitantLook';
import { ValleyProject } from './mocup/ValleyProject';
import { mountAtelierPanel } from './mocup/atelierPanel';
import { scriptMemory, type FrameSource } from './mocup/frameDebug';
import { trackGpuMemory } from './mocup/gpuMemory';
import { dispatchCommand, openColony, stepGame, type GameCommand } from './game/step';
import { createJournal } from './gameView/journal';
import { createJournalKeeper } from './gameView/journalKeeper';
import { eraseGame, hasBegun, readGame, resumeColony, type SaveRead } from './gameView/savedGame';
import { newsOf } from './gameView/news';
import { openLaunch, stepLaunch, type LaunchEvent } from './gameView/launchFlow';
import { isTargetSelectable, type SelectionTarget } from './gameView/selection';
import { draftCheck } from './gameView/placementLabels';
import { createDraftController, type BuildCommand } from './gameView/draftController';
import { structureDef } from './game/model/structures';
import { placementTerrain, validateStructurePlacement } from './game/systems/placement';
import { bindGameHudEvents, mountGameHud } from './hud/gameHud';
import { mountNewsCard } from './hud/newsCard';
import { mountStatsPanel } from './hud/statsPanel';
import { mountJournalPanel } from './hud/journalPanel';
import { mountLoadingScreen } from './hud/loadingScreen';
import { createIntroLaunch } from './introLaunch';
import { mountHome } from './hud/homeScreen';
import { createAudioStore } from './audioSettings';
import { safeStorage } from './safeStorage';
import { showGpuLost, watchGpuLoss } from './gpuLost';
import { mountAudioControls } from './hud/audioControls';
import { mountHomeSound } from './hud/homeSound';
import { createWorkSounds } from './impacts/workSounds';
import { mountTooltip } from './hud/tooltip';
import { paintIcons } from './hud/icons';
import { prefetchModels } from './mocup/blockout/modelPrefetch';
import { lateModelUrls, runBodies, runModelUrls } from './mocup/scene/runModels';
import { createWarmup, type Warmup } from './mocup/warmup';
import { paintColonyAgentMarks } from './mocup/agentMarksOverlay';
import { bindValleySelection } from './mocup/valleySelection';
import {
  loadMockupSettings,
  saveMockupSettings,
  type MockupSettings,
} from './mocup/mockupSettings';
import { paintVersion } from './version';
import { wakeGameKeys } from './typing';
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

  const { storage, lasting } = safeStorage();
  const audio = createAudioStore(storage);
  if (!isWebGpuAvailable()) {
    mountLoadingScreen().hide();
    mountHome(mountHomeSound(audio), audio, () => undefined, lasting).show(readGame(storage), WEBGPU_MISSING_MESSAGE);
    canvas.hidden = true;
    debug.hidden = true;
    return;
  }

  const loading = mountLoadingScreen();
  wakeGameKeys(false);
  // La question se pose pendant le chargement : la vallée se prépare derrière elle.
  const saved = readGame(storage);
  let colony = saved.status === 'ready' ? resumeColony(saved.colony) : openColony(Date.now() >>> 0);
  let journal = createJournal(colony, saved.status === 'ready' ? saved.journal : undefined);
  let launch = openLaunch({ savedRun: saved.status === 'ready' });
  // Le reste de la page n’est pas encore là : un choix fait tôt attend.
  const early: LaunchEvent[] = [];
  let send = (event: LaunchEvent): void => void early.push(event);
  const homeSound = mountHomeSound(audio);
  mountAudioControls(document.querySelector<HTMLElement>('#atelier-audio')!, audio);
  const home = mountHome(homeSound, audio, (answer) => {
    loading.show();
    send(answer === 'resume' ? 'resume' : 'newGame');
  }, lasting);
  loading.offerBreath(() => {
    loading.hide();
    home.light(saved, () => send('menuShown'));
    homeSound.enter();
  });
  const late = lateModelUrls(colony);
  const modelsReady = prefetchModels(runModelUrls(colony), (share) => loading.progress(share * MODELS_SHARE));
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
  project.expectBodies(runBodies(colony));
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

  let settings = loadMockupSettings(storage);
  project.applyMockupSettings(settings);

  const persist = (next: MockupSettings): void => {
    settings = next;
    saveMockupSettings(settings, storage);
    panel.sync(settings, project);
  };

  const journalPanel = mountJournalPanel(storage, () => {
    statsPanel.setOpen(false);
    if (settings.panelOpen) persist({ ...settings, panelOpen: false });
  });

  const keeper = createJournalKeeper(storage);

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
  const startOver = (): void => {
    colony = openColony(Date.now() >>> 0);
    journal = createJournal(colony);
    selected = null;
    draftInput.cancel();
    project.freshenGround();
    news.clear();
    warmup = createWarmup();
  };
  if (saved.status === 'ready') {
    keeper.resume(journal);
    if (saved.trails) project.restoreGroundTrails(saved.trails);
  }
  let introPlaying = false;
  const intro = createIntroLaunch(project, canvas, loading);
  /** Seul le ciel vit la nuit : à cette heure-là, la partie enverrait Awa et Tor se coucher. */
  const showMorning = (hour: number): void => {
    project.followColony({ ...colony, paused: false });
    project.setSkyHour(hour);
  };
  const openOnIntro = async (): Promise<void> => {
    introPlaying = true;
    await intro.play({ audio: audio.get(), morning: { hour: colony.hour, show: showMorning } });
    introPlaying = false;
    send('introOver');
  };
  let warnedUnsaved = !lasting;
  let warnedNoText = false;
  const keepGame = (): void => {
    // Hors d’une partie, celle qui est enregistrée reste celle du joueur.
    if (launch.stage !== 'game') return;
    if (colony.outcome !== 'playing') {
      eraseGame(storage);
      keeper.keepText(colony, journal);
      return;
    }
    if (!hasBegun(colony, journal)) return;
    const result = keeper.keepGame(colony, journal, project.groundTrails());
    if (result === 'refused' && !warnedUnsaved) {
      warnedUnsaved = true;
      journal.warn(colony, 'Ce navigateur refuse d’enregistrer la partie : elle sera perdue à la fermeture');
    }
    if (result === 'gameOnly' && !warnedNoText) {
      warnedNoText = true;
      journal.warn(colony, 'Le stockage du navigateur est plein : la partie est gardée, mais pas son journal en texte. Téléchargez-le pour le garder');
    }
  };
  const workSounds = createWorkSounds(audio);
  // Derrière le rideau ou l’accueil, la scène tourne sans que la partie se joue : personne ne l’entend.
  project.listenToStrikes((strike, ear) => {
    if (!warmup && launch.stage === 'game') workSounds.strike(strike, ear);
  });
  const dispatch = (command: GameCommand): void => {
    if (warmup || launch.stage !== 'game') return;
    const before = colony;
    colony = dispatchCommand(before, command).colony;
    journal.recordCommand(command, before, colony);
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
  const gameHud = document.querySelector<HTMLElement>('#game-hud')!;
  /** La partie en main : elle vaut mieux que la sauvegarde, que le navigateur a pu refuser. */
  const currentRun = (): SaveRead =>
    colony.outcome === 'playing' && hasBegun(colony, journal)
      ? { status: 'ready', colony, journal: journal.state(), trails: null }
      : { status: 'none' };
  send = (event) => {
    const next = stepLaunch(launch, event);
    launch = next.launch;
    // Derrière l’accueil et l’intro, le clavier ne doit rien atteindre.
    gameHud.inert = launch.stage !== 'game';
    wakeGameKeys(!gameHud.inert);
    switch (next.effect) {
      case 'clearValley':
        loading.show();
        return startOver();
      case 'prepareIntro':
        return intro.prepare();
      case 'playIntro':
        loading.show();
        return void openOnIntro();
      case 'openNewGame':
        eraseGame(storage);
        workSounds.prepare();
        return loading.hide();
      case 'enterGame':
        workSounds.prepare();
        return loading.hide();
      case 'showHome':
        homeSound.enter();
        return home.show(currentRun());
    }
  };
  gameHud.inert = true;
  for (const event of early) send(event);
  const goHome = (): void => {
    keepGame();
    colony = resumeColony(colony);
    send('goHome');
  };
  bindGameHudEvents({ onReplay: () => send('newGame'), onHome: goHome });
  // Fermer l’onglet, changer d’application ou recharger : la partie se range à chaque fois.
  window.addEventListener('pagehide', keepGame);
  document.addEventListener('visibilitychange', () => {
    homeSound.hide(document.hidden);
    if (document.hidden) keepGame();
  });
  let gpuLost = false;
  watchGpuLoss(GPUManager.instance.device, () => {
    keepGame();
    gpuLost = true;
    gameHud.inert = true;
    wakeGameKeys(false);
    project.stopNav();
    showGpuLost(!warnedUnsaved);
  });
  paintIcons(document);
  mountTooltip();
  hud.sync(colony);
  project.followColony(colony);

  let lateAsked = false;
  /** Un corps à la fois, et jamais pendant une cut scene : le chargement de fond ne saccade pas l’image. */
  const betweenShots = async (): Promise<void> => {
    do await new Promise((resolve) => setTimeout(resolve, 200));
    while (introPlaying || project.hasGuest());
  };
  const loadLate = (): void => {
    if (lateAsked) return;
    lateAsked = true;
    // Ce qui manque encore se chargera quand la partie le demandera.
    project.loadLate(late, betweenShots).catch((error) => console.warn('Chargement de fond interrompu', error));
  };

  let lastTick = performance.now();
  const follow = (): void => {
    if (gpuLost) return;
    const now = performance.now();
    if (introPlaying || project.hasGuest()) {
      // Une cut scene tient la vallée : le temps de la partie attend.
      lastTick = now;
      requestAnimationFrame(follow);
      return;
    }
    if (warmup) {
      const seconds = (now - lastTick) / 1000;
      lastTick = now;
      // Derrière le rideau la scène tourne sans que la partie avance : chacun y prend sa pose avant la pause.
      project.followColony({ ...colony, paused: false });
      if (warmup.tick(project.isSceneSettled(), seconds)) {
        warmup = null;
        loading.progress(1);
        send('valleyReady');
        loadLate();
      }
      requestAnimationFrame(follow);
      return;
    }
    if (launch.stage !== 'game') {
      lastTick = now;
      project.followColony(colony);
      requestAnimationFrame(follow);
      return;
    }
    const step = stepGame(colony, Math.min(0.1, (now - lastTick) / 1000));
    journal.recordStep(colony, step.colony, step.events);
    const over = colony.outcome === 'playing' && step.colony.outcome !== 'playing';
    colony = step.colony;
    if (colony.outcome === 'playing') news.tell(newsOf(colony, step.events, journal.days));
    else news.clear();
    if (over || step.events.some((event) => event.type === 'daySettled')) keepGame();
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
    keeper.follow(journal);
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

void boot().catch((error: unknown) => {
  const status = document.querySelector<HTMLElement>('#status');
  if (!status) return;
  for (const cover of document.querySelectorAll<HTMLElement>('#loading, #home')) cover.hidden = true;
  status.hidden = false;
  status.textContent = error instanceof Error ? error.message : 'La maquette n’a pas pu démarrer.';
});
