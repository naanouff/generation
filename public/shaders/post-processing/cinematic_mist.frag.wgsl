// The cold mist of a cut scene, at half resolution: rgb = its light, a = how much it hides.
// cinematic_grade.frag.wgsl lays it on the image.

#include "../shared/structs.wgsl"
#include "../shared/cinematic_air.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var depthTex: texture_depth_2d;
@group(1) @binding(2) var<uniform> air: AirParams;

@fragment
fn fs_main(@builtin(position) at: vec4<f32>, @location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    if (air.mist <= 0.0) {
        return vec4<f32>(0.0);
    }
    // An even pattern: its neighbours cancel out once the image is read back, where a random one leaves grain.
    let dice = fract(52.9829189 * fract(dot(floor(at.xy), vec2<f32>(0.06711056, 0.00583715))));
    return cold_mist(look_at(uv), dice);
}
