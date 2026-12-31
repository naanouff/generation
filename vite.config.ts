/// <reference types="node" />
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import { version } from './package.json';
import { handleSequenceRequest, MODELS_ROUTE, SEQUENCE_ROUTE, type SequenceFiles } from './src/studio/sequenceStore';
import { formatBuild } from './src/version';

const SEQUENCES_DIR = fileURLToPath(new URL('./cinematics/', import.meta.url));

const MODELS_DIR = fileURLToPath(new URL('./public/models/', import.meta.url));

const sequenceFiles: SequenceFiles = {
  async read(name) {
    try {
      return await readFile(SEQUENCES_DIR + name, 'utf8');
    } catch {
      return null;
    }
  },
  async write(name, text) {
    await mkdir(SEQUENCES_DIR, { recursive: true });
    await writeFile(SEQUENCES_DIR + name, text, 'utf8');
  },
  async list() {
    try {
      return await readdir(SEQUENCES_DIR);
    } catch {
      return [];
    }
  },
};

/** Le studio lit et écrit les séquences du dépôt. Le serveur de dev seul s’en sert : le jeu publié n’a pas cette route. */
function studioSequences(): Plugin {
  return {
    name: 'tison-studio-sequences',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(MODELS_ROUTE, (_request, response, next) => {
        readdir(MODELS_DIR).then((files) => {
          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          response.end(JSON.stringify(files.sort()));
        }, next);
      });
      server.middlewares.use(SEQUENCE_ROUTE, (request, response) => {
        const chunks: Buffer[] = [];
        request.on('data', (chunk: Buffer) => chunks.push(chunk));
        request.on('end', () => {
          const url = SEQUENCE_ROUTE + (request.url === '/' ? '' : (request.url ?? ''));
          void handleSequenceRequest(sequenceFiles, request.method ?? 'GET', url, Buffer.concat(chunks).toString('utf8')).then(
            ({ status, body }) => {
              response.statusCode = status;
              response.setHeader('Content-Type', status === 200 ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8');
              response.end(body);
            }
          );
        });
      });
    },
  };
}

function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

/** Vide hors d’un dépôt git : le jeu n’affiche alors que sa version. */
function currentBuild(): string {
  try {
    return formatBuild({
      count: git('rev-list', '--count', 'HEAD'),
      commit: git('rev-parse', '--short', 'HEAD'),
      modified: git('status', '--porcelain') !== '',
    });
  } catch {
    return '';
  }
}

export default defineConfig({
  plugins: [tailwindcss(), studioSequences()],
  build: {
    // Le studio (`studio.html`) reste un outil local : seule la page du jeu est publiée.
    rollupOptions: { input: { main: fileURLToPath(new URL('./index.html', import.meta.url)) } },
  },
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __APP_BUILD__: JSON.stringify(currentBuild()),
  },
  resolve: {
    dedupe: ['@naanouff/w3dts-core', '@naanouff/w3dts-logger'],
  },
  server: {
    port: 5173,
  },
});
