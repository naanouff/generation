// Smooths the half resolution occlusion and lays it on the scene, in one pass.
// Texels at another depth weigh little, so occlusion stays on its own side of an edge.
// Placed before transparents so particles cannot stamp occlusion squares into the scene.

#include "../shared/structs.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var sceneTex: texture_2d<f32>;
@group(1) @binding(2) var depthTex: texture_depth_2d;
@group(1) @binding(3) var aoTex: texture_2d<f32>;

#include "../shared/valley_half_res.wgsl"

const DEPTH_SHARPNESS: f32 = 8.0;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let full_dim = vec2<f32>(textureDimensions(depthTex));
    let half_dim = vec2<f32>(textureDimensions(aoTex));
    let pixel = vec2<i32>(floor(uv * full_dim));
    let color = textureLoad(sceneTex, pixel, 0);
    if (textureLoad(depthTex, pixel, 0) >= 0.9999) {
        return color;
    }

    let here = valley_view_distance(pixel);
    let at = uv * half_dim - 0.5;
    let base = vec2<i32>(floor(at));
    let last = vec2<i32>(half_dim) - 1;
    var total = 0.0;
    var weights = 0.0;
    for (var y = -1; y <= 2; y++) {
        for (var x = -1; x <= 2; x++) {
            let texel = base + vec2<i32>(x, y);
            let inside = clamp(texel, vec2<i32>(0), last);
            let away = (vec2<f32>(texel) - at) * 2.0;
            let there = valley_view_distance(valley_source_pixel(inside, half_dim, full_dim));
            let weight = exp(-0.2 * dot(away, away) - DEPTH_SHARPNESS * abs(here - there)) + 1e-5;
            total += textureLoad(aoTex, inside, 0).r * weight;
            weights += weight;
        }
    }
    return vec4<f32>(color.rgb * total / weights, color.a);
}
