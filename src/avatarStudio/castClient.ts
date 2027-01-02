import { parseCast, serializeCast, type Cast } from '../avatar/cast';
import { CAST_ROUTE } from './castStore';

export async function loadCast(): Promise<Cast> {
  const response = await fetch(CAST_ROUTE);
  if (!response.ok) throw new Error(`La distribution est introuvable (${response.status}).`);
  const parsed = parseCast(await response.json());
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.cast;
}

export async function saveCast(cast: Cast): Promise<void> {
  const response = await fetch(CAST_ROUTE, { method: 'PUT', body: serializeCast(cast) });
  if (!response.ok) throw new Error(await response.text());
}
