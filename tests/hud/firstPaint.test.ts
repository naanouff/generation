import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('first paint', () => {
  it('styles the welcome screen before the game code loads', () => {
    const head = readFileSync('index.html', 'utf8').split('</head>')[0]!;

    expect(head).toContain('<link rel="stylesheet" href="/src/style.css" />');
    expect(readFileSync('src/main.ts', 'utf8')).not.toContain('style.css');
  });

  it('looks for style names in the code only, not in the whole repository', () => {
    const sheet = readFileSync('src/style.css', 'utf8');

    expect(sheet).toContain('@import "tailwindcss" source(none);');
    expect(sheet).toContain('@source "../index.html";');
    expect(sheet).toContain('@source "./**/*.ts";');
  });
});
