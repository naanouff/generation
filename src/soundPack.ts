import { WORK_SOUNDS } from './impacts/workTakes';

/**
 * Les bruits de la banque achetée. Sa licence les admet dans un jeu, pas comme fichiers à prendre un par un :
 * le jeu publié les sert groupés. Le serveur de dev garde les fichiers, que le studio emploie.
 */
const BANK = 'banque-';
const HOME_BANK: readonly string[] = ['banque-foyer.opus', 'banque-vent-doux.opus'];

export type PackName = 'accueil' | 'travail' | 'scenes';
type Read = (url: string) => Promise<ArrayBuffer>;

/** Le paquet où voyage un son. Ceux du travail ont le leur : une partie reprise ne télécharge pas l’intro. Aucun pour ce que le projet a fait lui-même. */
export function packOf(file: string): PackName | null {
  if (!file.startsWith(BANK)) return null;
  if (HOME_BANK.includes(file)) return 'accueil';
  return WORK_SOUNDS.includes(file) ? 'travail' : 'scenes';
}

export const packUrl = (pack: PackName): string => `/sounds/${pack}.sons`;

/** La longueur de la liste, la liste, puis les sons bout à bout. */
export function packSounds(files: readonly (readonly [name: string, bytes: Uint8Array])[]): Uint8Array {
  const list = new TextEncoder().encode(JSON.stringify(files.map(([name, { length }]) => [name, length])));
  const packed = new Uint8Array(4 + list.length + files.reduce((sum, [, { length }]) => sum + length, 0));
  new DataView(packed.buffer).setUint32(0, list.length);
  packed.set(list, 4);
  let at = 4 + list.length;
  for (const [, bytes] of files) {
    packed.set(bytes, at);
    at += bytes.length;
  }
  return packed;
}

export function unpackSounds(packed: ArrayBuffer): Map<string, ArrayBuffer> {
  const length = new DataView(packed).getUint32(0);
  const list = JSON.parse(new TextDecoder().decode(new Uint8Array(packed, 4, length))) as [string, number][];
  let at = 4 + length;
  return new Map(list.map(([name, size]) => [name, packed.slice(at, (at += size))]));
}

async function download(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`« ${url} » est introuvable (${response.status}).`);
  return response.arrayBuffer();
}

/** Lit un son par son nom, où qu’il soit rangé. Un paquet ne se télécharge qu’une fois ; un échec se retente. */
export function createSoundReader(grouped: boolean, read: Read = download): (file: string) => Promise<ArrayBuffer> {
  const packs = new Map<PackName, Promise<Map<string, ArrayBuffer>>>();
  const open = (pack: PackName): Promise<Map<string, ArrayBuffer>> => {
    const opening = packs.get(pack) ?? read(packUrl(pack)).then(unpackSounds);
    packs.set(pack, opening);
    opening.catch(() => packs.delete(pack));
    return opening;
  };
  return async (file) => {
    const pack = grouped ? packOf(file) : null;
    if (!pack) return read(`/sounds/${file}`);
    const sound = (await open(pack)).get(file);
    if (!sound) throw new Error(`« ${file} » manque au paquet « ${pack} ».`);
    // Le décodeur du navigateur vide ce qu’on lui donne.
    return sound.slice(0);
  };
}

export const readSound = createSoundReader(import.meta.env?.PROD === true);
