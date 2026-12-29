/**
 * @file hiz-generator.compute.wgsl
 * @project w3dts
 * @author Cyril TARRIET
 * @date 2026-01-16
 * @description Compute shader for generating Hi-Z (Hierarchical-Z) mipmap pyramid from depth buffer.
 * Uses MAX-depth reduction: stores the farthest visible surface depth in each tile.
 * This enables conservative occlusion: cull only objects farther than the farthest visible surface.
 * On odd source dimensions (NPOT), also samples the leftover +2 column/row so no far depth is lost.
 */

// Input: Source mip level from the Hi-Z pyramid (r32float)
@group(0) @binding(0) var sourceMip: texture_2d<f32>;

// Output: Destination mip level (next level in pyramid)
@group(0) @binding(1) var destMip: texture_storage_2d<r32float, write>;

// Sampler for reading depth values
@group(0) @binding(2) var depthSampler: sampler;

// Uniform buffer with mip level info
struct HiZParams {
    sourceMipLevel: u32,
    destMipLevel: u32,
    sourceWidth: u32,
    sourceHeight: u32,
};

@group(0) @binding(3) var<uniform> params: HiZParams;

@compute @workgroup_size(16, 16, 1)
fn main(@builtin(global_invocation_id) globalId: vec3<u32>) {
    let destCoord = vec2<u32>(globalId.xy);

    let destSize = vec2<u32>(textureDimensions(destMip));
    if (destCoord.x >= destSize.x || destCoord.y >= destSize.y) {
        return;
    }

    let sourceCoord = destCoord * 2u;
    // Odd source dims leave a leftover column/row beyond the 2x2 block — include it.
    let maxOx = select(1u, 2u, (params.sourceWidth & 1u) != 0u);
    let maxOy = select(1u, 2u, (params.sourceHeight & 1u) != 0u);

    var maxDepth = 0.0;
    for (var oy = 0u; oy <= maxOy; oy++) {
        let sy = sourceCoord.y + oy;
        if (sy >= params.sourceHeight) {
            continue;
        }
        for (var ox = 0u; ox <= maxOx; ox++) {
            let sx = sourceCoord.x + ox;
            if (sx >= params.sourceWidth) {
                continue;
            }
            let sampleDepth = textureLoad(sourceMip, vec2<i32>(i32(sx), i32(sy)), 0).r;
            maxDepth = max(maxDepth, sampleDepth);
        }
    }

    textureStore(destMip, vec2<i32>(destCoord), vec4<f32>(maxDepth, 0.0, 0.0, 0.0));
}
