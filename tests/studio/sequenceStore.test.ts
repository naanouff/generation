import { describe, expect, it } from 'vitest';
import { serializeSequence } from '../../src/cinematic/sequence';
import { handleModelRequest, handleSequenceRequest, handleSoundRequest, type SequenceFiles } from '../../src/studio/sequenceStore';
import { sequenceFixture } from './sequenceFixture';

function memoryFiles(initial: Record<string, string> = {}): SequenceFiles & { files: Map<string, string> } {
  const files = new Map(Object.entries(initial));
  return {
    files,
    read: async (name) => files.get(name) ?? null,
    write: async (name, text) => void files.set(name, text),
    list: async () => [...files.keys()],
  };
}

describe('sequence store', () => {
  it('lists the sequences of the folder', async () => {
    const files = memoryFiles({ 'intro.sequence.json': '{}', 'notes.txt': '' });
    const response = await handleSequenceRequest(files, 'GET', '/__studio/sequences');
    expect(JSON.parse(response.body)).toEqual(['intro']);
  });

  it('reads a sequence by id', async () => {
    const text = serializeSequence(sequenceFixture());
    const response = await handleSequenceRequest(memoryFiles({ 'intro.sequence.json': text }), 'GET', '/__studio/sequences/intro');
    expect(response).toEqual({ status: 200, body: text });
  });

  it('answers 404 for a missing sequence', async () => {
    const response = await handleSequenceRequest(memoryFiles(), 'GET', '/__studio/sequences/intro');
    expect(response.status).toBe(404);
  });

  it('writes a valid sequence in its canonical form', async () => {
    const files = memoryFiles();
    const body = JSON.stringify(sequenceFixture());
    const response = await handleSequenceRequest(files, 'PUT', '/__studio/sequences/intro', body);
    expect(response.status).toBe(200);
    expect(files.files.get('intro.sequence.json')).toBe(serializeSequence(sequenceFixture()));
  });

  it('refuses to write an invalid sequence', async () => {
    const files = memoryFiles();
    const response = await handleSequenceRequest(files, 'PUT', '/__studio/sequences/intro', '{"version":9}');
    expect(response.status).toBe(422);
    expect(files.files.size).toBe(0);
  });

  it('refuses a sequence whose id does not match its address', async () => {
    const response = await handleSequenceRequest(memoryFiles(), 'PUT', '/__studio/sequences/other', JSON.stringify(sequenceFixture()));
    expect(response.status).toBe(422);
  });

  it('refuses an id that could leave the folder', async () => {
    const response = await handleSequenceRequest(memoryFiles(), 'GET', '/__studio/sequences/..%2Fsecret');
    expect(response.status).toBe(400);
  });
});

describe('model store', () => {
  const glb = new TextEncoder().encode('glTF....');
  const folder = (names: string[]) => ({
    list: async () => [...names],
    add: async (name: string) => !names.includes(name) && names.push(name) > 0,
  });

  it('adds a model once and never overwrites it', async () => {
    const files = folder(['a.glb']);
    expect((await handleModelRequest(files, 'PUT', '/__studio/models/menhir', glb)).status).toBe(200);
    expect((await handleModelRequest(files, 'PUT', '/__studio/models/menhir', glb)).status).toBe(409);
    expect(JSON.parse((await handleModelRequest(files, 'GET', '/__studio/models', glb)).body)).toEqual(['a.glb', 'menhir.glb']);
  });

  it('refuses other files and paths outside the folder', async () => {
    const files = folder([]);
    expect((await handleModelRequest(files, 'PUT', '/__studio/models/menhir', new Uint8Array(8))).status).toBe(422);
    expect((await handleModelRequest(files, 'PUT', '/__studio/models/../menhir', glb)).status).toBe(400);
    expect((await handleModelRequest(files, 'PUT', '/__studio/models/corps-f-geant', glb)).status).toBe(400);
  });
});

describe('sound store', () => {
  const wav = new TextEncoder().encode('RIFF....');
  const folder = (names: string[]) => ({
    list: async () => [...names],
    add: async (name: string) => !names.includes(name) && names.push(name) > 0,
  });

  it('adds a sound once and lists only the sounds', async () => {
    const files = folder(['intro.mp3', 'lisez-moi.txt']);
    expect((await handleSoundRequest(files, 'PUT', '/__studio/sounds/hache.wav', wav)).status).toBe(200);
    expect((await handleSoundRequest(files, 'PUT', '/__studio/sounds/hache.wav', wav)).status).toBe(409);
    expect(JSON.parse((await handleSoundRequest(files, 'GET', '/__studio/sounds', wav)).body)).toEqual(['hache.wav', 'intro.mp3']);
  });

  it('refuses other files and paths outside the folder', async () => {
    const files = folder([]);
    expect((await handleSoundRequest(files, 'PUT', '/__studio/sounds/hache.wav', new Uint8Array(8))).status).toBe(422);
    expect((await handleSoundRequest(files, 'PUT', '/__studio/sounds/../hache.wav', wav)).status).toBe(400);
    expect((await handleSoundRequest(files, 'PUT', '/__studio/sounds/hache.js', wav)).status).toBe(400);
  });
});
