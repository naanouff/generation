import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: {
    dedupe: ['@naanouff/w3dts-core', '@naanouff/w3dts-logger'],
  },
  server: {
    port: 5173,
  },
});
