import {
  GltfAnimationPlayerComponent,
  GltfNodeIndexComponent,
  Mesh,
  MorphWeightsComponent,
  RenderableComponent,
  SceneNode,
  SkinnedMeshComponent,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { FACE_SHAPES } from '../../avatar/face';
import { attachFace, packFaceShapes } from './avatarFace';
import { attachHairTail } from './hairTail';
import { markStubble } from './hairdresser';
import { markIrises } from './irises';
import { skinnedPropMaterial } from './materials';
import { fetchModelBuffer, releaseModelBuffer } from './modelPrefetch';
import { parseSkinnedGlb, type SkinnedGlbClip, type SkinnedGlbMesh } from './skinnedGlb';
import { UPLOADED_IMAGE, uploadGlbTexture } from './uploadGlbTexture';

export type SkinnedModel = { parsed: SkinnedGlbMesh; mesh: Mesh; texture: GPUTexture };

/** Retouche un modèle lu, avant son envoi au GPU. */
export type Reshape = (id: string, parsed: SkinnedGlbMesh) => SkinnedGlbMesh;

type SpawnTarget = { scene: Scene; world: World; resourceManager: ResourceManager; device: GPUDevice };

/** Un corps animé dans la scène. `nodes` suit l’ordre des nœuds du GLB. */
export type SkinnedBody = {
  root: SceneNode;
  meshNode: SceneNode;
  nodes: SceneNode[];
  player: GltfAnimationPlayerComponent;
};

export async function loadSkinnedModel(
  resourceManager: ResourceManager,
  device: GPUDevice,
  model: { id: string; url: string },
  reshape: Reshape = (_, parsed) => parsed
): Promise<SkinnedModel> {
  const parsed = markStubble(model.id, markIrises(model.id, reshape(model.id, parseSkinnedGlb(await fetchModelBuffer(model.url)))));
  const mesh = skinnedMesh(resourceManager, model.id, parsed);
  const texture = await uploadGlbTexture(device, parsed.textureImage);
  releaseModelBuffer(model.url);
  return { parsed: { ...parsed, textureImage: UPLOADED_IMAGE }, mesh, texture };
}

export function skinnedMesh(
  resourceManager: ResourceManager,
  name: string,
  shape: Pick<SkinnedGlbMesh, 'vertices' | 'indices' | 'skinVertexData'> & Partial<Pick<SkinnedGlbMesh, 'morphs'>>
): Mesh {
  const mesh = new Mesh(shape.vertices, shape.indices, name);
  mesh.skinVertexData = shape.skinVertexData;
  if (shape.morphs?.size) {
    mesh.morphPositionDeltaData = packFaceShapes(shape.morphs, mesh.skinVertexData.byteLength / 32);
    mesh.morphTargetCount = FACE_SHAPES.length;
  }
  resourceManager.uploadMesh(mesh);
  return mesh;
}

/** Monte le squelette d’un modèle partagé : chaque corps a ses os, sa peau et son lecteur de clips. */
export function spawnSkinnedModel(
  target: SpawnTarget,
  name: string,
  { parsed, mesh, texture }: SkinnedModel,
  clips: SkinnedGlbClip[],
  tinted = false
): SkinnedBody {
  const { scene, world } = target;
  const root = new SceneNode(name, world);
  scene.add(root);

  const nodes = parsed.nodes.map((node, gltfIndex) => {
    const sceneNode = new SceneNode(node.name, world);
    world.addComponent(sceneNode.entityId, new GltfNodeIndexComponent(gltfIndex));
    applyNodeBindPose(world, sceneNode, node);
    return sceneNode;
  });
  for (const [gltfIndex, node] of parsed.nodes.entries()) {
    for (const childIndex of node.children) {
      const child = nodes[childIndex];
      if (child) nodes[gltfIndex]?.add(child);
    }
  }
  for (const rootIndex of parsed.sceneRoots) {
    const sceneRoot = nodes[rootIndex];
    if (sceneRoot) root.add(sceneRoot);
  }

  const meshNode = nodes[parsed.meshNodeIndex];
  if (!meshNode) throw new Error(`Le squelette de ${name} n’a pas de mesh.`);
  dressNode(target, name, meshNode, { parsed, mesh, texture }, nodes, tinted);
  attachFace(world, root.entityId, meshNode.entityId, parsed, nodes);
  attachHairTail(world, root.entityId, parsed.nodes, nodes);

  const player = new GltfAnimationPlayerComponent(clips);
  for (const [gltfIndex, node] of nodes.entries()) {
    player.nodeEntityByGltfIndex.set(gltfIndex, node.entityId);
  }
  world.addComponent(root.entityId, player);
  return { root, meshNode, nodes, player };
}

/** Une seconde peau sur un corps déjà posé. Son modèle a les mêmes nœuds, dans le même ordre. */
export function spawnWornModel(
  target: SpawnTarget,
  name: string,
  model: SkinnedModel,
  body: SkinnedBody,
  tinted = false
): SceneNode {
  const node = new SceneNode(name, target.world);
  body.meshNode.add(node);
  // Par une emmanchure ou un col ouvert, on voit l’intérieur du vêtement : il a deux faces.
  dressNode(target, name, node, { ...model, parsed: { ...model.parsed, doubleSided: true } }, body.nodes, tinted);
  return node;
}

function dressNode(
  { world, resourceManager, device }: SpawnTarget,
  name: string,
  meshNode: SceneNode,
  { parsed, mesh, texture }: SkinnedModel,
  nodes: readonly SceneNode[],
  tinted = false
): void {
  const skin = new SkinnedMeshComponent(parsed.jointIndices.length, device);
  skin.jointCount = parsed.jointIndices.length;
  skin.inverseBindMatrices = new Float32Array(parsed.inverseBindMatrices);
  skin.jointEntities = parsed.jointIndices.map((jointIndex) => {
    const joint = nodes[jointIndex];
    if (!joint) throw new Error(`Le squelette de ${name} a un os manquant.`);
    return joint.entityId;
  });
  skin.skinGltfIndex = parsed.nodes[parsed.meshNodeIndex]?.skin ?? 0;

  const weights = mesh.morphDeltaGpuBuffer ? new MorphWeightsComponent(device, FACE_SHAPES.length, FACE_SHAPES.length) : null;
  if (weights) world.addComponent(meshNode.entityId, weights);

  const material = skinnedPropMaterial(
    resourceManager,
    `${name}-${mesh.name}`,
    texture,
    parsed.doubleSided,
    skin.jointPaletteGpuBuffer!,
    { tinted, ...(weights ? { morphs: { deltas: mesh.morphDeltaGpuBuffer!, weights: weights.uniformBuffer } } : {}) }
  );
  world.addComponent(meshNode.entityId, new RenderableComponent(mesh, material));
  world.addComponent(meshNode.entityId, skin);
}

function applyNodeBindPose(world: World, node: SceneNode, bind: SkinnedGlbMesh['nodes'][number]): void {
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (!transform) return;
  vec3.set(transform.position, ...bind.translation);
  quat.set(transform.rotation, ...bind.rotation);
  vec3.set(transform.scale, ...bind.scale);
  transform.updateLocalTransform();
}
