import { SOUND_TRACKS } from '../../cinematic/sequence';
import { duckAt, DUCKED, type SoundSpan } from '../../cinematic/sounds';
import { startCue } from '../../cinematic/player/soundPlayer';
import { AAC_FRAME, type AudioTrack, type Sample } from './mp4';

const RATE = 48_000;
const CHANNELS = 2;
/** Le plus que Chrome accepte en AAC. */
const BITRATE = 192_000;
/** Points par seconde pour la musique qui s’efface sous une voix. */
const DUCK_STEPS = 100;

/** Mixe d’une traite, sans attendre : les mêmes sons, fondus et volumes qu’à l’écoute. Couper une piste pour écouter ne la retire pas du film. */
export async function mixSounds(spans: readonly SoundSpan[], buffers: ReadonlyMap<string, AudioBuffer>, { from, to }: { from: number; to: number }): Promise<AudioBuffer> {
  const context = new OfflineAudioContext(CHANNELS, Math.round((to - from) * RATE), RATE);
  const ducked = Float32Array.from({ length: Math.ceil((to - from) * DUCK_STEPS) + 1 }, (_, step) => duckAt(spans, from + step / DUCK_STEPS));
  const tracks = new Map(
    SOUND_TRACKS.map((track) => {
      const gain = context.createGain();
      if (DUCKED.includes(track)) gain.gain.setValueCurveAtTime(ducked, 0, to - from);
      gain.connect(context.destination);
      return [track, gain];
    })
  );
  for (const span of spans) {
    const buffer = buffers.get(span.cue.file);
    if (buffer && span.start < to && span.end > from) startCue(context, buffer, span, from, tracks.get(span.cue.track)!);
  }
  return context.startRendering();
}

export async function encodeSound(mix: AudioBuffer): Promise<{ track: AudioTrack; samples: Sample[] }> {
  const samples: Sample[] = [];
  let description: Uint8Array | null = null;
  let failure: Error | null = null;
  const encoder = new AudioEncoder({
    output: (chunk, metadata) => {
      const { description: told } = metadata?.decoderConfig ?? {};
      if (told) description = bytesOf(told);
      const bytes = new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      samples.push({ bytes, key: true });
    },
    error: (error) => (failure = error),
  });
  encoder.configure({ codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: CHANNELS, bitrate: BITRATE });
  for (let at = 0; at < mix.length; at += AAC_FRAME) {
    const length = Math.min(AAC_FRAME, mix.length - at);
    const data = new Float32Array(length * CHANNELS);
    for (let channel = 0; channel < CHANNELS; channel += 1) data.set(mix.getChannelData(channel).subarray(at, at + length), channel * length);
    const part = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfChannels: CHANNELS, numberOfFrames: length, timestamp: Math.round((at / RATE) * 1e6), data });
    encoder.encode(part);
    part.close();
  }
  await encoder.flush();
  encoder.close();
  if (failure) throw failure;
  if (!description) throw new Error('Le son n’a pas pu être encodé.');
  return { track: { rate: RATE, channels: CHANNELS, bitrate: BITRATE, description, length: mix.length }, samples };
}

export function bytesOf(source: AllowSharedBufferSource): Uint8Array {
  return ArrayBuffer.isView(source) ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength).slice() : new Uint8Array(source).slice();
}
