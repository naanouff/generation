import { parseSequence, serializeSequence, type Sequence } from '../cinematic/sequence';
import { catalogWith, type CatalogModel } from '../cinematic/modelCatalog';
import { MODELS_ROUTE, SEQUENCE_ROUTE } from './sequenceStore';

export async function loadSequence(id: string): Promise<Sequence> {
  const response = await fetch(`${SEQUENCE_ROUTE}/${id}`);
  if (!response.ok) throw new Error(`La séquence ${id} est introuvable (${response.status}).`);
  const parsed = parseSequence(await response.json());
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.sequence;
}

/** Les modèles du catalogue et ceux ajoutés à la main dans `public/models/`. */
export async function loadCatalog(): Promise<CatalogModel[]> {
  const response = await fetch(MODELS_ROUTE);
  if (!response.ok) throw new Error(`Le dossier des modèles est illisible (${response.status}).`);
  return catalogWith((await response.json()) as string[]);
}

export async function saveSequence(sequence: Sequence): Promise<void> {
  const response = await fetch(`${SEQUENCE_ROUTE}/${sequence.id}`, { method: 'PUT', body: serializeSequence(sequence) });
  if (!response.ok) throw new Error(await response.text());
}
