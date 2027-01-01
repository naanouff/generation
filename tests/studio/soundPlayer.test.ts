import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addSound, soundSpans, updateSound } from '../../src/cinematic/sounds';
import type { Sequence } from '../../src/cinematic/sequence';
import { peaksOf, SoundPlayer } from '../../src/cinematic/player/soundPlayer';
import { sequenceFixture } from './sequenceFixture';

type Started = { when: number; offset: number; stops: number[] };

/** Une sortie audio dont on avance l’heure à la main. */
function fakeSound() {
  const started: Started[] = [];
  const param = () => ({ value: 1, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn() });
  const gains: { gain: ReturnType<typeof param>; connect: (next: unknown) => unknown }[] = [];
  const context = {
    currentTime: 10,
    state: 'running',
    destination: {},
    resume: async () => undefined,
    createGain: () => {
      const node = { gain: param(), connect: (next: unknown) => next };
      gains.push(node);
      return node;
    },
    createBufferSource: () => {
      const voice: Started = { when: -1, offset: -1, stops: [] };
      return {
        connect: (next: unknown) => next,
        start: (when: number, offset: number) => {
          voice.when = when;
          voice.offset = offset;
          started.push(voice);
        },
        stop: (when: number) => voice.stops.push(when),
      };
    },
  };
  return { context, started, gains };
}

const buffer = { duration: 3, sampleRate: 1000, numberOfChannels: 1, getChannelData: () => new Float32Array(3000).fill(0.5) };

beforeEach(() => {
  vi.stubGlobal(
    'OfflineAudioContext',
    class {
      decodeAudioData = async () => buffer;
    }
  );
});
afterEach(() => vi.unstubAllGlobals());

async function ready(sequence: Sequence) {
  const fake = fakeSound();
  const player = new SoundPlayer(async () => new ArrayBuffer(0), () => fake.context as unknown as AudioContext);
  await player.load('hache.wav');
  player.wake();
  const play = (time: number, at: Sequence = sequence, playing = true): void => player.follow(soundSpans(at), time, playing);
  return { ...fake, player, play };
}

const placed = (at: number): Sequence => addSound(sequenceFixture(), { file: 'hache.wav', duration: 3, at }).sequence;

describe('sound player', () => {
  it('books a sound just before its time, from its first sample', async () => {
    const { context, started, play } = await ready(placed(1));
    play(0);
    expect(started).toHaveLength(0);
    context.currentTime = 10.9;
    play(0.9);
    context.currentTime = 10.95;
    play(0.95);
    expect(started).toHaveLength(1);
    expect(started[0]!.when).toBeCloseTo(11);
    expect(started[0]!.offset).toBe(0);
    expect(started[0]!.stops[0]).toBeCloseTo(14);
  });

  it('joins a sound already under way, and starts again after a jump', async () => {
    const { context, started, play } = await ready(placed(1));
    play(2);
    expect(started[0]).toMatchObject({ when: 10, offset: 1 });
    context.currentTime = 10.1;
    play(3);
    expect(started[0]!.stops).toHaveLength(2);
    expect(started[1]!.offset).toBe(2);
  });

  it('gives its memory back once closed', async () => {
    const { context, player, play, started } = await ready(placed(1));
    play(2);
    const close = vi.fn(async () => undefined);
    Object.assign(context, { close });
    player.close();
    expect(close).toHaveBeenCalledOnce();
    expect(player.sounding()).toBe(false);
    play(2);
    expect(started).toHaveLength(1);
  });

  it('goes quiet on pause', async () => {
    const { started, player, play } = await ready(placed(1));
    play(2);
    play(2, undefined, false);
    expect(player.sounding()).toBe(false);
    expect(started[0]!.stops).toHaveLength(2);
  });

  it('turns the volume without cutting the sound', async () => {
    const sequence = placed(1);
    const { started, gains, play } = await ready(sequence);
    play(2);
    play(2, updateSound(sequence, 's-1', { volume: 0.25 }));
    expect(started).toHaveLength(1);
    expect(gains.at(-1)!.gain.value).toBe(0.25);
  });

  it('cuts a muted track', async () => {
    const { gains, player } = await ready(placed(1));
    player.mix(0.5, new Set(['ambience']));
    expect(gains.slice(0, 5).map(({ gain }) => gain.value)).toEqual([0.5, 1, 1, 0, 1]);
  });

  it('gives each track the volume the player chose, still lowered under a voice', async () => {
    const sequence = placed(1);
    const { gains, play, player } = await ready(updateSound(sequence, 's-1', { track: 'voice' }));
    player.mix(1, new Set(), { music: 0.4, voice: 0.8 });
    expect(gains.slice(1, 5).map(({ gain }) => gain.value)).toEqual([0.8, 0.4, 1, 1]);
    play(2);
    expect(gains[2]!.gain.setTargetAtTime.mock.calls[0]?.[0]).toBeCloseTo(0.2);
  });

  it('keeps the music up when the player turned the voices off', async () => {
    const { gains, play, player } = await ready(updateSound(placed(1), 's-1', { track: 'voice' }));
    player.mix(1, new Set(), { voice: 0 });
    play(2);
    expect(gains[2]!.gain.setTargetAtTime).not.toHaveBeenCalled();
  });

  it('lowers the music and the ambience under a voice, not the noises', async () => {
    const sequence = placed(1);
    const { gains, play } = await ready(updateSound(sequence, 's-1', { track: 'voice' }));
    play(2);
    expect(gains.slice(1, 5).map(({ gain }) => gain.setTargetAtTime.mock.calls[0]?.[0])).toEqual([undefined, 0.5, 0.5, undefined]);
  });

  it('measures the strength of a file over time', () => {
    const samples = new Float32Array(1000);
    samples[505] = -0.8;
    const peaks = peaksOf({ duration: 1, sampleRate: 1000, numberOfChannels: 1, getChannelData: () => samples });
    expect(peaks).toHaveLength(100);
    expect(peaks[50]).toBeCloseTo(0.8);
    expect(peaks[51]).toBe(0);
  });
});
