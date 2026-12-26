import { describe, expect, it } from 'vitest';
import valleyLitGraph from '../public/graphs/ValleyLitGraph.json';
import { CAMERA } from '../src/mocup/camera';
import {
  applyValleyShadowCascades,
  VALLEY_CSM,
  VALLEY_LIT_GRAPH_PATH,
} from '../src/mocup/renderGraph';
import { VALLEY_WORLD_SIZE } from '../src/mocup/blockout/valleyGraph';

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

  it('projects puddle decals after opaques, using scene depth and normals', () => {
    const passNames = valleyLitGraph.passes.map((pass) => pass.name);
    const decals = valleyLitGraph.passes.find((pass) => pass.name === '02b_Decals');

    expect(passNames.indexOf('02b_Decals')).toBeGreaterThan(passNames.indexOf('02_Opaques'));
    expect(passNames.indexOf('03_Skybox')).toBeGreaterThan(passNames.indexOf('02b_Decals'));
    expect(decals?.type).toBe('decal');
    expect(decals?.inputs).toEqual(['sceneDepth', 'normalBuffer']);
    expect(decals?.outputs).toEqual(['sceneColor']);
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

  it('fits directional cascades to the camp zoom and the whole valley view', () => {
    expect(VALLEY_CSM.fit).toBe('frustum');
    expect(VALLEY_CSM.cascadeCount).toBe(3);
    expect(VALLEY_CSM.cascadeSplits[0]).toBeGreaterThan(CAMERA.defaultDistance);
    expect(VALLEY_CSM.cascadeSplits[1]).toBeGreaterThan(CAMERA.maxDistance);
    expect(VALLEY_CSM.cascadeSplits[2]).toBeGreaterThan(CAMERA.maxDistance + VALLEY_WORLD_SIZE / 2);
    expect(VALLEY_CSM.cascadeSplits[0]).toBeLessThan(VALLEY_CSM.cascadeSplits[1]);
    expect(VALLEY_CSM.cascadeSplits[1]).toBeLessThan(VALLEY_CSM.cascadeSplits[2]);
  });

  it('keeps near cascades tight to the camera instead of the full valley box', () => {
    const renderer = {
      csmFit: 'extent' as 'extent' | 'frustum',
      csmCascadeCount: 1 as 1 | 2 | 3 | 4,
      csmCascadeSplits: null as [number, number, number, number] | null,
      csmIncludeAabb: {
        min: [-40, -1, -40] as [number, number, number],
        max: [40, 8, 40] as [number, number, number],
      },
    };

    applyValleyShadowCascades(renderer);

    expect(renderer.csmFit).toBe('frustum');
    expect(renderer.csmCascadeCount).toBe(3);
    expect(renderer.csmCascadeSplits).toEqual([...VALLEY_CSM.cascadeSplits]);
    expect(renderer.csmIncludeAabb).toBeNull();
  });
});
