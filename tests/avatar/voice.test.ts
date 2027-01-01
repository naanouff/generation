import { describe, expect, it } from 'vitest';
import { voiceOf } from '../../src/avatarStudio/castVoices';
import { handleVoiceRequest, voicesOf, type VoiceMaker } from '../../src/avatarStudio/voiceStore';

const maker: VoiceMaker = { voices: async () => ['one'], say: async (request) => request };
const ask = (patch: object) => handleVoiceRequest(maker, 'POST', JSON.stringify({ text: 'Karu', voice: 'one', pitch: 0.9, speed: 1, dry: 0.6, ...patch }));

describe('the voice of the avatar studio', () => {
  it('lists the voices of this machine, and says a sentence', async () => {
    expect(await handleVoiceRequest(maker, 'GET', '')).toEqual({ status: 200, body: '["one"]' });
    expect((await ask({})).status).toBe(200);
  });

  it('only says a sentence that is one, with a voice that is there', async () => {
    expect((await ask({ voice: '../secret' })).status).toBe(404);
    for (const wrong of [{ text: '' }, { text: 'a'.repeat(700) }, { pitch: 9 }, { speed: 'fast' }, { dry: 2 }]) expect((await ask(wrong)).status).toBe(400);
    expect((await handleVoiceRequest(maker, 'POST', 'nothing')).status).toBe(400);
  });

  it('tells apart the speakers of one file', () => {
    expect(voicesOf('duo', '{"speaker_id_map":{"M":0,"F":1}}')).toEqual(['duo#M', 'duo#F']);
    expect(voicesOf('solo', '{"speaker_id_map":{}}')).toEqual(['solo']);
  });

  it('gives the voice of Awa to women and the voice of Tor to men, or the first one installed', () => {
    const [awa, tor] = ['corps-awa', 'corps-tor'].map((body) => voiceOf(body, []));
    expect([awa!.voice, tor!.voice]).toEqual(['', '']);
    const installed = ['es_MX-ald-medium', 'es_ES-davefx-medium', 'es_ES-sharvard-medium#F'];
    expect(voiceOf('corps-tor', installed).voice).toBe('es_ES-davefx-medium');
    expect(voiceOf('corps-awa', installed).voice).toBe('es_ES-sharvard-medium#F');
    expect(voiceOf('corps-f-ancienne', installed).voice).toBe('es_ES-sharvard-medium#F');
    expect(voiceOf('corps-h-ancien', installed).voice).toBe('es_ES-davefx-medium');
    expect(voiceOf('corps-awa', ['one']).voice).toBe('one');
  });

  it('is only there while developing', async () => {
    const { default: config } = (await import('../../vite.config')) as { default: { plugins?: unknown[] } };
    const plugins = (config.plugins ?? []).flat() as { name?: string; apply?: unknown }[];
    expect(plugins.find((plugin) => plugin?.name === 'tison-avatar-voice')?.apply).toBe('serve');
  });
});
