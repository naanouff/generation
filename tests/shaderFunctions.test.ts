import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Engine } from '@naanouff/w3dts-core';
import { registerValleyShaderFunctions, VALLEY_SHADER_FUNCTIONS } from '../src/mocup/blockout/shaderFunctions';

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const read = (file: string): string => readFileSync(join(PUBLIC, file), 'utf8');

describe('valley shader functions', () => {
  it('registers only functions written in their shader file', async () => {
    const registered: { name: string; url: string; functions: string[] }[] = [];
    await registerValleyShaderFunctions({
      pipelineManager: {
        registerShaderFunctions: async (module: (typeof registered)[number]) => void registered.push(module),
      },
    } as unknown as Engine);

    expect(registered).toHaveLength(Object.keys(VALLEY_SHADER_FUNCTIONS).length);
    for (const { url, functions } of registered) {
      const source = read(url.slice(1));
      for (const name of functions) expect(source, `${url} ${name}`).toMatch(new RegExp(`fn ${name}\\(`));
    }
  });

  it('covers every valley function the shader graphs call', () => {
    const known = new Set(Object.values(VALLEY_SHADER_FUNCTIONS).flat());
    const called = readdirSync(join(PUBLIC, 'shader-graphs'))
      .filter((file) => file.endsWith('.json'))
      .flatMap((file) => [...read(`shader-graphs/${file}`).matchAll(/"functionName":\s*"((?:valley|camp|season|weather)_\w+)"/g)])
      .map((match) => match[1]!);
    expect(called.length).toBeGreaterThan(0);
    expect(called.filter((name) => !known.has(name))).toEqual([]);
  });
});
