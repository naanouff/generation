// Depth of field of the close view, at half resolution: rgb = blurred scene, a = share covered by a blurred foreground.
// A sharp subject never spills on the background behind it; a blurred foreground does spill on the subject.
// valley_depth_blur_apply.frag.wgsl lays it on the scene.

#include "../shared/structs.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

// Depth comes first: the engine shares one layout between passes that have as many inputs and uniforms.
@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var depthTex: texture_depth_2d;
@group(1) @binding(2) var sceneTex: texture_2d<f32>;
@group(1) @binding(3) var<uniform> lens: LensParams;

#include "../shared/valley_half_res.wgsl"
#include "../shared/valley_lens.wgsl"

const TAPS: i32 = 40;
const GOLDEN_ANGLE: f32 = 2.39996323;

/** The fire is far brighter than the rest: uncapped, one of its pixels would light a whole disc. */
fn scene_color(uv: vec2<f32>) -> vec3<f32> {
    return min(textureSampleLevel(sceneTex, s, uv, 0.0).rgb, vec3<f32>(4.0));
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let dim = vec2<f32>(textureDimensions(depthTex));
    let last = vec2<i32>(dim) - 1;
    let here = valley_view_distance(clamp(vec2<i32>(floor(uv * dim)), vec2<i32>(0), last));
    // The engine sampler wraps around: stay half a pixel inside, or the sky shows along the bottom.
    let inset = 0.5 / dim;
    let reach = lens.radius * dim.y;
    let own = valley_lens_blur(here) * reach;

    var color = scene_color(uv);
    var covered = 0.0;
    for (var i = 1; i <= TAPS; i++) {
        let away = sqrt(f32(i) / f32(TAPS)) * reach;
        let angle = f32(i) * GOLDEN_ANGLE;
        let at = clamp(uv + vec2<f32>(cos(angle), sin(angle)) * away / dim, inset, 1.0 - inset);
        let there = valley_view_distance(clamp(vec2<i32>(floor(at * dim)), vec2<i32>(0), last));
        var spread = valley_lens_blur(there) * reach;
        if (there > here) {
            spread = min(spread, own);
        }
        let reached = smoothstep(away - 1.5, away + 1.5, spread);
        color += mix(color / f32(i), scene_color(at), reached);
        covered += reached * step(there, min(here, lens.focus) - 0.05);
    }
    return vec4<f32>(color / f32(TAPS + 1), clamp(2.0 * covered / f32(TAPS), 0.0, 1.0));
}
