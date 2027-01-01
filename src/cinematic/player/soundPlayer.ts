import { SOUND_TRACKS, type SoundCue, type SoundTrack } from '../sequence';
import { duckAt, DUCKED, fadeAt, soundFades, soundPosition, type SoundSpan } from '../sounds';

/** Un fichier prêt : sa durée, et sa force au fil du temps pour le dessiner. */
export type SoundFile = { duration: number; peaks: Float32Array };
type Voice = { source: AudioBufferSourceNode; volume: GainNode; heard: string };

/** Un son se programme un peu avant son heure : son attaque ne dépend pas de la cadence des images. */
const AHEAD = 0.2;
/** Plus d’écart que ça entre l’image et le son, en secondes : la tête de lecture a sauté, tout se recale. */
const DRIFT = 0.1;
/** Couper net ferait un clic. */
const RELEASE = 0.02;
/** Un volume qui suit l’image avance par marches : on les arrondit, en secondes. */
const GLIDE = 0.03;
export const PEAKS_PER_SECOND = 100;

export async function readSound(file: string): Promise<ArrayBuffer> {
  const response = await fetch(`/sounds/${file}`);
  if (!response.ok) throw new Error(`« ${file} » est introuvable (${response.status}).`);
  return response.arrayBuffer();
}

/** Joue les sons posés en suivant la tête de lecture. Muet en pause et tant que l’auteur n’a pas cliqué : le navigateur l’exige. */
export class SoundPlayer {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly tracks = new Map<SoundTrack, GainNode>();
  private readonly files = new Map<string, Promise<SoundFile>>();
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly voices = new Map<string, Voice>();
  /** L’heure de la séquence, moins celle du son. */
  private anchor: number | null = null;
  private sample: AudioBufferSourceNode | null = null;
  private loudness = 1;
  private muted: ReadonlySet<SoundTrack> = new Set();
  private levels: Partial<Record<SoundTrack, number>> = {};
  /** Ce que la voix laisse aux pistes qui s’effacent devant elle. */
  private ducked = 1;

  constructor(
    private readonly read: (file: string) => Promise<ArrayBuffer>,
    private readonly open: () => AudioContext = () => new AudioContext()
  ) {}

  /** À appeler depuis un geste de l’auteur. */
  public wake(): AudioContext {
    if (!this.context) {
      const context = this.open();
      this.context = context;
      this.master = context.createGain();
      this.master.connect(context.destination);
      for (const track of SOUND_TRACKS) {
        const gain = context.createGain();
        gain.connect(this.master);
        this.tracks.set(track, gain);
      }
      this.mix(this.loudness, this.muted, this.levels);
    }
    void this.context.resume();
    return this.context;
  }

  /** Le volume d’écoute, les pistes coupées et le volume de chacune : ils ne changent rien à la séquence. */
  public mix(loudness: number, muted: ReadonlySet<SoundTrack>, levels: Partial<Record<SoundTrack, number>> = {}): void {
    this.loudness = loudness;
    this.muted = muted;
    this.levels = levels;
    if (this.master) this.master.gain.value = loudness;
    for (const [track, gain] of this.tracks) gain.gain.value = this.levelOf(track);
  }

  private levelOf(track: SoundTrack): number {
    if (this.muted.has(track)) return 0;
    return (this.levels[track] ?? 1) * (DUCKED.includes(track) ? this.ducked : 1);
  }

  public load(file: string): Promise<SoundFile> {
    let loading = this.files.get(file);
    if (!loading) {
      loading = this.read(file)
        .then(decodeSound)
        .then((buffer) => {
          this.buffers.set(file, buffer);
          return { duration: buffer.duration, peaks: peaksOf(buffer) };
        });
      this.files.set(file, loading);
      // Un fichier absent pourra revenir : on retentera.
      loading.catch(() => this.files.delete(file));
    }
    return loading;
  }

  /** Ces fichiers, prêts à mixer. Un son absent manquerait dans le film : mieux vaut le dire. */
  public async loadAll(files: readonly string[]): Promise<ReadonlyMap<string, AudioBuffer>> {
    await Promise.all(files.map((file) => this.load(file)));
    return this.buffers;
  }

  /** À chaque image : ce qui doit s’entendre à cette heure s’entend, et rien d’autre. */
  public follow(spans: readonly SoundSpan[], time: number, playing: boolean): void {
    const { context } = this;
    if (!playing || !context || context.state !== 'running') return this.hush();
    const now = context.currentTime;
    // La sortie s’ouvre : son heure n’avance pas encore.
    if (now === 0) return;
    if (this.anchor === null || Math.abs(this.anchor + now - time) > DRIFT) {
      this.hush();
      this.anchor = time - now;
    }
    const heard = this.anchor + now;
    const ducked = this.muted.has('voice') || this.levels.voice === 0 ? 1 : duckAt(spans, heard);
    if (ducked !== this.ducked) {
      this.ducked = ducked;
      for (const track of DUCKED) this.tracks.get(track)!.gain.setTargetAtTime(this.levelOf(track), now, GLIDE);
    }
    const wanted = new Map(spans.filter(({ start, end }) => start < heard + AHEAD && end > heard).map((span) => [span.cue.id, span]));
    for (const [id, voice] of this.voices) {
      const span = wanted.get(id);
      if (!span || voice.heard !== signature(span)) this.release(id, voice);
      else voice.volume.gain.value = span.cue.volume;
    }
    for (const [id, span] of wanted) {
      const buffer = this.buffers.get(span.cue.file);
      if (buffer && !this.voices.has(id)) this.voices.set(id, this.start(context, buffer, span, heard));
    }
  }

  /** Des sons sont en cours : l’image doit alors rattraper une saccade, pour rester avec eux. */
  public sounding(): boolean {
    return this.voices.size > 0;
  }

  public hush(): void {
    for (const [id, voice] of this.voices) this.release(id, voice);
    this.anchor = null;
  }

  /** Rend la sortie audio et les sons décodés. */
  public close(): void {
    this.stopListening();
    this.hush();
    void this.context?.close();
    this.context = null;
    this.master = null;
    this.tracks.clear();
    this.buffers.clear();
    this.files.clear();
  }

  /** Fait entendre un fichier seul, avant de le poser. */
  public async listen(file: string, onEnd: () => void): Promise<void> {
    const context = this.wake();
    this.stopListening();
    await this.load(file);
    this.stopListening();
    const source = context.createBufferSource();
    source.buffer = this.buffers.get(file)!;
    source.connect(this.master!);
    source.onended = () => {
      if (this.sample === source) this.sample = null;
      onEnd();
    };
    source.start();
    this.sample = source;
  }

  public stopListening(): void {
    this.sample?.stop();
    this.sample = null;
  }

  private start(context: AudioContext, buffer: AudioBuffer, { cue, start }: SoundSpan, heard: number): Voice {
    return { ...startCue(context, buffer, { cue, start }, heard, this.tracks.get(cue.track)!), heard: signature({ cue, start }) };
  }

  private release(id: string, { source, volume }: Voice): void {
    const now = this.context!.currentTime;
    volume.gain.setTargetAtTime(0, now, RELEASE / 4);
    source.stop(now + RELEASE);
    this.voices.delete(id);
  }
}

/** Programme un son posé, avec ses fondus et son volume. `heard` est l’heure de la séquence en ce moment. */
export function startCue(context: BaseAudioContext, buffer: AudioBuffer, { cue, start }: Pick<SoundSpan, 'cue' | 'start'>, heard: number, output: AudioNode): Pick<Voice, 'source' | 'volume'> {
  const into = Math.max(0, heard - start);
  const when = context.currentTime + Math.max(0, start - heard);
  const end = when + cue.length - into;
  const { fadeIn, fadeOut } = soundFades(cue);

  const source = context.createBufferSource();
  const fade = context.createGain();
  const volume = context.createGain();
  source.buffer = buffer;
  source.loop = cue.loop;
  source.connect(fade).connect(volume).connect(output);
  volume.gain.value = cue.volume;
  fade.gain.setValueAtTime(fadeAt(cue, into), when);
  if (into < fadeIn) fade.gain.linearRampToValueAtTime(1, when + fadeIn - into);
  if (fadeOut > 0) {
    const falling = end - fadeOut;
    if (falling > when) fade.gain.setValueAtTime(1, falling);
    fade.gain.linearRampToValueAtTime(0, end);
  }
  source.start(when, soundPosition(cue, into, buffer.duration));
  source.stop(end);
  return { source, volume };
}

/** Tout ce qui oblige à relancer un son ; son volume, lui, se règle pendant qu’il joue. */
function signature({ cue, start }: Pick<SoundSpan, 'cue' | 'start'>): string {
  const { file, track, offset, length, fadeIn, fadeOut, loop }: SoundCue = cue;
  return JSON.stringify([file, track, start, offset, length, fadeIn, fadeOut, loop]);
}

/** Décode sans ouvrir la sortie audio : le navigateur la refuse avant un clic. */
export function decodeSound(bytes: ArrayBuffer): Promise<AudioBuffer> {
  return new OfflineAudioContext(1, 1, 48_000).decodeAudioData(bytes);
}

export function peaksOf(buffer: Pick<AudioBuffer, 'duration' | 'sampleRate' | 'numberOfChannels' | 'getChannelData'>): Float32Array {
  const peaks = new Float32Array(Math.ceil(buffer.duration * PEAKS_PER_SECOND));
  const step = buffer.sampleRate / PEAKS_PER_SECOND;
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const samples = buffer.getChannelData(channel);
    for (let index = 0; index < samples.length; index += 1) {
      const slot = Math.min(peaks.length - 1, Math.floor(index / step));
      const level = Math.abs(samples[index]!);
      if (level > peaks[slot]!) peaks[slot] = level;
    }
  }
  return peaks;
}
