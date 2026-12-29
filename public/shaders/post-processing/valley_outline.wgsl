// Hover highlight, hover stroke and selection stroke, laid on the picture in one pass.
// The scene comes first in the pass inputs: when the pass is off, the engine hands it over untouched.

struct OutlineParams {
    hoverTint: vec4<f32>,
    hoverStroke: vec4<f32>,
    selectionStroke: vec4<f32>,
};

@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var sceneTexture: texture_2d<f32>;
@group(0) @binding(2) var hoverMask: texture_2d<f32>;
@group(0) @binding(3) var selectionMask: texture_2d<f32>;
@group(0) @binding(4) var<uniform> params: OutlineParams;

fn covered(mask: texture_2d<f32>, pixel: vec2<i32>) -> bool {
    let last = vec2<i32>(textureDimensions(mask)) - 1;
    return textureLoad(mask, clamp(pixel, vec2<i32>(0), last), 0).r > 0.5;
}

/** One screen pixel on each side of the object's border. */
fn onEdge(mask: texture_2d<f32>, pixel: vec2<i32>, center: bool) -> bool {
    return covered(mask, pixel + vec2<i32>(1, 0)) != center
        || covered(mask, pixel - vec2<i32>(1, 0)) != center
        || covered(mask, pixel + vec2<i32>(0, 1)) != center
        || covered(mask, pixel - vec2<i32>(0, 1)) != center;
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let scene = textureSampleLevel(sceneTexture, s, uv, 0.0);
    let pixel = vec2<i32>(floor(uv * vec2<f32>(textureDimensions(hoverMask))));
    let hovered = covered(hoverMask, pixel);
    let selected = covered(selectionMask, pixel);

    var color = scene.rgb;
    if (hovered && !selected) {
        color = mix(color, params.hoverTint.rgb, params.hoverTint.a);
    }
    if (onEdge(hoverMask, pixel, hovered)) {
        color = mix(color, params.hoverStroke.rgb, params.hoverStroke.a);
    }
    if (onEdge(selectionMask, pixel, selected)) {
        color = mix(color, params.selectionStroke.rgb, params.selectionStroke.a);
    }
    return vec4<f32>(color, scene.a);
}
