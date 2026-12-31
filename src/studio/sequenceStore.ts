import { parseSequence, serializeSequence, SLUG } from '../cinematic/sequence';

export const SEQUENCE_ROUTE = '/__studio/sequences';
export const MODELS_ROUTE = '/__studio/models';
const SUFFIX = '.sequence.json';

/** Les fichiers d’un dossier de séquences : le plugin Vite y branche le disque, les tests une mémoire. */
export type SequenceFiles = {
  read(name: string): Promise<string | null>;
  write(name: string, text: string): Promise<void>;
  list(): Promise<string[]>;
};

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
