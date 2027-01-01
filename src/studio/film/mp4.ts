/** Un morceau encodé, et l’instant où il se montre, en secondes. */
export type Sample = { bytes: Uint8Array; key: boolean };
export type VideoTrack = { width: number; height: number; fps: number; /** La boîte `avcC`, donnée par l’encodeur. */ description: Uint8Array };
export type AudioTrack = { rate: number; channels: number; bitrate: number; /** L’`AudioSpecificConfig` de l’AAC. */ description: Uint8Array; /** Échantillons à entendre. */ length: number };

/** Échantillons par trame AAC. */
export const AAC_FRAME = 1024;
const TIMESCALE = 1000;
/** Le son s’écrit un peu avant l’image qui va avec, en secondes. */
const LEAD = 0.5;

type Placed = { at: number; size: number; key: boolean };
type Write = (bytes: Uint8Array, at: number) => Promise<void>;

/** Écrit un film H.264 et AAC au fil de l’eau : rien ne reste en mémoire que la table des morceaux, posée à la fin. */
export class Mp4Writer {
  private at = 0;
  private start = 0;
  private readonly video: Placed[] = [];
  private readonly audio: Placed[] = [];

  constructor(
    private readonly write: Write,
    private readonly fps: number,
    private readonly sound: { track: AudioTrack; samples: readonly Sample[] } | null
  ) {}

  public async open(): Promise<void> {
    await this.append(box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41')));
    this.start = this.at;
    // La taille, sur 64 bits, se connaît à la fin.
    await this.append(join([u32(1), text('mdat'), u64(0)]));
  }

  public async addImage(sample: Sample): Promise<void> {
    await this.addSoundUntil(this.video.length / this.fps + LEAD);
    await this.place(this.video, sample);
  }

  public async close(track: VideoTrack): Promise<void> {
    await this.addSoundUntil(Infinity);
    await this.write(u64(this.at - this.start), this.start + 8);
    const seconds = Math.max(this.video.length / track.fps, this.sound ? this.sound.track.length / this.sound.track.rate : 0);
    const tracks = [videoBox(track, this.video), ...(this.sound ? [audioBox(this.sound.track, this.audio)] : [])];
    const header = full('mvhd', 0, 0, u32(0), u32(0), u32(TIMESCALE), u32(Math.round(seconds * TIMESCALE)), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(tracks.length + 1));
    await this.append(box('moov', header, ...tracks));
  }

  private async addSoundUntil(seconds: number): Promise<void> {
    if (!this.sound) return;
    const { samples, track } = this.sound;
    while (this.audio.length < samples.length && (this.audio.length * AAC_FRAME) / track.rate <= seconds) await this.place(this.audio, samples[this.audio.length]!);
  }

  private async place(into: Placed[], { bytes, key }: Sample): Promise<void> {
    into.push({ at: this.at, size: bytes.length, key });
    await this.append(bytes);
  }

  private async append(bytes: Uint8Array): Promise<void> {
    const { at } = this;
    this.at += bytes.length;
    await this.write(bytes, at);
  }
}

function videoBox({ width, height, fps, description }: VideoTrack, samples: readonly Placed[]): Uint8Array {
  const entry = box(
    'avc1',
    zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff),
    // Les couleurs sont dites dans le flux lui-même : les redire ici risquerait de le contredire.
    box('avcC', description)
  );
  const keys = samples.flatMap(({ key }, index) => (key ? [u32(index + 1)] : []));
  return trackBox({
    id: 1, handler: 'vide', timescale: fps, length: samples.length, seconds: samples.length / fps,
    shape: [u32(width << 16), u32(height << 16)], volume: 0,
    header: full('vmhd', 0, 1, zeros(8)),
    table: [full('stsd', 0, 0, u32(1), entry), full('stts', 0, 0, u32(1), u32(samples.length), u32(1)), full('stss', 0, 0, u32(keys.length), ...keys), ...placeBoxes(samples)],
  });
}

function audioBox({ rate, channels, bitrate, description, length }: AudioTrack, samples: readonly Placed[]): Uint8Array {
  const decoder = tag(4, u8(0x40), u8(0x15), zeros(3), u32(bitrate), u32(bitrate), tag(5, description));
  const entry = box('mp4a', zeros(6), u16(1), zeros(8), u16(channels), u16(16), zeros(4), u32(rate * 0x10000), full('esds', 0, 0, tag(3, u16(0), u8(0), decoder, tag(6, u8(2)))));
  return trackBox({
    id: 2, handler: 'soun', timescale: rate, length: samples.length * AAC_FRAME, seconds: length / rate,
    shape: [u32(0), u32(0)], volume: 0x100,
    header: full('smhd', 0, 0, zeros(4)),
    table: [full('stsd', 0, 0, u32(1), entry), full('stts', 0, 0, u32(1), u32(samples.length), u32(AAC_FRAME)), ...placeBoxes(samples)],
  });
}

/** Chaque morceau est seul dans son bloc : l’image et le son s’entrelacent librement. */
function placeBoxes(samples: readonly Placed[]): Uint8Array[] {
  return [
    full('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
    full('stsz', 0, 0, u32(0), u32(samples.length), ...samples.map(({ size }) => u32(size))),
    full('co64', 0, 0, u32(samples.length), ...samples.map(({ at }) => u64(at))),
  ];
}

type TrackParts = { id: number; handler: 'vide' | 'soun'; timescale: number; length: number; seconds: number; shape: Uint8Array[]; volume: number; header: Uint8Array; table: Uint8Array[] };

function trackBox({ id, handler, timescale, length, seconds, shape, volume, header, table }: TrackParts): Uint8Array {
  const shown = Math.round(seconds * TIMESCALE);
  return box(
    'trak',
    full('tkhd', 0, 3, u32(0), u32(0), u32(id), u32(0), u32(shown), zeros(8), u16(0), u16(0), u16(volume), u16(0), MATRIX, ...shape),
    box('edts', full('elst', 0, 0, u32(1), u32(shown), u32(0), u32(0x10000))),
    box(
      'mdia',
      full('mdhd', 0, 0, u32(0), u32(0), u32(timescale), u32(length), u16(0x55c4), u16(0)),
      full('hdlr', 0, 0, u32(0), text(handler), zeros(12), text('Tison\0')),
      box('minf', header, box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), box('stbl', ...table))
    )
  );
}

function box(name: string, ...parts: Uint8Array[]): Uint8Array {
  const body = join(parts);
  return join([u32(body.length + 8), text(name), body]);
}

function full(name: string, version: number, flags: number, ...parts: Uint8Array[]): Uint8Array {
  return box(name, u32((version << 24) | flags), ...parts);
}

/** Un descripteur MPEG-4 : son numéro, sa taille, son contenu. */
function tag(id: number, ...parts: Uint8Array[]): Uint8Array {
  const body = join(parts);
  return join([u8(id), u8(body.length), body]);
}

function join(parts: readonly Uint8Array[]): Uint8Array {
  const whole = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  return whole;
}

function u8(value: number): Uint8Array {
  return Uint8Array.of(value);
}

function u16(value: number): Uint8Array {
  return Uint8Array.of(value >> 8, value);
}

function u32(value: number): Uint8Array {
  return Uint8Array.of(value >>> 24, value >>> 16, value >>> 8, value);
}

function u64(value: number): Uint8Array {
  return join([u32(Math.floor(value / 2 ** 32)), u32(value % 2 ** 32)]);
}

function zeros(count: number): Uint8Array {
  return new Uint8Array(count);
}

function text(value: string): Uint8Array {
  return Uint8Array.from(value, (letter) => letter.charCodeAt(0));
}

/** L’image, ni tournée ni étirée. */
const MATRIX = join([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));
