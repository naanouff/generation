import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  campModelUrls,
  fetchModelBuffer,
  keepModelsSince,
  prefetchCampModels,
  releaseModelBuffer,
  resetModelCache,
  RETRY_MS,
  unpacked,
} from '../src/mocup/blockout/modelPrefetch';

describe('camp model prefetch', () => {
  afterEach(() => {
    resetModelCache();
    vi.unstubAllGlobals();
  });

  it('lists each runtime GLB once', () => {
    const urls = campModelUrls();
    expect(urls).toHaveLength(85);
    expect(new Set(urls).size).toBe(85);
    expect(urls).toContain('/models/anim-banque.glb');
    expect(urls).toContain('/models/r8-s5-sechoir.glb');
    expect(urls).toContain('/models/r8-s8-entrepot.glb');
    expect(urls).toContain('/models/r8-v12-arbre-hiver.glb');
    expect(urls).toContain('/models/r8-h2-hutte-fond.glb');
    expect(urls).toContain('/models/r8-s34-puits-camp.glb');
    expect(urls).toContain('/models/r8-s10-reserves.glb');
    expect(urls).toContain('/models/corps-h-adulte.glb');
    expect(urls).toContain('/models/r8-v7-jonc-berge.glb');
    expect(urls).toContain('/models/r8-l4-source-jardin.glb');
    expect(urls).toContain('/models/r8-l5-fin-grotte.glb');
    expect(urls.every((url) => url.startsWith('/models/') && url.endsWith('.glb'))).toBe(true);
  });

  it('drops the files a passing scene read, and keeps those of the game', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(url);
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
    });
    await fetchModelBuffer('/models/hut.glb');
    const drop = keepModelsSince();
    await fetchModelBuffer('/models/hut.glb');
    await fetchModelBuffer('/models/cliff.glb');
    drop();
    await fetchModelBuffer('/models/hut.glb');
    await fetchModelBuffer('/models/cliff.glb');
    expect(asked).toEqual(['/models/hut.glb', '/models/cliff.glb', '/models/cliff.glb']);
  });

  it('starts every camp model fetch before the first one is awaited', async () => {
    const started: string[] = [];
    const pending: Array<(value: ArrayBuffer) => void> = [];
    vi.stubGlobal(
      'fetch',
      (url: string) =>
        new Promise((resolve) => {
          started.push(url);
          pending.push((buffer) =>
            resolve({
              ok: true,
              arrayBuffer: async () => buffer,
            })
          );
        })
    );

    const prefetch = prefetchCampModels();
    await Promise.resolve();

    expect(started).toEqual(campModelUrls());
    expect(pending).toHaveLength(85);

    for (const release of pending) release(new ArrayBuffer(8));
    await prefetch;
  });

  it('tells how far the download has come, up to the last model', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
    const shares: number[] = [];
    await prefetchCampModels((share) => shares.push(share));
    expect(shares).toHaveLength(campModelUrls().length);
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
    expect(shares.at(-1)).toBe(1);
  });

  it('unfolds a compressed model, and leaves a plain one alone', async () => {
    const plain = new Uint8Array(readFileSync('public/models/r8-r2-cailloux.glb'));
    const packed = new Uint8Array(gzipSync(plain));
    expect(new Uint8Array(await unpacked(packed.buffer))).toEqual(plain);
    expect(await unpacked(plain.buffer)).toBe(plain.buffer);
  });

  it('reuses a prefetched buffer instead of fetching the same URL again', async () => {
    let fetches = 0;
    vi.stubGlobal('fetch', async () => {
      fetches += 1;
      return {
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(4),
      };
    });

    await prefetchCampModels();
    const first = await fetchModelBuffer('/models/r8-r1-gros-bloc.glb');
    const second = await fetchModelBuffer('/models/r8-r1-gros-bloc.glb');

    expect(fetches).toBe(85);
    expect(first).toBe(second);
  });


  it('asks again later for a model the network refused, and reads a released one anew', async () => {
    vi.useFakeTimers();
    let fetches = 0;
    vi.stubGlobal('fetch', async () => {
      fetches += 1;
      return { ok: fetches > 1, arrayBuffer: async () => new ArrayBuffer(4) };
    });
    await expect(fetchModelBuffer('/models/hut.glb')).rejects.toThrow('introuvable');
    await expect(fetchModelBuffer('/models/hut.glb')).rejects.toThrow('introuvable');
    expect(fetches).toBe(1);
    vi.advanceTimersByTime(RETRY_MS);
    await fetchModelBuffer('/models/hut.glb');
    await fetchModelBuffer('/models/hut.glb');
    expect(fetches).toBe(2);
    releaseModelBuffer('/models/hut.glb');
    await fetchModelBuffer('/models/hut.glb');
    expect(fetches).toBe(3);
    vi.useRealTimers();
  });
});
