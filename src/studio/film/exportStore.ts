import type { StoreResponse } from '../sequenceStore';

export const EXPORTS_ROUTE = '/__studio/exports';
/** Le dossier du projet où arrivent les films et les photos. Git l’ignore. */
export const EXPORTS_FOLDER = 'exports';

const EXPORT_FILE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:mp4|png)$/;

/** Le dossier des exports : le plugin Vite y branche le disque, les tests une mémoire. */
export type ExportFiles = {
  /** Écrit à cet endroit du fichier, et le crée au besoin. */
  write(name: string, bytes: Uint8Array, at: number): Promise<void>;
  remove(name: string): Promise<void>;
};

/** Un film arrive par morceaux : `PUT …/nom.mp4?at=4096`. */
export async function handleExportRequest(files: ExportFiles, method: string, url: string, body: Uint8Array): Promise<StoreResponse> {
  const [path, query] = url.split('?') as [string, string | undefined];
  const name = path.slice(EXPORTS_ROUTE.length + 1);
  if (!path.startsWith(`${EXPORTS_ROUTE}/`) || !EXPORT_FILE.test(name)) return { status: 400, body: 'Nom d’export invalide' };
  if (method === 'DELETE') {
    await files.remove(name);
    return { status: 200, body: 'Retiré' };
  }
  if (method !== 'PUT') return { status: 405, body: 'Méthode refusée' };
  const at = Number(new URLSearchParams(query).get('at') ?? 0);
  if (!Number.isSafeInteger(at) || at < 0) return { status: 400, body: 'Place invalide' };
  await files.write(name, body, at);
  return { status: 200, body: 'Écrit' };
}

/** `intro-04-2027-01-01-143205.mp4` : deux exports ne s’écrasent pas. */
export function exportName(subject: string, kind: 'mp4' | 'png', now: Date): string {
  const two = (value: number): string => String(value).padStart(2, '0');
  const day = [now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())].join('-');
  return `${subject}-${day}-${[now.getHours(), now.getMinutes(), now.getSeconds()].map(two).join('')}.${kind}`;
}
