import { describe, expect, it } from 'vitest';
import { handleVoiceRequest, type VoiceMaker } from '../../src/avatarStudio/voiceStore';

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

  it('is only there while developing', async () => {
    const { default: config } = (await import('../../vite.config')) as { default: { plugins?: unknown[] } };
    const plugins = (config.plugins ?? []).flat() as { name?: string; apply?: unknown }[];
    expect(plugins.find((plugin) => plugin?.name === 'tison-avatar-voice')?.apply).toBe('serve');
  });
});
