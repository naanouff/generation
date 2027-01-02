/// <reference types="node" />
import { execFileSync } from 'node:child_process';
import { mkdir, open, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import { version } from './package.json';
import { avatarCast } from './src/avatarStudio/castPlugin';
import { avatarVoice } from './src/avatarStudio/voicePlugin';
import {
  handleModelRequest,
  handleSequenceRequest,
  handleSoundRequest,
  MODELS_ROUTE,
  SEQUENCE_ROUTE,
  SOUNDS_ROUTE,
  type AssetFiles,
  type SequenceFiles,
  type StoreResponse,
} from './src/studio/sequenceStore';
import { EXPORTS_FOLDER, EXPORTS_ROUTE, handleExportRequest, type ExportFiles } from './src/studio/film/exportStore';
import { packedModels } from './src/modelPacking';
import { publishedSounds } from './src/soundPublishing';
import { formatBuild } from './src/version';

const SEQUENCES_DIR = fileURLToPath(new URL('./cinematics/', import.meta.url));

const MODELS_DIR = fileURLToPath(new URL('./public/models/', import.meta.url));

const SOUNDS_DIR = fileURLToPath(new URL('./public/sounds/', import.meta.url));

const EXPORTS_DIR = fileURLToPath(new URL(`./${EXPORTS_FOLDER}/`, import.meta.url));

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

const assetFiles = (directory: string): AssetFiles => ({
  list: () => readdir(directory),
  async add(name, bytes) {
    try {
      await writeFile(directory + name, bytes, { flag: 'wx' });
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
      throw error;
    }
  },
});

const exportFiles: ExportFiles = {
  async write(name, bytes, at) {
    await mkdir(EXPORTS_DIR, { recursive: true });
    const file = await open(EXPORTS_DIR + name, 'r+').catch(() => open(EXPORTS_DIR + name, 'w'));
    try {
      await file.write(bytes, 0, bytes.length, at);
    } finally {
      await file.close();
    }
  },
  remove: (name) => rm(EXPORTS_DIR + name, { force: true }),
};

/** Le studio lit et écrit les séquences du dépôt, et y ajoute des modèles et des sons. Le serveur de dev seul s’en sert : le jeu publié n’a pas ces routes. */
function studioSequences(): Plugin {
  return {
    name: 'tison-studio-sequences',
    apply: 'serve',
    configureServer(server) {
      const serve = (route: string, handle: (method: string, url: string, body: Buffer) => Promise<StoreResponse>): void => {
        server.middlewares.use(route, (request, response) => {
          const chunks: Buffer[] = [];
          request.on('data', (chunk: Buffer) => chunks.push(chunk));
          request.on('end', () => {
            const url = route + (request.url === '/' ? '' : (request.url ?? ''));
            void handle(request.method ?? 'GET', url, Buffer.concat(chunks)).then(({ status, body }) => {
              response.statusCode = status;
              response.setHeader('Content-Type', status === 200 ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8');
              response.end(body);
            });
          });
        });
      };
      serve(SEQUENCE_ROUTE, (method, url, body) => handleSequenceRequest(sequenceFiles, method, url, body.toString('utf8')));
      serve(MODELS_ROUTE, (method, url, body) => handleModelRequest(assetFiles(MODELS_DIR), method, url, body));
      serve(SOUNDS_ROUTE, (method, url, body) => handleSoundRequest(assetFiles(SOUNDS_DIR), method, url, body));
      serve(EXPORTS_ROUTE, (method, url, body) => handleExportRequest(exportFiles, method, url, body));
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
  plugins: [tailwindcss(), studioSequences(), avatarCast(), avatarVoice(), packedModels(), publishedSounds()],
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
    // Un film en cours d’écriture n’est pas du code à recharger.
    watch: { ignored: [`**/${EXPORTS_FOLDER}/**`] },
  },
});
