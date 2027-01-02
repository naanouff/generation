import { isPropName } from '../cinematic/modelCatalog';
import { parseSequence, serializeSequence, SLUG, SOUND_FILE } from '../cinematic/sequence';

export const SEQUENCE_ROUTE = '/__studio/sequences';
export const MODELS_ROUTE = '/__studio/models';
export const SOUNDS_ROUTE = '/__studio/sounds';
const SUFFIX = '.sequence.json';

/** Les fichiers d’un dossier de séquences : le plugin Vite y branche le disque, les tests une mémoire. */
export type SequenceFiles = {
  read(name: string): Promise<string | null>;
  write(name: string, text: string): Promise<void>;
  list(): Promise<string[]>;
};

/** Le dossier des modèles, ou celui des sons. `add` refuse d’écraser un fichier et répond alors faux. */
export type AssetFiles = {
  list(): Promise<string[]>;
  add(name: string, bytes: Uint8Array): Promise<boolean>;
};

const GLB_MAGIC = 'glTF';

export async function handleModelRequest(files: AssetFiles, method: string, url: string, body: Uint8Array): Promise<StoreResponse> {
  const path = url.split('?')[0]!;
  if (path === MODELS_ROUTE && method === 'GET') return { status: 200, body: JSON.stringify((await files.list()).sort()) };
  const model = path.slice(MODELS_ROUTE.length + 1);
  if (!path.startsWith(`${MODELS_ROUTE}/`) || !isPropName(model)) return { status: 400, body: 'Nom de modèle invalide' };
  if (method !== 'PUT') return { status: 405, body: 'Méthode refusée' };
  if (String.fromCharCode(...body.subarray(0, 4)) !== GLB_MAGIC) return { status: 422, body: 'Ce fichier n’est pas un GLB' };
  if (!(await files.add(`${model}.glb`, body))) return { status: 409, body: `Un modèle « ${model} » existe déjà` };
  return { status: 200, body: 'Importé' };
}

export async function handleSoundRequest(files: AssetFiles, method: string, url: string, body: Uint8Array): Promise<StoreResponse> {
  const path = url.split('?')[0]!;
  if (path === SOUNDS_ROUTE && method === 'GET') {
    return { status: 200, body: JSON.stringify((await files.list()).filter((name) => SOUND_FILE.test(name)).sort()) };
  }
  const file = path.slice(SOUNDS_ROUTE.length + 1);
  if (!path.startsWith(`${SOUNDS_ROUTE}/`) || !SOUND_FILE.test(file)) return { status: 400, body: 'Nom de son invalide' };
  if (method !== 'PUT') return { status: 405, body: 'Méthode refusée' };
  if (!looksLikeSound(body)) return { status: 422, body: 'Ce fichier n’est pas un son' };
  if (!(await files.add(file, body))) return { status: 409, body: `Un son « ${file} » existe déjà` };
  return { status: 200, body: 'Importé' };
}

/** WAV, Ogg et Opus, FLAC, MP3 avec ou sans étiquette. */
function looksLikeSound(bytes: Uint8Array): boolean {
  const head = String.fromCharCode(...bytes.subarray(0, 4));
  return head === 'RIFF' || head === 'OggS' || head === 'fLaC' || head.startsWith('ID3') || (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0);
}

export type StoreResponse = { status: number; body: string };

export async function handleSequenceRequest(
  files: SequenceFiles,
  method: string,
  url: string,
  body = ''
): Promise<StoreResponse> {
  const path = url.split('?')[0]!;
  if (path === SEQUENCE_ROUTE && method === 'GET') {
    const ids = (await files.list()).filter((name) => name.endsWith(SUFFIX)).map((name) => name.slice(0, -SUFFIX.length));
    return { status: 200, body: JSON.stringify(ids.filter((id) => SLUG.test(id)).sort()) };
  }
  const id = decodeURIComponent(path.slice(SEQUENCE_ROUTE.length + 1));
  if (!path.startsWith(`${SEQUENCE_ROUTE}/`) || !SLUG.test(id)) return { status: 400, body: 'Identifiant invalide' };
  const name = `${id}${SUFFIX}`;
  if (method === 'GET') {
    const text = await files.read(name);
    return text === null ? { status: 404, body: 'Séquence absente' } : { status: 200, body: text };
  }
  if (method === 'PUT') {
    let value: unknown;
    try {
      value = JSON.parse(body);
    } catch {
      return { status: 422, body: 'JSON illisible' };
    }
    const parsed = parseSequence(value);
    if (!parsed.ok) return { status: 422, body: parsed.error };
    if (parsed.sequence.id !== id) return { status: 422, body: 'L’identifiant ne correspond pas à l’adresse' };
    await files.write(name, serializeSequence(parsed.sequence));
    return { status: 200, body: 'Enregistré' };
  }
  return { status: 405, body: 'Méthode refusée' };
}
