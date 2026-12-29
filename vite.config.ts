import { execFileSync } from 'node:child_process';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { version } from './package.json';
import { formatBuild } from './src/version';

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
  plugins: [tailwindcss()],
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
