import { describe, expect, it, vi } from 'vitest';
import { AUDIO_KEY, createAudioStore, DEFAULT_AUDIO, loudnessOf, readAudio, trackLevels } from '../src/audioSettings';

function memory(text?: string): Pick<Storage, 'getItem' | 'setItem'> {
  const kept = new Map<string, string>(text === undefined ? [] : [[AUDIO_KEY, text]]);
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value) };
}

describe('audio settings', () => {
  it('starts with everything heard and written', () => {
    expect(readAudio(memory())).toEqual(DEFAULT_AUDIO);
  });

  it('keeps what the player chose for the next visit, and says it changed', () => {
    const storage = memory();
    const store = createAudioStore(storage);
    const heard = vi.fn();
    store.onChange(heard);
    store.change({ music: 0.3, subtitles: false });
    expect(readAudio(storage)).toEqual({ ...DEFAULT_AUDIO, music: 0.3, subtitles: false });
    expect(heard).toHaveBeenCalledWith(store.get());
  });

  it('falls back on what it cannot read, value by value', () => {
    expect(readAudio(memory('abîmé'))).toEqual(DEFAULT_AUDIO);
    expect(readAudio(memory('null'))).toEqual(DEFAULT_AUDIO);
    expect(readAudio(memory('{"music":"fort","voice":7,"noise":0.5}'))).toEqual({ ...DEFAULT_AUDIO, voice: 1, noise: 0.5 });
  });

  it('works for this visit when the browser refuses to keep it', () => {
    const closed = () => {
      throw new Error('fermé');
    };
    const store = createAudioStore({ getItem: closed, setItem: closed });
    store.change({ muted: true });
    expect(loudnessOf(store.get())).toBe(0);
  });

  it('counts backgrounds and effects as noises', () => {
    expect(trackLevels({ ...DEFAULT_AUDIO, noise: 0.2, music: 0.6 })).toEqual({ music: 0.6, voice: 1, ambience: 0.2, sfx: 0.2 });
  });
});
