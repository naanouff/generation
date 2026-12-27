struct HighlightParams {
    tint: vec4<f32>,
};

@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var sceneTexture: texture_2d<f32>;
@group(0) @binding(2) var hoverMask: texture_2d<f32>;
@group(0) @binding(3) var selectionMask: texture_2d<f32>;
@group(0) @binding(4) var<uniform> params: HighlightParams;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let scene = textureSample(sceneTexture, s, uv);
    let hover = textureSample(hoverMask, s, uv).r;
    let selected = textureSample(selectionMask, s, uv).r;
    if (hover > 0.5 && selected < 0.5) {
        let lit = mix(scene.rgb, params.tint.rgb, params.tint.a);
        return vec4<f32>(lit, scene.a);
    }
    return scene;
}
