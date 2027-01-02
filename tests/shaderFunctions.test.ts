import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Engine } from '@naanouff/w3dts-core';
import { registerValleyShaderFunctions, VALLEY_SHADER_FUNCTIONS } from '../src/mocup/blockout/shaderFunctions';

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const read = (file: string): string => readFileSync(join(PUBLIC, file), 'utf8');

describe('valley shader functions', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('registers only functions written in their shader file', async () => {
    vi.stubGlobal('fetch', async (url: string) => new Response(read(url)));
    const registered: { name: string; url?: string; code?: string; functions: string[] }[] = [];
    await registerValleyShaderFunctions({
      pipelineManager: {
        registerShaderFunctions: async (module: (typeof registered)[number]) => void registered.push(module),
      },
    } as unknown as Engine);

    expect(registered).toHaveLength(Object.keys(VALLEY_SHADER_FUNCTIONS).length);
    for (const { name: file, url, code, functions } of registered) {
      const source = code ?? read(url!);
      expect(source).not.toMatch(/^#include.*valley_river/m);
      for (const name of functions) expect(source, `${file} ${name}`).toMatch(new RegExp(`fn ${name}\\(`));
    }
  });

  it('covers every valley function the shader graphs call', () => {
    const known = new Set(Object.values(VALLEY_SHADER_FUNCTIONS).flat());
    const called = readdirSync(join(PUBLIC, 'shader-graphs'))
      .filter((file) => file.endsWith('.json'))
      .flatMap((file) => [...read(`shader-graphs/${file}`).matchAll(/"functionName":\s*"((?:valley|camp|season|weather|avatar)_\w+)"/g)])
      .map((match) => match[1]!);
    expect(called.length).toBeGreaterThan(0);
    expect(called.filter((name) => !known.has(name))).toEqual([]);
  });
});
