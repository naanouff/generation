import { describe, expect, it } from 'vitest';
import type { ShaderGraph } from '@naanouff/w3dts-core';
import { createMatteMaterialOptions } from '../src/mocup/blockout/materials';

const graph = { id: 'StandardPBR', nodes: [], connections: [] } as unknown as ShaderGraph;

describe('mockup PBR materials', () => {
  it('binds the published PBR graph so w3dts can compile a draw pipeline', () => {
    const options = createMatteMaterialOptions('ValleyGrass', [0.34, 0.62, 0.28], graph);

    expect(options.shaderGraph).toBe(graph);
    expect(options.shadingModel).toBe('pbr');
    expect(options.properties?.baseColor).toEqual([0.34, 0.62, 0.28, 1]);
    expect(options.properties?.roughness).toBe(0.92);
    expect(options.properties?.metallic).toBe(0);
  });
});
