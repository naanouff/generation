@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var sceneTexture: texture_2d<f32>;
@group(0) @binding(2) var hoverOutline: texture_2d<f32>;
@group(0) @binding(3) var selectionOutline: texture_2d<f32>;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let scene = textureSample(sceneTexture, s, uv);
    let hover = textureSample(hoverOutline, s, uv);
    let selected = textureSample(selectionOutline, s, uv);
    var color = mix(scene.rgb, hover.rgb, hover.a);
    color = mix(color, selected.rgb, selected.a);
    return vec4<f32>(color, scene.a);
}
