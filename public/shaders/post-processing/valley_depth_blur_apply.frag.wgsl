// Lays the half resolution blur of valley_depth_blur.frag.wgsl on the scene.
// The scene comes first in the pass inputs: when the pass is off, the engine hands it over untouched.

#include "../shared/structs.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var sceneTex: texture_2d<f32>;
@group(1) @binding(2) var depthTex: texture_depth_2d;
@group(1) @binding(3) var blurTex: texture_2d<f32>;
@group(1) @binding(4) var<uniform> lens: LensParams;

#include "../shared/valley_half_res.wgsl"
#include "../shared/valley_lens.wgsl"

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let full_dim = vec2<f32>(textureDimensions(depthTex));
    let half_dim = vec2<f32>(textureDimensions(blurTex));
    let pixel = vec2<i32>(floor(uv * full_dim));
    let color = textureLoad(sceneTex, pixel, 0);
    let own = valley_lens_blur(valley_view_distance(pixel));

    let at = uv * half_dim - 0.5;
    let base = vec2<i32>(floor(at));
    let last = vec2<i32>(half_dim) - 1;
    let share = fract(at);
    var blurred = vec4<f32>(0.0);
    var weights = 0.0;
    for (var y = 0; y <= 1; y++) {
        for (var x = 0; x <= 1; x++) {
            let inside = clamp(base + vec2<i32>(x, y), vec2<i32>(0), last);
            let there = valley_lens_blur(valley_view_distance(valley_source_pixel(inside, half_dim, full_dim)));
            let near = mix(1.0 - share, share, vec2<f32>(f32(x), f32(y)));
            // A texel as blurred as this pixel is on the same side of the edge.
            let weight = (near.x * near.y + 1e-3) / (0.03 + abs(own - there));
            blurred += textureLoad(blurTex, inside, 0) * weight;
            weights += weight;
        }
    }
    blurred /= weights;
    // Under two pixels of blur the half resolution image would only look soft: ease into it.
    let radius = own * lens.radius * full_dim.y;
    let amount = max(smoothstep(0.5, 3.0, radius), blurred.a);
    return vec4<f32>(mix(color.rgb, blurred.rgb, amount), color.a);
}
