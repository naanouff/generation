import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const GAME_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../src/game');

function collectGameSources(dir: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (!name.endsWith('.ts')) {
      files.push(...collectGameSources(path));
      continue;
    }
    if (name.endsWith('.ts')) files.push(path);
  }
  return files;
}

describe('game simulation isolation', () => {
  it('keeps src/game modules and nested directories free of @naanouff/w3dts imports', () => {
    const files = collectGameSources(GAME_DIR);
    expect(files.length).toBeGreaterThan(0);
    for (const path of files) {
      const source = readFileSync(path, 'utf8');
      expect(source, path).not.toMatch(/@naanouff\/w3dts/);
    }
  });
});
