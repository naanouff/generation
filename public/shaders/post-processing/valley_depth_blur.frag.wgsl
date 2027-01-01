// Depth of field of the close view, at half resolution: rgb = blurred scene, a = share covered by a blurred foreground.
// A sharp subject never spills on the background behind it; a blurred foreground does spill on the subject.
// Reads the image of valley_depth_blur_scene.frag.wgsl; valley_depth_blur_apply.frag.wgsl lays the result on the scene.

// rgb = scene, a = distance along the view axis.
@group(0) @binding(0) var sceneTex: texture_2d<f32>;
@group(0) @binding(1) var<uniform> lens: LensParams;

#include "../shared/valley_lens.wgsl"

const TAPS: i32 = 40;
const GOLDEN_ANGLE: f32 = 2.39996323;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let dim = vec2<f32>(textureDimensions(sceneTex));
    let last = vec2<i32>(dim) - 1;
    let pixel = vec2<i32>(floor(uv * dim));
    let center = textureLoad(sceneTex, clamp(pixel, vec2<i32>(0), last), 0);
    let here = center.a;
    let reach = lens.radius * dim.y;
    let own = valley_lens_blur(here) * reach;

    var color = center.rgb;
    var covered = 0.0;
    for (var i = 1; i <= TAPS; i++) {
        let away = sqrt(f32(i) / f32(TAPS)) * reach;
        let angle = f32(i) * GOLDEN_ANGLE;
        let at = pixel + vec2<i32>(round(vec2<f32>(cos(angle), sin(angle)) * away));
        let tap = textureLoad(sceneTex, clamp(at, vec2<i32>(0), last), 0);
        var spread = valley_lens_blur(tap.a) * reach;
        if (tap.a > here) {
            spread = min(spread, own);
        }
        let reached = smoothstep(away - 0.75, away + 0.75, spread);
        color += mix(color / f32(i), tap.rgb, reached);
        covered += reached * step(tap.a, min(here, lens.focus) - 0.05);
    }
    return vec4<f32>(color / f32(TAPS + 1), clamp(2.0 * covered / f32(TAPS), 0.0, 1.0));
}
