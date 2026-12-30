import { describe, expect, it } from 'vitest';
import { modelledStructureKinds, structureModel, structurePropPose } from '../src/mocup/blockout/structureModels';

describe('objects left on a structure', () => {
  it('keeps their size and height in metres, whatever the scale of the structure', () => {
    const prop = { id: 'p', url: 'p.glb', x: 0.4, y: 0.9, z: -0.2, yaw: 0.5 };
    const scale = 2.5;
    const minY = -0.4;
    const pose = structurePropPose(prop, scale, minY);
    expect(pose.x * scale).toBeCloseTo(0.4);
    expect((pose.y - minY) * scale).toBeCloseTo(0.9);
    expect(pose.z * scale).toBeCloseTo(-0.2);
    expect(pose.scale[0] * scale).toBeCloseTo(1);
  });

  it('lays a fish trap on the fishing stand and a bobbin in the sewing shelter', () => {
    const laid = modelledStructureKinds().filter((kind) => structureModel(kind)!.props);
    expect(laid.sort()).toEqual(['fishing_stand', 'sewing_shelter']);
  });
});
