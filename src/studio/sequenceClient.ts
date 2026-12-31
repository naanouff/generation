import { parseSequence, serializeSequence, type Sequence } from '../cinematic/sequence';
import { SEQUENCE_ROUTE } from './sequenceStore';

export async function loadSequence(id: string): Promise<Sequence> {
  const response = await fetch(`${SEQUENCE_ROUTE}/${id}`);
  if (!response.ok) throw new Error(`La séquence ${id} est introuvable (${response.status}).`);
  const parsed = parseSequence(await response.json());
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.sequence;
}

export async function saveSequence(sequence: Sequence): Promise<void> {
  const response = await fetch(`${SEQUENCE_ROUTE}/${sequence.id}`, { method: 'PUT', body: serializeSequence(sequence) });
  if (!response.ok) throw new Error(await response.text());
}
