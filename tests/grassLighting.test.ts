import { describe, expect, it } from 'vitest';
import pbrMaster from '../public/shaders/graph_templates/pbr_master_node.wgsl?raw';

describe('valley grass lighting', () => {
  it('keeps skyward grass normals from flipping into the ground on back faces', () => {
    expect(pbrMaster).toContain('is_front');
    expect(pbrMaster).toContain('N.y <= 0.35');
    expect(pbrMaster).not.toMatch(
      /let N = normalize\(\{\{normal\}\}\) \* select\(-1\.0, 1\.0, is_front\);/
    );
  });
});
