import {
  RenderableComponent,
  Scene,
  TransformComponent,
  World,
  type ResourceManager,
  type ShaderGraph,
} from '@naanouff/w3dts-core';
import { describe, expect, it, vi } from 'vitest';
import { spawnCampGhosts } from '../../src/mocup/blockout/campGhost';
import {
  createDraftHelperMesh,
  spawnDraftHelper,
  syncDraftHelper,
} from '../../src/mocup/blockout/draftHelper';
import { setPbrGraph, setUnlitGraph } from '../../src/mocup/blockout/materials';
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

function fakeResources(): ResourceManager {
  return {
    uploadMesh() {},
    uploadMaterial() {},
    updateMaterialUniforms() {},
  } as unknown as ResourceManager;
}

describe('3D construction draft helper', () => {
  it('shows a yaw-aligned ring helper for a pinned draft and hides it without ECS churn when idle', () => {
    setPbrGraph({ id: 'PBR', nodes: [], connections: [] } as unknown as ShaderGraph);
    setUnlitGraph({ id: 'Unlit', nodes: [], connections: [] } as unknown as ShaderGraph);
    const world = new World();
    const scene = new Scene(world);
    const field = bakeValley();
    const helper = spawnDraftHelper(scene, world, fakeResources(), field);
    const startGen = world.generation;

    syncDraftHelper(world, field, helper, {
      kind: 'hut',
      x: 6,
      z: 6,
      yaw: Math.PI / 2,
      pinned: true,
      valid: true,
    });
    const renderable = world.getComponent(helper.node.entityId, RenderableComponent);
    expect(renderable?.visible).toBe(true);
    expect(renderable?.castShadow).toBe(false);

    const generationAfterShow = world.generation;
    syncDraftHelper(world, field, helper, {
      kind: 'hut',
      x: 6,
      z: 6,
      yaw: Math.PI / 2,
      pinned: true,
      valid: true,
    });
    expect(world.generation).toBe(generationAfterShow);

    syncDraftHelper(world, field, helper, null);
    expect(world.getComponent(helper.node.entityId, RenderableComponent)?.visible).toBe(false);
    const generationAfterHide = world.generation;
    syncDraftHelper(world, field, helper, null);
    expect(world.generation).toBe(generationAfterHide);
    expect(startGen).toBeGreaterThan(0);
    expect(sampleValleyHeight(field, 6, 6)).toBeGreaterThan(-10);
  });

  it('builds upward-facing entrance arrow triangles and lifts above sloped perimeter terrain', () => {
    const mesh = createDraftHelperMesh();
    const stride = 20;
    const v = mesh.vertices;
    const idx = mesh.indices;
    expect(v[7]).toBe(0);
    expect(v[8]).toBe(1);
    expect(v[9]).toBe(0);

    let forwardArrowTriangles = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i]! * stride;
      const b = idx[i + 1]! * stride;
      const c = idx[i + 2]! * stride;
      const maxZ = Math.max(v[a + 2]!, v[b + 2]!, v[c + 2]!);
      const abx = v[b]! - v[a]!;
      const abz = v[b + 2]! - v[a + 2]!;
      const acx = v[c]! - v[a]!;
      const acz = v[c + 2]! - v[a + 2]!;
      const normalY = abz * acx - abx * acz;
      expect(normalY).toBeGreaterThan(0);
      if (maxZ > 1.25) forwardArrowTriangles += 1;
    }
    expect(forwardArrowTriangles).toBeGreaterThan(0);

    setPbrGraph({ id: 'PBR', nodes: [], connections: [] } as unknown as ShaderGraph);
    const world = new World();
    const scene = new Scene(world);
    const field = bakeValley();
    const helper = spawnDraftHelper(scene, world, fakeResources(), field);
    const x = 18;
    const z = -10;
    const r = 2.95;
    syncDraftHelper(world, field, helper, {
      kind: 'hut',
      x,
      z,
      yaw: 0,
      pinned: true,
      valid: true,
    });
    const maxPerimeter = Math.max(
      sampleValleyHeight(field, x, z),
      sampleValleyHeight(field, x + r, z),
      sampleValleyHeight(field, x - r, z),
      sampleValleyHeight(field, x, z + r),
      sampleValleyHeight(field, x, z - r)
    );
    expect(world.getComponent(helper.node.entityId, TransformComponent)?.position[1]).toBeGreaterThan(
      maxPerimeter
    );
  });

  it('keeps an active hut site ghost visible while previewing another hut draft', async () => {
    setConstructionGhostGraph({ id: 'ConstructionGhostPBR', nodes: [], connections: [] } as unknown as ShaderGraph);
    const world = new World();
    const scene = new Scene(world);
    const field = bakeValley();
    const ghosts = await spawnCampGhosts(scene, world, fakeResources(), field);

    ghosts.setSite({ kind: 'hut', progress: 0.2, x: 4, z: 4, yaw: 0 }, undefined, {
      node: ghosts.dryer,
      scale: 1,
    });
    ghosts.setDraft({ kind: 'hut', x: 8, z: 8, yaw: 0.4, valid: true }, field);

    expect(world.getComponent(ghosts.hut.entityId, RenderableComponent)?.visible).toBe(true);
    expect(ghosts.draftHut).toBeDefined();
    expect(world.getComponent(ghosts.draftHut.entityId, RenderableComponent)?.visible).toBe(true);

    ghosts.setDraft(null, field);
    expect(world.getComponent(ghosts.draftHut.entityId, RenderableComponent)?.visible).toBe(false);
    expect(world.getComponent(ghosts.hut.entityId, RenderableComponent)?.visible).toBe(true);
  });
});
