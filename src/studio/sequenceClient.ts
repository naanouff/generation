import { parseSequence, serializeSequence, type Sequence } from '../cinematic/sequence';
import { catalogWith, isPropName, modelNameOf, type CatalogModel } from '../cinematic/modelCatalog';
import { parsePropGlb } from '../mocup/blockout/hutGlb';
import { soundFileOf } from '../cinematic/sounds';
import { decodeSound } from './soundPlayer';
import { MODELS_ROUTE, SEQUENCE_ROUTE, SOUNDS_ROUTE } from './sequenceStore';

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

/** Copie un fichier dans `public/models/`, si le jeu sait le lire. Rend le nom du modèle. */
export async function importModel(file: File): Promise<string> {
  const model = modelNameOf(file.name);
  if (!file.name.toLowerCase().endsWith('.glb') || !isPropName(model)) throw new Error('il faut un fichier .glb, hors corps et animations');
  const bytes = await file.arrayBuffer();
  try {
    parsePropGlb(bytes);
  } catch {
    throw new Error('le jeu ne sait pas le lire, il faut un seul maillage et une texture de couleur');
  }
  const response = await fetch(`${MODELS_ROUTE}/${model}`, { method: 'PUT', body: bytes });
  if (!response.ok) throw new Error(await response.text());
  return model;
}

/** Les fichiers de `public/sounds/`. */
export async function loadSoundFiles(): Promise<string[]> {
  const response = await fetch(SOUNDS_ROUTE);
  if (!response.ok) throw new Error(`Le dossier des sons est illisible (${response.status}).`);
  return (await response.json()) as string[];
}

export async function readSound(file: string): Promise<ArrayBuffer> {
  const response = await fetch(`/sounds/${file}`);
  if (!response.ok) throw new Error(`« ${file} » est introuvable (${response.status}).`);
  return response.arrayBuffer();
}

/** Copie un fichier dans `public/sounds/`, si le navigateur sait le lire. Rend son nom. */
export async function importSound(source: File): Promise<string> {
  const file = soundFileOf(source.name);
  if (!file) throw new Error('il faut un fichier .mp3, .ogg, .opus, .wav ou .flac');
  const bytes = await source.arrayBuffer();
  try {
    // Le décodage vide le tampon qu’on lui donne.
    await decodeSound(bytes.slice(0));
  } catch {
    throw new Error('le navigateur ne sait pas le lire');
  }
  const response = await fetch(`${SOUNDS_ROUTE}/${file}`, { method: 'PUT', body: bytes });
  if (!response.ok) throw new Error(await response.text());
  return file;
}

export async function saveSequence(sequence: Sequence): Promise<void> {
  const response = await fetch(`${SEQUENCE_ROUTE}/${sequence.id}`, { method: 'PUT', body: serializeSequence(sequence) });
  if (!response.ok) throw new Error(await response.text());
}
