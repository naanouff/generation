import {
  HierarchyComponent,
  InstancedMeshComponent,
  type Material,
  type Mesh,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { disposeParticleEmitterGpu, ParticleEmitterComponent } from '@naanouff/w3dts-particles';
import { forgetMaterials } from '../../mocup/blockout/materials';

/**
 * Tient le compte de ce qu’une scène de passage met sur la carte graphique, pour tout lui reprendre quand elle s’en va.
 * La scène charge par ce gestionnaire et cet appareil ; le jeu garde les siens, et rien de ce qu’il avait déjà n’est repris.
 */
export class StageLedger {
  public readonly resourceManager: ResourceManager;
  public readonly device: GPUDevice;
  private readonly meshes = new Set<Mesh>();
  private readonly materials = new Set<Material>();
  private readonly raw = new Set<GPUBuffer | GPUTexture>();

  public constructor(
    private readonly shared: ResourceManager,
    device: GPUDevice
  ) {
    this.device = overriding(device, {
      createBuffer: (descriptor: GPUBufferDescriptor) => this.keep(device.createBuffer(descriptor)),
      createTexture: (descriptor: GPUTextureDescriptor) => this.keep(device.createTexture(descriptor)),
    });
    this.resourceManager = overriding(shared, {
      uploadMesh: (mesh: Mesh) => {
        // Renvoyer une forme détruit d’abord la sienne, que l’image en cours dessine peut-être.
        if (mesh.vertexBuffer) return;
        this.meshes.add(mesh);
        shared.uploadMesh(mesh);
      },
      uploadMaterial: (material: Material) => {
        if (material.uniformBuffer && !this.materials.has(material)) return;
        this.materials.add(material);
        shared.uploadMaterial(material);
      },
    });
  }

  /** Retire du monde tout ce qui pend à cette racine. Le moteur peut encore dessiner l’image en cours : la carte se libère après, avec `release`. */
  public clear(world: World, root: Scene): void {
    for (const entity of descendants(world, root.entityId)) {
      const emitter = world.getComponent(entity, ParticleEmitterComponent);
      if (emitter) disposeParticleEmitterGpu(emitter, world);
      world.removeComponent(entity, InstancedMeshComponent);
    }
    // Détruire la seule entité laisserait la scène dans la liste de sa mère, avec tout ce qu’elle tient.
    root.parent?.remove(root);
  }

  public release(): void {
    forgetMaterials(this.materials);
    // Le moteur garde chaque forme par son nom, et n’offre pas de l’oublier.
    const { meshCache } = this.shared as unknown as { meshCache: Map<string, Mesh> };
    for (const mesh of this.meshes) {
      this.shared.releaseMeshGpuBuffers(mesh);
      // Le regroupement des dessins du moteur garde à vie toute forme dessinée : il n’en garde qu’une coquille.
      Object.assign(mesh, { vertices: new Float32Array(), indices: new Uint32Array(), skinVertexData: undefined, morphPositionDeltaData: undefined });
      if (meshCache.get(mesh.name) === mesh) meshCache.delete(mesh.name);
    }
    for (const material of this.materials) {
      material.uniformBuffer?.destroy();
      material.uniformBuffer = null;
      this.shared.removeCachedResource('material', material.name);
      this.shared.removeCachedResource('shader-graph', `${material.name} Shader Graph`);
    }
    for (const resource of this.raw) resource.destroy();
    this.meshes.clear();
    this.materials.clear();
    this.raw.clear();
  }

  private keep<T extends GPUBuffer | GPUTexture>(resource: T): T {
    this.raw.add(resource);
    return resource;
  }
}

export function descendants(world: World, entity: number): number[] {
  const children = world.getComponent(entity, HierarchyComponent)?.children ?? [];
  return [entity, ...children.flatMap((child) => descendants(world, child))];
}

/** Le même objet, sauf quelques méthodes. Les autres gardent leur vrai `this` : le navigateur n’en accepte pas d’autre. */
function overriding<T extends object>(target: T, methods: object): T {
  return new Proxy(target, {
    get(held, key) {
      const value: unknown = Reflect.get(key in methods ? methods : held, key);
      return typeof value === 'function' && !(key in methods) ? (value as (...args: unknown[]) => unknown).bind(held) : value;
    },
    set: (held, key, value) => Reflect.set(held, key, value),
  });
}
