import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { CAST_ROUTE, handleCastRequest } from './castStore';

const CAST_PATH = fileURLToPath(new URL('../../avatars/cast.json', import.meta.url));

/** Le studio d’avatar lit et écrit la distribution du dépôt. En dev seulement : le jeu publié n’a pas cette route. */
export function avatarCast(): Plugin {
  return {
    name: 'tison-avatar-cast',
    apply: 'serve',
    // Enregistrer ne doit pas recharger le studio ouvert : la fiche se relit à la prochaine ouverture.
    handleHotUpdate: ({ file }) => (file.endsWith('/avatars/cast.json') ? [] : undefined),
    configureServer(server) {
      server.middlewares.use(CAST_ROUTE, (request, response) => {
        const chunks: Buffer[] = [];
        request.on('data', (chunk: Buffer) => chunks.push(chunk));
        request.on('end', () => {
          const file = { read: () => readFile(CAST_PATH, 'utf8'), write: (text: string) => writeFile(CAST_PATH, text, 'utf8') };
          const answer = handleCastRequest(file, request.method ?? 'GET', Buffer.concat(chunks).toString('utf8'));
          void answer
            .catch((error: unknown) => ({ status: 500, body: String(error) }))
            .then(({ status, body }) => {
              response.statusCode = status;
              response.setHeader('Content-Type', 'text/plain; charset=utf-8');
              response.end(body);
            });
        });
      });
    },
  };
}
