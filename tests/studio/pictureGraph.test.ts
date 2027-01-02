import type { RenderGraph } from '@naanouff/w3dts-core';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { swapPicturePasses } from '../../src/cinematic/stage/picture';

type Named = { name: string; inputs?: string[]; outputs?: string[] };

/** Le graphe de la vallée, tenu en mémoire sans carte graphique. */
function valleyGraph() {
  const file = JSON.parse(readFileSync('public/graphs/ValleyLitGraph.json', 'utf8')) as { resources: Named[]; passes: Named[] };
  let resources = new Map(file.resources.map((resource) => [resource.name, resource]));
  let passes = file.passes;
  const graph = {
    registerResource: (resource: Named) => resources.set(resource.name, resource),
    clearResourceDefinitions: () => (resources = new Map()),
    clearPasses: () => (passes = []),
    addPassConfig: (pass: Named) => passes.push(pass),
    getPasses: () => passes,
    getPass: (name: string) => passes.find((pass) => pass.name === name),
    getLegacyPassNames: () => [],
    toJSON: () => ({ resources: [...resources.values()], passes }),
    getCurrentDimensions: () => ({ width: 1600, height: 900 }),
    compile: vi.fn(),
    resize: vi.fn(),
  };
  let active = passes.map(({ name }) => name);
  const engine = {
    renderGraph: graph as unknown as RenderGraph,
    getActivePassNames: () => active,
    setActivePasses: (names: string[]) => (active = names),
  };
  return { graph, engine, active: () => active };
}

describe('picture passes of a cut scene', () => {
  it('join the valley graph, then leave it exactly as it was', () => {
    vi.stubGlobal('GPUTextureUsage', { RENDER_ATTACHMENT: 16, TEXTURE_BINDING: 4 });
    const { graph, engine, active } = valleyGraph();
    const before = JSON.stringify(graph.toJSON());
    engine.setActivePasses(active().filter((name) => name !== '04e_Fog'));
    const names = [...active()];

    const leave = swapPicturePasses(engine as never);
    expect(graph.getPass('08_CinematicGrade')).toBeDefined();
    expect(active()).toContain('08_CinematicGrade');

    leave();
    expect(JSON.stringify(graph.toJSON())).toBe(before);
    expect(active()).toEqual(names);
    expect(graph.compile).toHaveBeenCalledTimes(2);
    expect(graph.resize).toHaveBeenLastCalledWith(1600, 900);
    vi.unstubAllGlobals();
  });
});
