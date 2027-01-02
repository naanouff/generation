import { describe, expect, it } from 'vitest';
import { createAudioStore } from '../../src/audioSettings';
import type { Gesture } from '../../src/impacts/gestures';
import { computedTake } from '../../src/impacts/noises';
import { createWorkSounds, nearness } from '../../src/impacts/workSounds';
import { WORK_TAKES } from '../../src/impacts/workTakes';

const GESTURES = Object.keys(WORK_TAKES) as Gesture[];
const RATE = 48000;
const ear = { x: 0, y: 0, z: 0, right: { x: 1, z: 0 } };
const settled = () => new Promise((done) => setTimeout(done, 20));

function stage(read: (file: string) => Promise<ArrayBuffer>) {
  const played: { buffer: unknown; volume: number; pan: number; end: () => void }[] = [];
  const gains: { gain: { value: number } }[] = [];
  const linked = <T extends object>(node: T) => Object.assign(node, { connect: (to: unknown) => to, disconnect: () => undefined });
  const context = {
    currentTime: 0,
    sampleRate: 8000,
    state: 'running',
    destination: {},
    createGain: () => { const node = linked({ gain: { value: 1 } }); gains.push(node); return node; },
    createStereoPanner: () => { const node = linked({ pan: { value: 0 } }); pans.push(node); return node; },
    createBuffer: () => ({ computed: true, copyToChannel: () => undefined }),
    createBufferSource: () => {
      const source = linked({
        buffer: null as unknown, playbackRate: { value: 1 }, onended: () => undefined,
        start: () => played.push({ buffer: source.buffer, volume: gains.at(-1)!.gain.value, pan: pans.at(-1)!.pan.value, end: () => source.onended() }),
      });
      return source;
    },
    decodeAudioData: async (bytes: ArrayBuffer) => ({ size: bytes.byteLength }),
  };
  const pans: { pan: { value: number } }[] = [];
  const audio = createAudioStore({ getItem: () => null, setItem: () => undefined });
  const sounds = createWorkSounds(audio, () => context as unknown as AudioContext, read, () => 0.5);
  return { sounds, played, context, audio, bus: () => gains[0]!.gain.value };
}
const missing = () => Promise.reject(new Error('absent'));
const axe = (x: number) => ({ gesture: 'axe' as const, x, y: 0, z: 0, strength: 1 });

describe('the computed noises', () => {
  it('strike at once, fade to silence and never saturate', () => {
    for (const gesture of GESTURES) {
      const take = computedTake(gesture, 0, RATE);
      const loudest = take.reduce((top, value) => Math.max(top, Math.abs(value)), 0);
      expect(loudest).toBeCloseTo(0.5, 2);
      expect(Math.abs(take.at(-1)!)).toBeLessThan(1e-3);
      const energy = (from: number, to: number) => take.slice(from * take.length, to * take.length).reduce((sum, value) => sum + value * value, 0);
      expect(energy(0, 0.7)).toBeGreaterThan(energy(0.7, 1) * 5);
    }
  });

  it('change from one take to the next, and come back the same', () => {
    expect(computedTake('axe', 1, RATE)).toEqual(computedTake('axe', 1, RATE));
    expect(computedTake('axe', 1, RATE)).not.toEqual(computedTake('axe', 2, RATE));
  });
});

describe('the sounds of work', () => {
  it('are the takes of the intro when they are there', async () => {
    const { sounds, played } = stage(async () => new ArrayBuffer(7));
    sounds.prepare();
    await settled();
    sounds.strike(axe(5), ear);
    expect(played[0]!.buffer).toEqual({ size: 7 });
  });

  it('are computed when the bank is missing', async () => {
    const { sounds, played } = stage(missing);
    sounds.prepare();
    await settled();
    sounds.strike(axe(5), ear);
    expect(played[0]!.buffer).toMatchObject({ computed: true });
  });

  it('fade with distance and come from their side', async () => {
    const { sounds, played, context } = stage(missing);
    sounds.prepare();
    await settled();
    sounds.strike(axe(5), ear);
    context.currentTime = 1;
    sounds.strike(axe(-25), ear);
    context.currentTime = 2;
    sounds.strike(axe(400), ear);
    expect(played).toHaveLength(2);
    expect(played[0]!.volume).toBeGreaterThan(played[1]!.volume);
    expect(played[0]!.pan).toBeGreaterThan(0);
    expect(played[1]!.pan).toBeLessThan(0);
    expect(nearness(0)).toBe(1);
  });

  it('stay few, whatever the crowd', async () => {
    const { sounds, played, context } = stage(missing);
    sounds.prepare();
    await settled();
    for (let at = 0; at < 30; at += 1) {
      context.currentTime = at;
      sounds.strike(axe(5), ear);
    }
    expect(played).toHaveLength(8);
    played[0]!.end();
    sounds.strike({ ...axe(5), gesture: 'pick' }, ear);
    expect(played).toHaveLength(9);
  });

  it('obey the volume of the noises and the mute', async () => {
    const { sounds, played, audio, bus } = stage(missing);
    sounds.strike(axe(5), ear);
    sounds.prepare();
    await settled();
    audio.change({ noise: 0.5, master: 0.5 });
    expect(bus()).toBe(0.25);
    audio.change({ muted: true });
    sounds.strike(axe(5), ear);
    expect(played).toHaveLength(0);
  });
});
