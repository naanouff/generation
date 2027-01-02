import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import valleyIdleGraph from '../public/graphs/ValleyIdleGraph.json';
import valleyLitGraph from '../public/graphs/ValleyLitGraph.json';
import { CAMERA } from '../src/mocup/camera';
import {
  applyValleyShadowCascades,
  lensValleyPasses,
  optionalValleyPasses,
  VALLEY_CSM,
  VALLEY_IDLE_GRAPH_PATH,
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

  it('computes occlusion and fog at half resolution', () => {
    for (const name of ['hbaoRaw', 'hbaoBlurred', 'fogLight']) {
      const resource = valleyLitGraph.resources.find((item) => item.name === name);
      expect([resource?.width, resource?.height]).toEqual([0.5, 0.5]);
    }
  });

  it('fades the firelight with distance in the fog, instead of tinting the whole valley', () => {
    const fog = readFileSync('public/shaders/post-processing/valley_fog_light.frag.wgsl', 'utf8');

    expect(fog).toMatch(/if \(lightType == 1u\) \{\s*falloff = pointFalloff\(/);
    expect(fog).toMatch(/lit \+= .*\* falloff \* shadow;/);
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
    expect(firstInput('04h_DepthBlurApply')).toBe('sceneColor');
    expect(firstInput('05b_MotionBlur')).toBe('ldrBuffer');
    expect(firstInput('06b_Outline')).toBe('movedLdr');
  });

  it('blurs depth before tone mapping and camera motion before outlines', () => {
    const passNames = valleyLitGraph.passes.map((pass) => pass.name);
    const names = Object.keys(lensValleyPasses({ depthOfField: true, motion: true }));

    for (const name of names) expect(passNames).toContain(name);
    expect(passNames.indexOf('04g_DepthBlur')).toBeGreaterThan(passNames.indexOf('04f_FogApply'));
    expect(passNames.indexOf('04h_DepthBlurApply')).toBe(passNames.indexOf('04g_DepthBlur') + 1);
    expect(passNames.indexOf('05_ToneMapping')).toBe(passNames.indexOf('04h_DepthBlurApply') + 1);
    expect(passNames.indexOf('05b_MotionBlur')).toBeGreaterThan(passNames.indexOf('Debug Lines Pass'));
    expect(passNames.indexOf('06_HoverMask')).toBeGreaterThan(passNames.indexOf('05b_MotionBlur'));
  });

  it('names an image after depth only when it holds depth', () => {
    // The engine binds any input whose name says depth as a depth texture.
    for (const resource of valleyLitGraph.resources) {
      expect(resource.name.toLowerCase().includes('depth'), resource.name).toBe(
        resource.format.startsWith('depth') && resource.name !== 'shadowMap'
      );
    }
  });

  it('never lets two passes share an engine layout while binding depth at different places', () => {
    // The engine keys a pass layout by its number of inputs and uniforms, not by where depth is.
    const depthPlaces = new Map<string, string>();
    for (const pass of valleyLitGraph.passes as Array<{
      type: string;
      inputs: string[];
      useFrameUniforms?: boolean;
      uniforms?: object;
    }>) {
      if (pass.type !== 'fullscreen' || !pass.useFrameUniforms) continue;
      const key = `${pass.inputs.length}:${Object.keys(pass.uniforms ?? {}).length}`;
      const places = pass.inputs.map((input) => input.toLowerCase().includes('depth')).join();
      expect(depthPlaces.get(key) ?? places).toBe(places);
      depthPlaces.set(key, places);
    }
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

  it('draws hover and selection from object masks in a single pass', () => {
    const pass = (name: string) => valleyLitGraph.passes.find((item) => item.name === name);
    const passNames = valleyLitGraph.passes.map((item) => item.name);

    expect(passNames.indexOf('06_HoverMask')).toBeGreaterThan(passNames.indexOf('05_ToneMapping'));
    expect(passNames.indexOf('06_HoverMask')).toBeGreaterThan(passNames.indexOf('Debug Lines Pass'));
    expect(passNames.slice(-4)).toEqual(['06_HoverMask', '06_SelectionMask', '06b_Outline', '07_FXAA']);
    for (const [name, tag, mask] of [
      ['06_HoverMask', 'hover', 'hoverMask'],
      ['06_SelectionMask', 'selection', 'selectionMask'],
    ] as const) {
      const resource = valleyLitGraph.resources.find((item) => item.name === mask);
      expect(pass(name)?.queueTags).toEqual([tag]);
      expect(pass(name)?.inputs).toContain('sceneDepth');
      expect(pass(name)?.depthCompare).toBe('less-equal');
      expect(resource).toMatchObject({ format: 'rgba16float', sizeType: 'relative', width: 1, height: 1 });
    }
    expect(pass('06b_Outline')?.inputs).toEqual(['movedLdr', 'hoverMask', 'selectionMask']);
    expect(pass('06b_Outline')?.outputs).toEqual(['outlinedLdr']);
    expect(pass('07_FXAA')?.inputs).toEqual(['outlinedLdr']);
  });

  it('reserves no intermediate image for the engine view that is never shown', () => {
    expect(VALLEY_IDLE_GRAPH_PATH).toBe('/graphs/ValleyIdleGraph.json');
    expect(valleyIdleGraph.resources).toEqual([]);
    // Without a skybox pass, the engine adds its own, which reserves full size images.
    expect(valleyIdleGraph.passes.map((pass) => pass.builtInPipeline)).toEqual(['skybox']);
    expect(valleyIdleGraph.passes[0]?.outputs).toEqual(['FINAL_OUTPUT']);
  });

  it('reserves only images that a pass uses', () => {
    const used = new Set(valleyLitGraph.passes.flatMap((pass) => [...pass.inputs, ...pass.outputs]));
    for (const resource of valleyLitGraph.resources) expect(used).toContain(resource.name);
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
