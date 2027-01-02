import { InstancedMeshComponent, RenderableComponent, Scene, SceneNode, World } from '@naanouff/w3dts-core';
import { ParticleEmitterComponent } from '@naanouff/w3dts-particles';
import { describe, expect, it } from 'vitest';
import { SetRoots, VALLEY_ROOT } from '../../src/cinematic/stage/setRoots';

function stage() {
  const world = new World();
  const scene = new Scene(world);
  const roots = new SetRoots(scene, world);
  const put = <T extends object>(set: string, component: T): { entity: number; component: T } => {
    const node = new SceneNode('thing', world);
    roots.of(set).add(node);
    world.addComponent(node.entityId, component);
    return { entity: node.entityId, component };
  };
  const mesh = (set: string) => put(set, new RenderableComponent({} as never, {} as never, true));
  const crowd = (set: string) => put(set, new InstancedMeshComponent({} as never, {} as never, {} as never, 3));
  const smoke = (set: string) => put(set, new ParticleEmitterComponent());
  const drawn = (entity: number): boolean => world.getComponent(entity, InstancedMeshComponent) !== undefined;
  return { world, roots, mesh, crowd, smoke, drawn };
}

describe('set roots', () => {
  it('gives one root per set', () => {
    const { roots } = stage();
    expect(roots.of('path')).toBe(roots.of('path'));
    expect(roots.of('path')).not.toBe(roots.of('combe'));
  });

  it('shows only the asked sets, whatever they are made of', () => {
    const { roots, mesh, crowd, smoke, drawn } = stage();
    const [here, there] = ['path', 'combe'].map((set) => ({ mesh: mesh(set), crowd: crowd(set), smoke: smoke(set) }));
    const seen = ({ mesh, crowd, smoke }: NonNullable<typeof here>) => [mesh.component.visible, drawn(crowd.entity), smoke.component.enabled];
    roots.show(['path']);
    expect([seen(here!), seen(there!)]).toEqual([[true, true, true], [false, false, false]]);
    roots.show(['combe']);
    expect([seen(here!), seen(there!)]).toEqual([[false, false, false], [true, true, true]]);
  });

  it('hides what loads late in a hidden set', () => {
    const { roots, mesh, crowd, drawn } = stage();
    roots.of('path');
    roots.show([]);
    const late = { mesh: mesh('path'), crowd: crowd('path') };
    roots.settle();
    expect([late.mesh.component.visible, drawn(late.crowd.entity)]).toEqual([false, false]);
  });

  it('vanishes at once when given up, without touching the valley', () => {
    const { world, roots, mesh, crowd, smoke, drawn } = stage();
    const valley = new Scene(world);
    const tree = new SceneNode('tree', world);
    valley.add(tree);
    const kept = new RenderableComponent({} as never, {} as never, true);
    world.addComponent(tree.entityId, kept);
    roots.adopt(VALLEY_ROOT, valley);
    const gone = { mesh: mesh('path'), crowd: crowd('path'), smoke: smoke('path') };
    roots.vanish();
    expect([gone.mesh.component.visible, drawn(gone.crowd.entity), gone.smoke.component.enabled]).toEqual([false, false, false]);
    expect(kept.visible).toBe(true);
  });

  it('leaves off a smoke that was off before its set was hidden', () => {
    const { roots, smoke } = stage();
    const { component } = smoke('path');
    component.enabled = false;
    roots.show([]);
    roots.show(['path']);
    expect(component.enabled).toBe(false);
  });
});
