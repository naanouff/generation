import { loudnessOf, trackLevels, type AudioSettings } from '../../audioSettings';
import type { ValleyProject } from '../../mocup/ValleyProject';
import { evaluateSequence, sequenceDuration, shotStart, type SequenceFrame } from '../evaluate';
import { FRAME_ASPECT } from '../framing';
import type { Sequence } from '../sequence';
import { CinematicStage, type StageOptions } from '../stage/CinematicStage';
import { applyShotCamera, readFreeCamera } from '../stage/shotCamera';
import { breakDawn, mountNight, type FirstMorning, type GameView, type NightLayer } from './dawn';
import { duskAt, glideView, withDusk } from './nightfall';
import { loadIntro, loadSounds, orSkipped } from './intro';
import { mountPictureOverlay } from './pictureOverlay';
import { SequencePlayer, type PlayEnd } from './sequencePlayer';
import { readSound } from '../../soundPack';
import { SoundPlayer } from './soundPlayer';
import './cutScene.css';

/** Au-delà, en images, une préparation qui traîne n’empêche plus de jouer. */
const LONGEST_REHEARSAL = 120;

export type PlayOptions = {
  /** Les volumes et les sous-titres du joueur. */
  audio: AudioSettings;
  /** Lève le rideau. */
  onReady: () => void;
  /** La partie sur laquelle la nuit s’ouvre. */
  morning: FirstMorning;
};

/** L’intro montée dans la vallée, prête à partir. Elle tient la vallée jusqu’à ce qu’elle soit jouée. */
export type ReadyIntro = {
  sequence: Sequence;
  stage: CinematicStage;
  sounds: SoundPlayer;
  /** La vue du jeu, avant que la scène ne prenne la caméra : c’est là qu’il faut la rendre. */
  gameView: GameView | null;
  release: () => Promise<void>;
};

/** Prépare l’intro derrière l’accueil ou le rideau. `skip` : le joueur passe, avant ou pendant ; rien ne le retient. */
export async function prepareIntro(valley: ValleyProject, skip: AbortSignal): Promise<ReadyIntro | 'skipped'> {
  const sequence = await orSkipped(loadIntro(), skip);
  if (sequence === 'skipped') return sequence;
  const gameView = readFreeCamera(valley.grounds().engine);
  const sounds = new SoundPlayer(readSound);
  const undo: (() => void | Promise<void>)[] = [() => sounds.close()];
  const release = async (): Promise<void> => {
    for (const step of undo.splice(0).reverse()) await step();
  };
  try {
    const hearing = loadSounds(sounds, sequence);
    const stage = await mountUnlessSkipped(valley, skip);
    if (stage !== 'skipped') {
      undo.push(() => stage.unmount());
      const missing = await orSkipped(hearing, skip);
      if (missing !== 'skipped') {
        if (missing.length > 0) console.error(`Sons absents : ${missing.join(', ')}`);
        await rehearse(valley, stage, sequence, skip);
        if (!skip.aborted) return { sequence, stage, sounds, gameView, release };
      }
    }
  } catch (error) {
    await release();
    throw error;
  }
  await release();
  return 'skipped';
}

/** Joue l’intro, puis la nuit, et rend la vallée au jeu. Quoi qu’il arrive, elle finit : la partie s’ouvre. */
export async function playIntro(valley: ValleyProject, canvas: HTMLCanvasElement, preparing: Promise<ReadyIntro | 'skipped'>, skip: AbortController, options: PlayOptions): Promise<PlayEnd> {
  const night = mountNight();
  // Au-dessus de tout, et jusqu’au matin.
  offerSkip(night.root, () => skip.abort());
  try {
    const intro = await preparing;
    if (intro === 'skipped') return intro;
    const { sequence, gameView: to } = intro;
    let end: PlayEnd;
    try {
      end = skip.signal.aborted ? 'skipped' : await playSequence(valley, canvas, intro, night, skip.signal, options);
    } finally {
      await intro.release();
    }
    const from = evaluateSequence(sequence, sequenceDuration(sequence)).camera;
    if (end === 'ended' && from && to) await breakDawn(valley, night, { from, to }, options.morning, skip.signal);
    return end;
  } catch (error) {
    console.error(error);
    return 'failed';
  } finally {
    night.remove();
  }
}

/** Une scène passée pendant son montage finit de se défaire seule, derrière la partie. */
async function mountUnlessSkipped(valley: ValleyProject, skip: AbortSignal): Promise<CinematicStage | 'skipped'> {
  const mounting = CinematicStage.mount(valley, undefined, skip);
  // Passée, elle se refuse elle-même : ce n’est pas une panne.
  mounting.catch(() => undefined);
  const stage = await orSkipped(mounting, skip);
  if (stage === 'skipped') void mounting.then((late) => late.unmount()).catch(() => undefined);
  return stage;
}

function stageOptions(sequence: Sequence): StageOptions {
  return { mode: 'shot', aspect: FRAME_ASPECT, sets: sequence.sets, hidden: new Set(), raw: false, paintedCostumes: false };
}

async function playSequence(valley: ValleyProject, canvas: HTMLCanvasElement, { sequence, stage, sounds, gameView }: ReadyIntro, night: NightLayer, skip: AbortSignal, { audio, onReady }: PlayOptions): Promise<PlayEnd> {
  const options = stageOptions(sequence);
  const undo: (() => void)[] = [];
  // Le clic qui demande la partie vient d’avoir lieu : le navigateur accorde le son.
  sounds.wake();
  const mix = (share: number): void => sounds.mix(loudnessOf(audio) * share, new Set(), trackLevels(audio));
  mix(1);
  try {
    undo.push(frameScene());
    const host = Object.assign(document.createElement('div'), { className: 'cut-scene' });
    document.body.append(host);
    const overlay = mountPictureOverlay(host, audio);
    undo.push(() => host.remove());
    // Le cadre vient de changer de taille : les premières images se dessinent derrière le rideau.
    await settleFrames(valley, () => stage.showFrame(evaluateSequence(sequence, 0), options), skip);
    if (skip.aborted) return 'skipped';
    const end = sequenceDuration(sequence);
    let shown = 0;
    undo.push(valley.onDrawn(() => overlay.keep(sequence, shown, canvas)));
    const player = new SequencePlayer({
      // Le soir prolonge la dernière image : Awa et Tor y vivent encore.
      sequence: withDusk(sequence),
      sounds,
      show: (frame, time) => {
        shown = time;
        stage.showFrame(frame, options);
        overlay.draw(sequence, time);
        // La musique s’éteint avec le jour.
        if (time > end) mix(1 - fallNight(stage, valley, frame, time - end, gameView, night));
      },
    });
    const onHide = (): void => player.pause(document.hidden);
    // Sans geste du joueur, le navigateur refuse le son : le premier le rend.
    const onGesture = (): void => void sounds.wake();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pointerdown', onGesture);
    undo.push(() => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pointerdown', onGesture);
    });
    onHide();
    const playing = player.play();
    skip.addEventListener('abort', () => player.skip(), { once: true });
    onReady();
    return await playing;
  } finally {
    for (const step of undo.reverse()) step();
  }
}

/** Le soleil se couche pendant que la caméra part vers la vue du jeu. Rend la part du noir. */
function fallNight(stage: CinematicStage, valley: ValleyProject, frame: SequenceFrame, seconds: number, to: GameView | null, night: NightLayer): number {
  const { hour, dark, glide } = duskAt(seconds, frame.shot.ambiance.hour);
  stage.passTime(hour);
  if (frame.camera && to) applyShotCamera(valley.grounds().engine, glideView(frame.camera, to, glide));
  night.darken(dark);
  return dark;
}

/** « Passer » paraît au premier mouvement de souris. */
function offerSkip(host: HTMLElement, onSkip: () => void): void {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'cut-scene-skip', textContent: 'Passer', hidden: true, onclick: onSkip });
  host.append(button);
  host.addEventListener('pointermove', () => (button.hidden = false), { once: true });
}

/** Le cadre de la scène, et ce qui rend la page au jeu. Le moteur relit la taille du canvas quand la fenêtre change. */
function frameScene(): () => void {
  const show = (playing: boolean): void => {
    document.body.classList.toggle('is-cut-scene', playing);
    window.dispatchEvent(new Event('resize'));
  };
  show(true);
  return () => show(false);
}

/** Montre une fois le début de chaque plan, derrière le rideau : ses shaders se préparent là, et non à sa coupe. */
async function rehearse(valley: ValleyProject, stage: CinematicStage, sequence: Sequence, skip: AbortSignal): Promise<void> {
  const options = stageOptions(sequence);
  for (const index of [...sequence.shots.keys(), 0]) {
    const frame = evaluateSequence(sequence, shotStart(sequence, index));
    await settleFrames(valley, () => stage.showFrame(frame, options), skip);
  }
}

/** Dessine la même image jusqu’à ce que rien ne s’y prépare plus. */
async function settleFrames(valley: ValleyProject, draw: () => void, skip: AbortSignal): Promise<void> {
  const { pipelineManager } = valley.grounds().engine;
  for (let drawn = 0; !skip.aborted && (drawn < 3 || (pipelineManager.hasPendingCompilations() && drawn < LONGEST_REHEARSAL)); drawn += 1) {
    draw();
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}
