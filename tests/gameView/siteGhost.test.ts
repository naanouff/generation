import { RenderableComponent, Scene, World, type ResourceManager, type ShaderGraph } from '@naanouff/w3dts-core';
import { describe, expect, it, vi } from 'vitest';
import { constructionFillHeight, siteGhostPose } from '../../src/gameView/siteGhost';
import { spawnCampGhosts } from '../../src/mocup/blockout/campGhost';
import { HUT_GROUND_SINK, HUT_WORLD_HEIGHT } from '../../src/mocup/blockout/hutModels';
import { setConstructionGhostGraph } from '../../src/mocup/blockout/materials';
import { bakeValley, sampleValleyHeight } from '../../src/mocup/blockout/valleyHeight';

vi.mock('../../src/mocup/blockout/modelPrefetch', () => ({
  async fetchModelBuffer() {
    return new ArrayBuffer(0);
  },
}));

vi.mock('../../src/mocup/blockout/hutGlb', () => ({
  parseHutGlb() {
    return {
      vertices: new Float32Array(),
      indices: new Uint32Array(),
      min: [-0.5, -0.5, -0.5],
      max: [0.5, 0.5, 0.5],
      textureImage: { bytes: new Uint8Array(), mimeType: 'image/png' },
      doubleSided: false,
    };
  },
  parsePropGlb() {
    return {
      vertices: new Float32Array(),
      indices: new Uint32Array(),
      min: [-0.5, -0.5, -0.5],
      max: [0.5, 0.5, 0.5],
      textureImage: { bytes: new Uint8Array(), mimeType: 'image/png' },
      doubleSided: false,
    };
  },
}));

describe('construction ghost', () => {
  it('keeps a full ghost and raises a bottom-to-top fill mask with the build progress', () => {
    const start = siteGhostPose(0);
    const half = siteGhostPose(0.5);
    const done = siteGhostPose(1);
    expect(start.ghostVisible).toBe(true);
    expect(start.fill).toBeGreaterThan(0);
    expect(half.fill).toBeGreaterThan(start.fill);
    expect(done.fill).toBe(1);
    expect(siteGhostPose(null).ghostVisible).toBe(false);
    expect(constructionFillHeight(1, 3.6, 0)).toBe(1);
    expect(constructionFillHeight(1, 3.6, 0.5)).toBe(2.3);
    expect(constructionFillHeight(1, 3.6, 1)).toBe(3.6);
  });

  it('anchors the site fillY on the bottom of a centered GLB mesh and resets draft vs site properties', async () => {
    setConstructionGhostGraph({ id: 'ConstructionGhostPBR', nodes: [], connections: [] } as unknown as ShaderGraph);
    const world = new World();
    const scene = new Scene(world);
    const field = bakeValley();
    const resourceManager = {
      uploadMesh() {},
      uploadMaterial() {},
      updateMaterialUniforms() {},
    } as unknown as ResourceManager;

    const ghosts = await spawnCampGhosts(scene, world, resourceManager, field);
    const x = 6;
    const z = 6;
    const groundY = sampleValleyHeight(field, x, z);
    const bottomY = groundY - HUT_GROUND_SINK;
    const topY = bottomY + HUT_WORLD_HEIGHT;

    ghosts.setDraft({ kind: 'hut', x, z, yaw: 0, valid: false }, field);
    ghosts.setSite({ kind: 'hut', progress: 0, x, z, yaw: 0 }, undefined, { node: ghosts.dryer, scale: 1 });

    const hutMat = world.getComponent(ghosts.hut.entityId, RenderableComponent)?.material;
    expect(hutMat?.properties.get('fillY')).toBeCloseTo(bottomY + HUT_WORLD_HEIGHT * 0.08);
    expect(hutMat?.properties.get('baseColor')).toEqual([0.96, 0.88, 0.7, 0.46]);

    ghosts.setSite({ kind: 'hut', progress: 1, x, z, yaw: 0 }, undefined, { node: ghosts.dryer, scale: 1 });
    expect(hutMat?.properties.get('fillY')).toBeCloseTo(topY);

    ghosts.setSite(null, undefined, { node: ghosts.dryer, scale: 1 });
    ghosts.setDraft({ kind: 'hut', x, z, yaw: 0, valid: true }, field);
    const draftMat = world.getComponent(ghosts.draftHut.entityId, RenderableComponent)?.material;
    expect(draftMat?.properties.get('fillY')).toBe(999);
  });
});
