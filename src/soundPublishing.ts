/// <reference types="node" />
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { HOME_SOUNDS } from './hud/homeSound';
import { WORK_SOUNDS } from './impacts/workTakes';
import { packOf, packSounds, packUrl, type PackName } from './soundPack';

/** Ce que deviennent les sons du dossier, et ceux que le jeu attend sans les trouver. */
export type SoundSorting = { single: string[]; packs: Record<PackName, string[]>; missing: string[] };

/** Les sons que jouent l’accueil, le travail du camp et les séquences. Le studio en propose d’autres, qui restent chez l’auteur. */
export function playedSounds(sequences: readonly string[]): Set<string> {
  const placed = sequences.flatMap((text) => [...text.matchAll(/"file":\s*"([^"]+\.(?:opus|mp3|ogg|wav))"/g)].map(([, file]) => file!));
  return new Set([...HOME_SOUNDS, ...WORK_SOUNDS, ...placed]);
}

export function sortSounds(present: readonly string[], played: ReadonlySet<string>): SoundSorting {
  const kept = present.filter((file) => played.has(file));
  const inPack = (pack: PackName | null): string[] => kept.filter((file) => packOf(file) === pack);
  return {
    single: inPack(null),
    packs: { accueil: inPack('accueil'), travail: inPack('travail'), scenes: inPack('scenes') },
    missing: [...played].filter((file) => !present.includes(file)).sort(),
  };
}

/** Le jeu publié n’emporte que les sons qu’il joue, et groupe ceux de la banque. Un son absent se dit, sans arrêter la compilation. */
export function publishedSounds(): Plugin {
  let [root, outDir] = ['', ''];
  return {
    name: 'tison-published-sounds',
    apply: 'build',
    configResolved(config) {
      [root, outDir] = [config.root, resolve(config.root, config.build.outDir)];
    },
    async closeBundle() {
      const [folder, sequences] = [join(outDir, 'sounds'), join(root, 'cinematics')];
      const names = (await readdir(sequences)).filter((name) => name.endsWith('.sequence.json'));
      const texts = await Promise.all(names.map((name) => readFile(join(sequences, name), 'utf8')));
      const present = await readdir(folder);
      const { single, packs, missing } = sortSounds(present, playedSounds(texts));
      for (const [pack, files] of Object.entries(packs) as [PackName, string[]][]) {
        const sounds = await Promise.all(files.map(async (file) => [file, new Uint8Array(await readFile(join(folder, file)))] as const));
        await writeFile(join(outDir, packUrl(pack)), packSounds(sounds));
      }
      await Promise.all(present.filter((file) => !single.includes(file)).map((file) => rm(join(folder, file))));
      if (missing.length > 0) {
        this.warn(`${missing.length} sons manquent au jeu publié, qui sera en partie muet. Lancer scripts/prepare-sounds.py. ${missing.join(', ')}`);
      }
    },
  };
}
