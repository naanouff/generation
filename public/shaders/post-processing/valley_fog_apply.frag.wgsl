// Lays the half resolution fog of valley_fog_light.frag.wgsl on the scene.
// The scene comes first in the pass inputs: when the pass is off, the engine hands it over untouched.

#include "../shared/structs.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var sceneTex: texture_2d<f32>;
@group(1) @binding(2) var depthTex: texture_depth_2d;
@group(1) @binding(3) var fogTex: texture_2d<f32>;

#include "../shared/valley_half_res.wgsl"

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let full_dim = vec2<f32>(textureDimensions(depthTex));
    let half_dim = vec2<f32>(textureDimensions(fogTex));
    let pixel = vec2<i32>(floor(uv * full_dim));
    let here = valley_view_distance(pixel);
    let at = uv * half_dim - 0.5;
    let base = vec2<i32>(floor(at));
    let last = vec2<i32>(half_dim) - 1;
    let share = fract(at);

    var fog = vec4<f32>(0.0);
    var weights = 0.0;
    for (var y = 0; y <= 1; y++) {
        for (var x = 0; x <= 1; x++) {
            let inside = clamp(base + vec2<i32>(x, y), vec2<i32>(0), last);
            let there = valley_view_distance(valley_source_pixel(inside, half_dim, full_dim));
            let near = mix(1.0 - share, share, vec2<f32>(f32(x), f32(y)));
            let weight = near.x * near.y / (0.02 + abs(here - there) / here) + 1e-5;
            fog += textureLoad(fogTex, inside, 0) * weight;
            weights += weight;
        }
    }
    fog /= weights;
    return vec4<f32>(textureLoad(sceneTex, pixel, 0).rgb * fog.a + fog.rgb, 1.0);
}
