import { describe, expect, it } from 'vitest';
import type { Engine } from '@naanouff/w3dts-core';
import { registerValleyGroundFunctions } from '../src/mocup/blockout/valleyGroundFunctions';

describe('valley ground shader functions', () => {
  it('registers grass trample as a CustomFunction dependency so the vertex graph can call it', async () => {
    const modules: string[] = [];
    const custom: { dependencies?: string[] } = {};
    const engine = {
      pipelineManager: {
        getShaderGraphCompiler: () => ({
          functionLibrary: {
            registerModule: async (name: string) => {
              modules.push(name);
            },
          },
          nodeLibrary: {
            get: (type: string) => (type === 'CustomFunction' ? custom : undefined),
          },
        }),
      },
    } as unknown as Engine;

    await registerValleyGroundFunctions(engine);

    expect(modules).toContain('valley_grass_trample');
    expect(custom.dependencies).toContain('valley_grass_trample');
  });
});
