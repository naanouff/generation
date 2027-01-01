import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExportFile } from '../../src/studio/film/exportFile';
import { exportName, EXPORTS_ROUTE, handleExportRequest } from '../../src/studio/film/exportStore';
import { wrap } from '../../src/studio/film/composer';
import { remaining } from '../../src/studio/film/remaining';

afterEach(() => vi.unstubAllGlobals());

describe('exports folder', () => {
  const store = () => ({ write: vi.fn(async () => undefined), remove: vi.fn(async () => undefined) });

  it('writes a piece of film at its place', async () => {
    const files = store();
    const body = Uint8Array.of(1, 2);
    expect((await handleExportRequest(files, 'PUT', `${EXPORTS_ROUTE}/intro-2027.mp4?at=4096`, body)).status).toBe(200);
    expect(files.write).toHaveBeenCalledWith('intro-2027.mp4', body, 4096);
  });

  it('refuses a name that would leave the folder, another kind of file, and a wrong place', async () => {
    const files = store();
    for (const name of ['../intro.mp4', 'a/b.mp4', 'intro.exe', 'intro.mp4?at=-1', 'intro.mp4?at=x']) {
      expect((await handleExportRequest(files, 'PUT', `${EXPORTS_ROUTE}/${name}`, new Uint8Array())).status).toBe(400);
    }
    expect(files.write).not.toHaveBeenCalled();
  });

  it('names each export after its subject and its hour', () => {
    expect(exportName('intro-04', 'mp4', new Date(2027, 0, 1, 9, 5, 7))).toBe('intro-04-2027-01-01-090507.mp4');
  });
});

describe('export file', () => {
  it('gathers what follows, and sends a step back at its own place, in order', async () => {
    const sent: [string, number][] = [];
    vi.stubGlobal('fetch', async (url: string, { body }: { body: Blob | Uint8Array }) => {
      sent.push([url.split('?')[1]!, body instanceof Blob ? body.size : body.length]);
      return { ok: true };
    });
    const file = new ExportFile('a.mp4');
    await file.write(new Uint8Array(10), 0);
    await file.write(new Uint8Array(5), 10);
    await file.write(new Uint8Array(8), 2);
    await file.write(new Uint8Array(4), 15);
    await file.flush();
    expect(sent).toEqual([['at=0', 15], ['at=2', 8], ['at=15', 4]]);
  });
});

describe('film words', () => {
  it('cuts a subtitle into lines that fit', () => {
    expect(wrap('on s’arrête ici ce soir', 12, (words) => words.length)).toEqual(['on s’arrête', 'ici ce soir']);
    expect(wrap('interminablement', 5, (words) => words.length)).toEqual(['interminablement']);
  });

  it('says how long is left once it knows', () => {
    expect(remaining(0, 1000)).toBe('');
    expect(remaining(0.5, 30_000)).toBe('30 s');
    expect(remaining(0.25, 100_000)).toBe('5 min');
  });
});
