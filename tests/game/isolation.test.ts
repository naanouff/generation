import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const GAME_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../src/game');

describe('game simulation isolation', () => {
  it('keeps src/game modules free of @naanouff/w3dts imports', () => {
    const files = readdirSync(GAME_DIR).filter((name) => name.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);
    for (const name of files) {
      const source = readFileSync(join(GAME_DIR, name), 'utf8');
      expect(source, name).not.toMatch(/@naanouff\/w3dts/);
    }
  });
});
