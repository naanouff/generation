import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import valleyLitGraph from '../public/graphs/ValleyLitGraph.json';
import { CAMERA } from '../src/mocup/camera';
import {
  applyValleyShadowCascades,
  optionalValleyPasses,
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
    expect(passNames).toContain('04d_HBAO_Apply');
    expect(passNames.indexOf('04b_HBAO')).toBeGreaterThan(passNames.indexOf('03_Skybox'));
    expect(passNames.indexOf('04_Transparents')).toBeGreaterThan(passNames.indexOf('04d_HBAO_Apply'));
    expect(passNames.indexOf('05_ToneMapping')).toBeGreaterThan(passNames.indexOf('04_Transparents'));
  });

  it('computes occlusion and fog at half resolution', () => {
    for (const name of ['hbaoRaw', 'fogLight']) {
      const resource = valleyLitGraph.resources.find((item) => item.name === name);
      expect([resource?.width, resource?.height]).toEqual([0.5, 0.5]);
    }
  });

  it('draws the ground after the grass that hides it', () => {
    const passNames = valleyLitGraph.passes.map((pass) => pass.name);
    const ground = valleyLitGraph.passes.find((pass) => pass.name === '02a_Ground');

    expect(passNames.indexOf('02a_Ground')).toBe(passNames.indexOf('02_Opaques') + 1);
    expect(ground?.queueTags).toEqual(['ground']);
    expect(ground?.colorLoadOp).toBe('load');
    expect(ground?.depthLoadOp).toBe('load');
  });

  it('skips fog and outline passes when they would show nothing', () => {
    const idle = optionalValleyPasses({ fog: false, outline: false });
    const names = valleyLitGraph.passes.map((pass) => pass.name);

    for (const name of Object.keys(idle)) expect(names).toContain(name);
    expect(Object.values(idle)).not.toContain(true);
    expect(Object.values(optionalValleyPasses({ fog: true, outline: true }))).not.toContain(false);
    expect(optionalValleyPasses({ fog: true, outline: false })).toMatchObject({
      '04e_Fog': true,
      '04f_FogApply': true,
      '06_HoverMask': false,
    });
  });

  it('hands the scene over untouched when an optional pass is off', () => {
    const firstInput = (name: string) => valleyLitGraph.passes.find((pass) => pass.name === name)?.inputs[0];

    expect(firstInput('04f_FogApply')).toBe('aoSceneColor');
    expect(firstInput('06b_HoverHighlight')).toBe('ldrBuffer');
    expect(firstInput('06e_ComposeOutline')).toBe('ldrHover');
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

  it('draws a selection stroke and a hover highlight from object masks', () => {
    const passNames = valleyLitGraph.passes.map((pass) => pass.name);
    const hoverMask = valleyLitGraph.passes.find((pass) => pass.name === '06_HoverMask');
    const selectionMask = valleyLitGraph.passes.find((pass) => pass.name === '06_SelectionMask');
    const hoverHighlight = valleyLitGraph.passes.find((pass) => pass.name === '06b_HoverHighlight');
    const selectionOutline = valleyLitGraph.passes.find((pass) => pass.name === '06d_SelectionOutline');
    const compose = valleyLitGraph.passes.find((pass) => pass.name === '06e_ComposeOutline');
    const fxaa = valleyLitGraph.passes.find((pass) => pass.name === '07_FXAA');

    expect(passNames.indexOf('06_HoverMask')).toBeGreaterThan(passNames.indexOf('05_ToneMapping'));
    expect(passNames.indexOf('06_SelectionMask')).toBeGreaterThan(passNames.indexOf('06_HoverMask'));
    expect(passNames.indexOf('06e_ComposeOutline')).toBeGreaterThan(passNames.indexOf('Debug Lines Pass'));
    expect(passNames.indexOf('07_FXAA')).toBeGreaterThan(passNames.indexOf('06e_ComposeOutline'));
    const hoverMaskResource = valleyLitGraph.resources.find((resource) => resource.name === 'hoverMask');
    const selectionMaskResource = valleyLitGraph.resources.find(
      (resource) => resource.name === 'selectionMask'
    );

    expect(hoverMask?.type).toBe('raster');
    expect(hoverMask?.queueTags).toEqual(['hover']);
    expect(hoverMask?.inputs).toContain('sceneDepth');
    expect(hoverMask?.depthCompare).toBe('less-equal');
    expect(selectionMask?.queueTags).toEqual(['selection']);
    expect(selectionMask?.depthCompare).toBe('less-equal');
    expect(hoverMaskResource?.format).toBe('rgba16float');
    expect(selectionMaskResource?.format).toBe('rgba16float');
    expect(compose?.inputs).toEqual(['ldrHover', 'hoverOutline', 'selectionOutline']);
    expect(hoverHighlight?.inputs).toEqual(['ldrBuffer', 'hoverMask', 'selectionMask']);
    expect(selectionOutline?.shaderPath).toBe('/shaders/post-processing/valley_outline_from_mask.wgsl');
    expect(compose?.outputs).toEqual(['outlinedLdr']);
    expect(fxaa?.inputs).toEqual(['outlinedLdr']);
  });

  it('keeps hover and selection strokes one screen pixel thick', () => {
    const hoverOutline = valleyLitGraph.passes.find((pass) => pass.name === '06c_HoverOutline');
    const selectionOutline = valleyLitGraph.passes.find((pass) => pass.name === '06d_SelectionOutline');
    const hoverMask = valleyLitGraph.resources.find((resource) => resource.name === 'hoverMask');
    const selectionMask = valleyLitGraph.resources.find((resource) => resource.name === 'selectionMask');
    const shader = readFileSync('public/shaders/post-processing/valley_outline_from_mask.wgsl', 'utf8');

    expect(hoverOutline?.uniforms?.params?.value[4]).toBe(1);
    expect(selectionOutline?.uniforms?.params?.value[4]).toBe(1);
    expect(hoverMask?.sizeType).toBe('relative');
    expect(hoverMask?.width).toBe(1);
    expect(hoverMask?.height).toBe(1);
    expect(selectionMask?.sizeType).toBe('relative');
    expect(selectionMask?.width).toBe(1);
    expect(selectionMask?.height).toBe(1);
    expect(shader).toContain('textureDimensions(maskTexture)');
    expect(shader).toContain('@binding(0) var s: sampler');
    expect(shader).toMatch(/textureSample(?:Level)?\(maskTexture,\s*s,/);
    expect(shader).not.toContain('textureLoad(maskTexture');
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
