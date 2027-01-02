import { parseCast, serializeCast } from '../avatar/cast';

export const CAST_ROUTE = '/__studio/cast';

/** Le fichier de la distribution : le plugin Vite y branche le disque, les tests une mémoire. */
export type CastFile = { read(): Promise<string>; write(text: string): Promise<void> };

export async function handleCastRequest(
  file: CastFile,
  method: string,
  body: string
): Promise<{ status: number; body: string }> {
  if (method === 'GET') return { status: 200, body: await file.read() };
  if (method !== 'PUT') return { status: 405, body: 'Méthode refusée' };
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    return { status: 422, body: 'JSON illisible' };
  }
  const parsed = parseCast(value);
  if (!parsed.ok) return { status: 422, body: parsed.error };
  await file.write(serializeCast(parsed.cast));
  return { status: 200, body: 'Enregistré' };
}
