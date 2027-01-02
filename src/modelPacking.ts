/// <reference types="node" />
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import type { Plugin } from 'vite';

const pack = promisify(gzip);

/** Compresse les modèles du jeu publié, sans perte : peu d’hébergeurs le font pour un GLB. Le jeu les reconnaît et les déplie à l’arrivée. */
export function packedModels(): Plugin {
  let folder = '';
  return {
    name: 'tison-packed-models',
    apply: 'build',
    configResolved({ root, build }) {
      folder = resolve(root, build.outDir, 'models');
    },
    async closeBundle() {
      const models = (await readdir(folder, { recursive: true })).filter((name) => name.endsWith('.glb'));
      await Promise.all(models.map(async (name) => writeFile(join(folder, name), await pack(await readFile(join(folder, name)), { level: 9 }))));
    },
  };
}
