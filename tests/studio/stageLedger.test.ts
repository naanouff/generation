import { Mesh, RenderableComponent, Scene, SceneNode, World, type Material, type ResourceManager } from '@naanouff/w3dts-core';
import { describe, expect, it, vi } from 'vitest';
import { StageLedger } from '../../src/cinematic/stage/stageLedger';

function gpu() {
  const destroyed: string[] = [];
  const held = (label: string) => ({ label, destroy: () => destroyed.push(label) });
  const device = {
    queue: { name: 'queue' },
    createBuffer({ label }: { label: string }) {
      // Une méthode du navigateur refuse tout autre `this` que le vrai appareil.
      if (this !== device) throw new TypeError('Illegal invocation');
      return held(label);
    },
    createTexture: ({ label }: { label: string }) => held(label),
  };
  const meshCache = new Map<string, Mesh>();
  const resourceManager = {
    meshCache,
    uploadMesh: vi.fn((mesh: Mesh) => {
      mesh.vertexBuffer = held(`mesh-${mesh.name}`) as never;
      meshCache.set(mesh.name, mesh);
    }),
    uploadMaterial: vi.fn((material: Material) => {
      material.uniformBuffer = held(`material-${material.name}`) as never;
    }),
    releaseMeshGpuBuffers: (mesh: Mesh) => {
      mesh.vertexBuffer?.destroy();
      mesh.vertexBuffer = null;
    },
    removeCachedResource: vi.fn(),
  };
  const ledger = new StageLedger(resourceManager as unknown as ResourceManager, device as unknown as GPUDevice);
  return { destroyed, device, resourceManager, ledger };
}

const mesh = (name: string) => new Mesh(new Float32Array(3), new Uint32Array(3), name);
const material = (name: string) => ({ name, uniformBuffer: null }) as unknown as Material;

describe('stage ledger', () => {
  it('gives back everything the stage put on the graphics card', () => {
    const { ledger, destroyed } = gpu();
    ledger.device.createBuffer({ label: 'forest' } as never);
    ledger.device.createTexture({ label: 'basket' } as never);
    ledger.resourceManager.uploadMesh(mesh('rock'));
    ledger.resourceManager.uploadMaterial(material('moss'));
    expect(destroyed).toEqual([]);
    ledger.release();
    expect(destroyed.sort()).toEqual(['basket', 'forest', 'material-moss', 'mesh-rock']);
  });

  it('never frees nor sends again what the game had already loaded', () => {
    const { ledger, destroyed, resourceManager } = gpu();
    const [hut, straw] = [mesh('hut'), material('straw')];
    resourceManager.uploadMesh(hut);
    resourceManager.uploadMaterial(straw);
    resourceManager.uploadMesh.mockClear();
    ledger.resourceManager.uploadMesh(hut);
    ledger.resourceManager.uploadMaterial(straw);
    ledger.release();
    expect(destroyed).toEqual([]);
    expect(resourceManager.uploadMesh).not.toHaveBeenCalled();
  });

  it('lets go of the shapes kept in memory, unless the game has one of the same name', () => {
    const { ledger, resourceManager } = gpu();
    ledger.resourceManager.uploadMesh(mesh('cliff'));
    ledger.resourceManager.uploadMesh(mesh('rock'));
    const own = mesh('rock');
    resourceManager.uploadMesh(own);
    ledger.release();
    expect([...resourceManager.meshCache.values()]).toEqual([own]);
  });

  it('sends a shape shared by several props only once, since the picture may be drawing it', () => {
    const { ledger, resourceManager } = gpu();
    const axe = mesh('axe');
    ledger.resourceManager.uploadMesh(axe);
    ledger.resourceManager.uploadMesh(axe);
    expect(resourceManager.uploadMesh).toHaveBeenCalledTimes(1);
  });

  it('empties the shapes it gives back, since the engine never forgets one it has drawn', () => {
    const { ledger } = gpu();
    const cliff = mesh('cliff');
    ledger.resourceManager.uploadMesh(cliff);
    ledger.release();
    expect([cliff.vertices.byteLength, cliff.indices.byteLength]).toEqual([0, 0]);
  });

  it('gives back only once', () => {
    const { ledger, destroyed } = gpu();
    ledger.device.createBuffer({ label: 'forest' } as never);
    ledger.release();
    ledger.release();
    expect(destroyed).toEqual(['forest']);
  });

  it('removes the stage from the world and leaves the game in it', () => {
    const { ledger } = gpu();
    const world = new World();
    const scene = new Scene(world);
    const [kept, stage] = [new SceneNode('hut', world), new Scene(world)];
    scene.add(kept);
    scene.add(stage);
    const prop = new SceneNode('basket', world);
    stage.add(prop);
    for (const { entityId } of [kept, prop]) world.addComponent(entityId, new RenderableComponent({} as never, {} as never, true));
    ledger.clear(world, stage);
    const left = [...world.query<[RenderableComponent]>([RenderableComponent]).iter()].map(([entity]) => entity);
    expect(left).toEqual([kept.entityId]);
    expect(scene.children).toEqual([kept]);
  });
});
