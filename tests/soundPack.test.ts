import { describe, expect, it } from 'vitest';
import { createSoundReader, packOf, packSounds, unpackSounds } from '../src/soundPack';

const bytes = (...values: number[]): Uint8Array => new Uint8Array(values);
const pack = packSounds([
  ['banque-foyer.opus', bytes(1, 2, 3)],
  ['banque-vent-doux.opus', bytes(4)],
]).buffer as ArrayBuffer;

describe('the sounds of the bought bank', () => {
  it('travel in packs, and never the sounds made for the game', () => {
    expect(packOf('banque-foyer.opus')).toBe('accueil');
    expect(packOf('banque-pluie.opus')).toBe('scenes');
    expect(packOf('banque-galet-1.opus')).toBe('travail');
    expect(packOf('intro.opus')).toBeNull();
  });

  it('come out of a pack as they went in', () => {
    const sounds = unpackSounds(pack);
    expect([...sounds.keys()]).toEqual(['banque-foyer.opus', 'banque-vent-doux.opus']);
    expect([...new Uint8Array(sounds.get('banque-foyer.opus')!)]).toEqual([1, 2, 3]);
  });

  it('are read from a pack asked for once, and each reading has its own copy', async () => {
    const asked: string[] = [];
    const read = createSoundReader(true, async (url) => (asked.push(url), pack));
    const [first, again] = [await read('banque-foyer.opus'), await read('banque-foyer.opus')];
    await read('banque-vent-doux.opus');
    await read('intro.opus');
    expect(asked).toEqual(['/sounds/accueil.sons', '/sounds/intro.opus']);
    expect(first).not.toBe(again);
    await expect(createSoundReader(true, async () => pack)('banque-pluie.opus')).rejects.toThrow('banque-pluie.opus');
  });

  it('can be asked for again after a failed download', async () => {
    let online = false;
    const read = createSoundReader(true, async () => {
      if (!online) throw new Error('hors ligne');
      return pack;
    });
    await expect(read('banque-foyer.opus')).rejects.toThrow('hors ligne');
    online = true;
    expect((await read('banque-foyer.opus')).byteLength).toBe(3);
  });

  it('stay single files for the studio', async () => {
    const asked: string[] = [];
    await createSoundReader(false, async (url) => (asked.push(url), pack))('banque-foyer.opus');
    expect(asked).toEqual(['/sounds/banque-foyer.opus']);
  });
});
