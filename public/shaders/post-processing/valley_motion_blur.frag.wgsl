// Blur of a moving camera: each pixel is averaged along the way it came since the previous image.
// Only the camera counts, so people and animals stay sharp when the view is still.
// The image comes first in the pass inputs: when the pass is off, the engine hands it over untouched.

#include "../shared/structs.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

struct Shutter {
    // Share of the move kept, from the exposure time.
    share: f32,
    // Longest trail, as a share of the image height.
    longest: f32,
    unused_a: f32,
    unused_b: f32,
};

@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var imageTex: texture_2d<f32>;
@group(1) @binding(2) var depthTex: texture_depth_2d;
@group(1) @binding(3) var<uniform> reprojection: mat4x4<f32>;
@group(1) @binding(4) var<uniform> shutter: Shutter;

const TAPS: i32 = 12;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let dim = vec2<f32>(textureDimensions(depthTex));
    let pixel = vec2<i32>(floor(uv * dim));
    let depth = textureLoad(depthTex, pixel, 0);
    let image = textureLoad(imageTex, pixel, 0);

    let clip = vec4<f32>(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, depth, 1.0);
    let past = reprojection * clip;
    if (past.w <= 0.0) {
        return image;
    }
    let past_ndc = past.xy / past.w;
    let past_uv = vec2<f32>(past_ndc.x * 0.5 + 0.5, 0.5 - past_ndc.y * 0.5);
    var trail = (uv - past_uv) * dim * shutter.share;
    let size = length(trail);
    if (size < 1.0) {
        return image;
    }
    trail *= min(1.0, shutter.longest * dim.y / size);

    // A different start on each pixel turns the steps between taps into a fine grain.
    let grain = fract(52.9829189 * fract(dot(vec2<f32>(pixel), vec2<f32>(0.06711056, 0.00583715))));
    // The engine sampler wraps around: stay half a pixel inside, or the sky shows along the bottom.
    let inset = 0.5 / dim;
    var color = vec3<f32>(0.0);
    for (var i = 0; i < TAPS; i++) {
        let along = (f32(i) + grain) / f32(TAPS) - 0.5;
        let at = clamp(uv + trail * along / dim, inset, 1.0 - inset);
        color += textureSampleLevel(imageTex, s, at, 0.0).rgb;
    }
    return vec4<f32>(color / f32(TAPS), image.a);
}
