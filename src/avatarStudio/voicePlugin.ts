import { spawn } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { handleVoiceRequest, VOICE_ROUTE, voicesOf, type VoiceMaker } from './voiceStore';

/** Où Piper est installé sur ce poste. Voir `documentation/voix.md`. */
const PIPER = process.env.PIPER ?? join(homedir(), 'piper');
const VOICES = join(PIPER, 'voices');
const PYTHON = process.platform === 'win32' ? join(PIPER, 'Scripts', 'python.exe') : join(PIPER, 'bin', 'python');
const SCRIPT = fileURLToPath(new URL('../../scripts/speak.py', import.meta.url));

const piper: VoiceMaker = {
  voices: async () => {
    const files = await readdir(VOICES).catch((): string[] => []);
    const names = files.filter((file) => file.endsWith('.onnx') && files.includes(`${file}.json`)).map((file) => file.slice(0, -'.onnx'.length));
    return (await Promise.all(names.map(async (name) => voicesOf(name, await readFile(join(VOICES, `${name}.onnx.json`), 'utf8'))))).flat();
  },
  say: (request) =>
    new Promise((resolve, reject) => {
      const child = spawn(PYTHON, [SCRIPT, VOICES], { env: { ...process.env, PYTHONUTF8: '1' }, windowsHide: true });
      let [out, error] = ['', ''];
      child.stdout.setEncoding('utf8').on('data', (text: string) => (out += text));
      child.stderr.setEncoding('utf8').on('data', (text: string) => (error += text));
      child.on('error', reject);
      child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`Piper s’est arrêté : ${error.trim().split('\n').at(-1)}`))));
      child.stdin.on('error', reject);
      child.stdin.end(request);
    }),
};

/** Donne sa voix au studio d’avatar, avec Piper, sur ce poste. En dev seulement : le jeu publié n’a pas cette route. */
export function avatarVoice(): Plugin {
  return {
    name: 'tison-avatar-voice',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(VOICE_ROUTE, (request, response) => {
        const chunks: Buffer[] = [];
        request.on('data', (chunk: Buffer) => chunks.push(chunk));
        request.on('end', () => {
          void handleVoiceRequest(piper, request.method ?? 'GET', Buffer.concat(chunks).toString('utf8'))
            .catch((error: unknown) => ({ status: 500, body: error instanceof Error ? error.message : String(error) }))
            .then(({ status, body }) => {
              response.statusCode = status;
              response.setHeader('Content-Type', 'text/plain; charset=utf-8');
              response.end(body);
            });
        });
      });
    },
  };
}
