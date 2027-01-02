// The scene at half resolution for valley_depth_blur.frag.wgsl: rgb = its colour, a = distance along the view axis.
// The blur then finds both in a single read.

#include "../shared/structs.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

// Depth comes first: the engine shares one layout between passes that have as many inputs and uniforms.
@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var depthTex: texture_depth_2d;
@group(1) @binding(2) var sceneTex: texture_2d<f32>;

#include "../shared/valley_half_res.wgsl"

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let dim = vec2<f32>(textureDimensions(depthTex));
    let last = vec2<i32>(dim) - 1;
    // The fire is far brighter than the rest: uncapped, one of its pixels would light a whole disc.
    let color = min(textureSampleLevel(sceneTex, s, uv, 0.0).rgb, vec3<f32>(4.0));
    return vec4<f32>(color, valley_view_distance(clamp(vec2<i32>(floor(uv * dim)), vec2<i32>(0), last)));
}
