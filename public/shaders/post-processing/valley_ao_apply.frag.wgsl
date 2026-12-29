// Lays the half resolution occlusion of valley_ao_blur.frag.wgsl on the scene.
// Texels at another depth weigh little, so occlusion stays on its own side of an edge.
// Placed before transparents so particles cannot stamp occlusion squares into the scene.

#include "../shared/structs.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var sceneTex: texture_2d<f32>;
@group(1) @binding(2) var depthTex: texture_depth_2d;
@group(1) @binding(3) var aoTex: texture_2d<f32>;

#include "../shared/valley_half_res.wgsl"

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
    let share = fract(at);
    var total = 0.0;
    var weights = 0.0;
    for (var y = 0; y <= 1; y++) {
        for (var x = 0; x <= 1; x++) {
            let inside = clamp(base + vec2<i32>(x, y), vec2<i32>(0), last);
            let there = valley_view_distance(valley_source_pixel(inside, half_dim, full_dim));
            let near = mix(1.0 - share, share, vec2<f32>(f32(x), f32(y)));
            let weight = (near.x * near.y + 1e-3) * valley_same_surface(here, there);
            total += textureLoad(aoTex, inside, 0).r * weight;
            weights += weight;
        }
    }
    return vec4<f32>(color.rgb * total / weights, color.a);
}
