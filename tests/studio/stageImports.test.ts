import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Tout ce qu’un fichier charge, de proche en proche : ses fichiers et les paquets qu’il nomme. */
function loadedFrom(entry: string): { files: Set<string>; packages: Set<string> } {
  const [files, packages] = [new Set<string>(), new Set<string>()];
  const visit = (file: string): void => {
    if (files.has(file)) return;
    files.add(file);
    const source = readFileSync(file, 'utf8').replace(/^import type .*$/gm, '');
    for (const [, from] of source.matchAll(/(?:from |import\(|^import )'([^']+)'/gm)) {
      if (!from!.startsWith('.')) packages.add(from!);
      const path = join(dirname(file), from!);
      const found = [`${path}.ts`, `${path}.tsx`, join(path, 'index.ts')].find((candidate) => existsSync(candidate));
      if (from!.startsWith('.') && found) visit(found);
    }
  };
  visit(entry);
  return { files, packages };
}

describe('cut scene stage', () => {
  it('can be loaded by the game without the editor nor React', () => {
    const { files, packages } = loadedFrom(join('src', 'cinematic', 'stage', 'CinematicStage.ts'));
    expect(files.size).toBeGreaterThan(30);
    expect([...packages].filter((name) => /w3dts-editor|react/.test(name))).toEqual([]);
  });

  it('leaves the published game without the editor, React nor the studio', () => {
    const { files, packages } = loadedFrom(join('src', 'main.ts'));
    expect([...files]).toContain(join('src', 'cinematic', 'player', 'cutScene.ts'));
    expect([...packages].filter((name) => /w3dts-editor|react|dockview/.test(name))).toEqual([]);
    expect([...files].filter((file) => file.startsWith(join('src', 'studio')))).toEqual([]);
  });

  it('loads the cut scene only when it is asked for', () => {
    const [main, launch] = ['main.ts', 'introLaunch.ts'].map((file) => readFileSync(join('src', file), 'utf8'));
    expect(launch).toMatch(/import\('\.\/cinematic\/player\/cutScene'\)/);
    for (const text of [main!, launch!]) expect(text.replace(/^import type .*$/gm, '')).not.toMatch(/from '\.\/cinematic/);
  });

  it('keeps the editor on the studio side', () => {
    const { packages } = loadedFrom(join('src', 'cinematic', 'stage', 'CinematicProject.ts'));
    expect(packages).toContain('@naanouff/w3dts-editor');
  });
});
