import { evaluateSequence, shotStart } from '../../cinematic/evaluate';
import type { Sequence } from '../../cinematic/sequence';
import type { SoundSpan } from '../../cinematic/sounds';
import type { CinematicProject } from '../../cinematic/stage/CinematicProject';
import type { StageClock } from '../../cinematic/stage/stageClock';
import { veilAt } from '../../cinematic/transitions';
import { Composer } from './composer';
import { ExportFile } from './exportFile';
import { Mp4Writer, type Sample } from './mp4';
import { bytesOf, encodeSound, mixSounds } from './soundtrack';

export type PictureSize = { width: number; height: number };
type Scene = { project: CinematicProject; canvas: HTMLCanvasElement; sequence: Sequence; size: PictureSize; text: boolean };
export type Film = Scene & {
  fps: number;
  range: { from: number; to: number };
  spans: readonly SoundSpan[];
  buffers: ReadonlyMap<string, AudioBuffer>;
  name: string;
  /** Appelé à chaque image, avec la part faite. */
  onProgress: (done: number) => void;
  signal: AbortSignal;
};

/** Avant la première image, la pluie, la fumée et les cheveux prennent leur place, en secondes. */
const SETTLING = 1.5;
const SETTLING_STEP = 1 / 30;
/** Bits par pixel : de quoi garder la neige et la pluie nettes. Soixante mégabits par seconde en 4K 60. */
const BITS_PER_PIXEL = 0.12;
/** Images confiées d’avance à l’encodeur. */
const AHEAD = 4;
/** Secondes entre deux images complètes : on se déplace vite dans le film. */
const KEY_EVERY = 1;
const NOTHING: ReadonlySet<string> = new Set();

/** Écrit le film dans le dossier des exports, image par image. Interrompu, il ne laisse pas de fichier. */
export async function shootFilm(film: Film): Promise<void> {
  const { project, canvas, size, fps, range, signal } = film;
  const count = Math.max(1, Math.round((range.to - range.from) * fps));
  const to = range.from + count / fps;
  const mix = await mixSounds(film.spans, film.buffers, { from: range.from, to });
  const file = new ExportFile(film.name);
  const writer = new Mp4Writer(file.write, fps, await encodeSound(mix));
  const images = await openEncoder(size, fps);
  const composer = composerOf(film);
  const clock = project.takeClock(size);
  try {
    await writer.open();
    await settle(film, clock, composer, range.from);
    for (let index = 0; index < count; index += 1) {
      signal.throwIfAborted();
      const time = range.from + index / fps;
      show(film, time);
      await clock.draw(1 / fps, () => composer.compose(canvas, time));
      await images.add(composer.canvas, index);
      for (const sample of images.take()) await writer.addImage(sample);
      film.onProgress((index + 1) / count);
    }
    const description = await images.finish();
    for (const sample of images.take()) await writer.addImage(sample);
    await writer.close({ ...size, fps, description });
    await file.flush();
  } catch (error) {
    images.drop();
    await file.remove();
    throw error;
  } finally {
    clock.release();
  }
}

/** Une image seule, en PNG. */
export async function shootPhoto(scene: Scene & { time: number; name: string }): Promise<void> {
  const composer = composerOf(scene);
  const clock = scene.project.takeClock(scene.size);
  try {
    await settle(scene, clock, composer, scene.time);
    show(scene, scene.time);
    await clock.draw(SETTLING_STEP, () => composer.compose(scene.canvas, scene.time));
  } finally {
    clock.release();
  }
  const blob = await new Promise<Blob | null>((resolve) => composer.canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('L’image n’a pas pu être encodée.');
  const file = new ExportFile(scene.name);
  await file.write(new Uint8Array(await blob.arrayBuffer()), 0);
  await file.flush();
}

function composerOf({ canvas, sequence, size, text }: Scene): Composer {
  return new Composer(sequence, size, { text, font: getComputedStyle(canvas.parentElement ?? document.body).fontFamily });
}

function show({ project, sequence, size }: Scene, time: number): void {
  project.showFrame(evaluateSequence(sequence, time), {
    mode: 'shot',
    aspect: size.width / size.height,
    sets: sequence.sets,
    hidden: NOTHING,
    outlined: null,
    hovered: null,
    raw: false,
    paintedCostumes: false,
    gizmo: false,
  });
}

/** Laisse la scène s’installer. Si l’on part au milieu d’un fondu enchaîné, l’image qui s’efface se prend d’abord. */
async function settle(scene: Scene, clock: StageClock, composer: Composer, time: number): Promise<void> {
  const wait = async (at: number, take?: () => void): Promise<void> => {
    for (let spent = 0; spent < SETTLING; spent += SETTLING_STEP) {
      show(scene, at);
      await clock.draw(SETTLING_STEP, take);
    }
  };
  const veil = veilAt(scene.sequence, time);
  if (veil?.kind === 'dissolve') await wait(shotStart(scene.sequence, veil.from + 1) - 1e-3, () => composer.keep(scene.canvas, veil.from));
  await wait(time);
}

type ImageEncoder = {
  add(canvas: HTMLCanvasElement, index: number): Promise<void>;
  take(): Sample[];
  /** Rend la description du flux. */
  finish(): Promise<Uint8Array>;
  drop(): void;
};

async function openEncoder(size: PictureSize, fps: number): Promise<ImageEncoder> {
  let ready: Sample[] = [];
  let description: Uint8Array | null = null;
  let failure: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, metadata) => {
      const { description: told } = metadata?.decoderConfig ?? {};
      if (told) description = bytesOf(told);
      const bytes = new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      ready.push({ bytes, key: chunk.type === 'key' });
    },
    error: (error) => (failure = error),
  });
  encoder.configure(await encoderConfig(size, fps));
  const check = (): void => {
    if (failure) throw failure;
  };
  return {
    async add(canvas, index) {
      check();
      const image = new VideoFrame(canvas, { timestamp: Math.round((index / fps) * 1e6), duration: Math.round(1e6 / fps) });
      encoder.encode(image, { keyFrame: index % (fps * KEY_EVERY) === 0 });
      image.close();
      while (encoder.encodeQueueSize > AHEAD) {
        check();
        await new Promise((resolve) => setTimeout(resolve, 1));
      }
    },
    take() {
      const samples = ready;
      ready = [];
      return samples;
    },
    async finish() {
      await encoder.flush();
      check();
      encoder.close();
      if (!description) throw new Error('La vidéo n’a pas pu être encodée.');
      return description;
    },
    drop() {
      if (encoder.state !== 'closed') encoder.close();
    },
  };
}

/** La carte graphique d’abord. En 4K 60, Chrome la refuse, mais l’accepte si on lui annonce 30 images par seconde : elle suit très bien. */
async function encoderConfig({ width, height }: PictureSize, fps: number): Promise<VideoEncoderConfig> {
  const bitrate = Math.round(width * height * fps * BITS_PER_PIXEL);
  const base: VideoEncoderConfig = { codec: 'avc1.640034', width, height, bitrate, framerate: fps, bitrateMode: 'variable', avc: { format: 'avc' } };
  const tries: VideoEncoderConfig[] = [
    { ...base, hardwareAcceleration: 'prefer-hardware' },
    { ...base, hardwareAcceleration: 'prefer-hardware', framerate: 30 },
    base,
  ];
  for (const config of tries) if ((await VideoEncoder.isConfigSupported(config)).supported) return config;
  throw new Error('Ce navigateur ne sait pas encoder de vidéo à cette taille.');
}
