// Cancels the 4 texel noise of valley_ao.frag.wgsl, without crossing the edges of objects.

#include "../shared/structs.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var depthTex: texture_depth_2d;
@group(1) @binding(2) var aoTex: texture_2d<f32>;

#include "../shared/valley_half_res.wgsl"

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let full_dim = vec2<f32>(textureDimensions(depthTex));
    let half_dim = vec2<f32>(textureDimensions(aoTex));
    let texel = vec2<i32>(floor(uv * half_dim));
    let last = vec2<i32>(half_dim) - 1;
    let here = valley_view_distance(valley_source_pixel(texel, half_dim, full_dim));

    var total = 0.0;
    var weights = 0.0;
    for (var y = -2; y <= 2; y++) {
        for (var x = -2; x <= 2; x++) {
            let inside = clamp(texel + vec2<i32>(x, y), vec2<i32>(0), last);
            let there = valley_view_distance(valley_source_pixel(inside, half_dim, full_dim));
            // Half weight on the rim: exactly 4 texels wide, and centred.
            let rim = select(1.0, 0.5, abs(x) == 2) * select(1.0, 0.5, abs(y) == 2);
            let weight = rim * valley_same_surface(here, there);
            total += textureLoad(aoTex, inside, 0).r * weight;
            weights += weight;
        }
    }
    return vec4<f32>(vec3<f32>(total / weights), 1.0);
}
