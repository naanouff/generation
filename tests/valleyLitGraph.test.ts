import { describe, expect, it } from 'vitest';
import valleyLitGraph from '../public/graphs/ValleyLitGraph.json';
import { VALLEY_LIT_GRAPH_PATH, VALLEY_SHADOW_VOLUME } from '../src/mocup/renderGraph';
import { VALLEY_ORIGIN, VALLEY_WORLD_SIZE } from '../src/mocup/blockout/valleyGraph';

describe('valley lit graph', () => {
  it('renders directional shadows and HBAO on the mockup canvas', () => {
    const passNames = valleyLitGraph.passes.map((pass) => pass.name);

    expect(VALLEY_LIT_GRAPH_PATH).toBe('/graphs/ValleyLitGraph.json');
    expect(passNames).toContain('01_Shadows');
    expect(passNames).toContain('04b_HBAO');
    expect(passNames).toContain('04c_HBAO_Blur');
    expect(passNames).toContain('04d_HBAO_Apply');
    expect(passNames.indexOf('04b_HBAO')).toBeGreaterThan(passNames.indexOf('03_Skybox'));
    expect(passNames.indexOf('04_Transparents')).toBeGreaterThan(passNames.indexOf('04d_HBAO_Apply'));
    expect(passNames.indexOf('05_ToneMapping')).toBeGreaterThan(passNames.indexOf('04_Transparents'));
  });

  it('keeps campfire billboards from writing the opaque normal buffer used by HBAO', () => {
    const transparents = valleyLitGraph.passes.find((pass) => pass.name === '04_Transparents');
    const apply = valleyLitGraph.passes.find((pass) => pass.name === '04d_HBAO_Apply');
    const refraction = valleyLitGraph.passes.find(
      (pass) => pass.name === '03b_CopySceneForRefraction'
    );

    expect(transparents?.outputs).toEqual(['aoSceneColor', 'sceneDepth']);
    expect(apply?.outputs).toEqual(['aoSceneColor']);
    expect(refraction?.inputs).toEqual(['aoSceneColor']);
  });

  it('fits the shadow volume to the valley so camp casters stay inside the map', () => {
    expect(VALLEY_SHADOW_VOLUME.min[0]).toBeLessThanOrEqual(VALLEY_ORIGIN);
    expect(VALLEY_SHADOW_VOLUME.min[2]).toBeLessThanOrEqual(VALLEY_ORIGIN);
    expect(VALLEY_SHADOW_VOLUME.max[0]).toBeGreaterThanOrEqual(VALLEY_ORIGIN + VALLEY_WORLD_SIZE);
    expect(VALLEY_SHADOW_VOLUME.max[2]).toBeGreaterThanOrEqual(VALLEY_ORIGIN + VALLEY_WORLD_SIZE);
    expect(VALLEY_SHADOW_VOLUME.max[1]).toBeGreaterThan(6);
  });
});
