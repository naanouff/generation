import { describe, expect, it } from 'vitest';
import { AAC_FRAME, Mp4Writer, type AudioTrack, type Sample } from '../../src/studio/film/mp4';

/** Écrit un petit film en mémoire : trois images, un peu de son. */
async function film(sound: { track: AudioTrack; samples: Sample[] } | null) {
  const file = new Uint8Array(20_000);
  let size = 0;
  const writer = new Mp4Writer(
    async (bytes, at) => {
      file.set(bytes, at);
      size = Math.max(size, at + bytes.length);
    },
    60,
    sound
  );
  await writer.open();
  for (const mark of [1, 2, 3]) await writer.addImage({ bytes: new Uint8Array(10 * mark).fill(mark), key: mark === 1 });
  await writer.close({ width: 3840, height: 2160, fps: 60, description: Uint8Array.of(1, 100, 0, 52) });
  return { file: file.subarray(0, size), view: new DataView(file.buffer, 0, size) };
}

const sound = {
  track: { rate: 48_000, channels: 2, bitrate: 192_000, description: Uint8Array.of(0x11, 0x90), length: 2 * AAC_FRAME },
  samples: [7, 8].map((mark) => ({ bytes: new Uint8Array(5).fill(mark), key: true })),
};

const nameAt = (file: Uint8Array, at: number): string => String.fromCharCode(...file.subarray(at + 4, at + 8));
/** Où commence le contenu de chaque boîte de ce nom. */
function contents(file: Uint8Array, name: string): number[] {
  const found: number[] = [];
  for (let at = 0; at + 8 <= file.length; at += 1) if (nameAt(file, at) === name) found.push(at + 8);
  return found;
}

describe('mp4 writer', () => {
  it('lays out a header, the data, then the table, with sizes that add up', async () => {
    const { file, view } = await film(sound);
    const names: string[] = [];
    for (let at = 0; at < file.length; ) {
      names.push(nameAt(file, at));
      const size = view.getUint32(at);
      at += size === 1 ? Number(view.getBigUint64(at + 8)) : size;
      expect(at).toBeLessThanOrEqual(file.length);
    }
    expect(names).toEqual(['ftyp', 'mdat', 'moov']);
  });

  it('points every picture and every sound frame at its own bytes', async () => {
    const { file, view } = await film(sound);
    const marks = contents(file, 'co64').map((at) => Array.from({ length: view.getUint32(at + 4) }, (_, i) => file[Number(view.getBigUint64(at + 8 + i * 8))]));
    expect(marks).toEqual([[1, 2, 3], [7, 8]]);
    const sizes = contents(file, 'stsz').map((at) => Array.from({ length: view.getUint32(at + 8) }, (_, i) => view.getUint32(at + 12 + i * 4)));
    expect(sizes).toEqual([[10, 20, 30], [5, 5]]);
  });

  it('marks the complete pictures, to jump to them', async () => {
    const { file, view } = await film(null);
    const [at] = contents(file, 'stss');
    expect([view.getUint32(at! + 4), view.getUint32(at! + 8)]).toEqual([1, 1]);
    expect(contents(file, 'trak')).toHaveLength(1);
  });
});
