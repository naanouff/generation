/**
 * @file tonemapping.frag.wgsl
 * @project w3dts
 * @description HDR to perceptual sRGB LDR tone mapping pass.
 * Defaults to the official Khronos PBR Neutral operator (`params.mode < 0.5`) with optional
 * ACES filmic (`params.mode >= 0.5`), followed by IEC 61966-2-1 `linear_to_srgb` encoding
 * for `rgba8unorm` / `bgra8unorm` targets.
 * @author Cyril Tarriet
 */

struct TonemapParams {
    exposure: f32,
    mode: f32, // 0.0 = Khronos PBR Neutral (default), 1.0 = ACESFitted
};

@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var hdrTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> params: TonemapParams;

fn ACESFitted(color: vec3<f32>) -> vec3<f32> {
    let a = 2.51;
    let b = 0.03;
    let c = 2.43;
    let d = 0.59;
    let e = 0.14;
    return clamp((color * (a * color + b)) / (color * (c * color + d) + e), vec3<f32>(0.0), vec3<f32>(1.0));
}

fn pbrNeutralToneMapping(color_in: vec3<f32>) -> vec3<f32> {
    let startCompression: f32 = 0.8 - 0.04;
    let desaturation: f32 = 0.15;

    var color = max(color_in, vec3<f32>(0.0));
    let x = min(color.r, min(color.g, color.b));
    let offset = select(0.04, x - 6.25 * x * x, x < 0.08);
    color = color - vec3<f32>(offset);

    let peak = max(color.r, max(color.g, color.b));
    if (peak < startCompression) {
        return color;
    }

    let d = 1.0 - startCompression;
    let newPeak = 1.0 - (d * d) / (peak + d - startCompression);
    color = color * (newPeak / peak);

    let g = 1.0 - 1.0 / (desaturation * (peak - newPeak) + 1.0);
    return mix(color, vec3<f32>(newPeak), g);
}

fn linear_to_srgb(linear: vec3<f32>) -> vec3<f32> {
    let c = clamp(linear, vec3<f32>(0.0), vec3<f32>(1.0));
    let lo = c * 12.92;
    let hi = 1.055 * pow(c, vec3<f32>(1.0 / 2.4)) - vec3<f32>(0.055);
    return select(hi, lo, c <= vec3<f32>(0.0031308));
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let hdrColor = max(textureSample(hdrTex, s, uv).rgb, vec3<f32>(0.0)) * params.exposure;
    let mappedLinear = select(pbrNeutralToneMapping(hdrColor), ACESFitted(hdrColor), params.mode >= 0.5);
    return vec4<f32>(linear_to_srgb(mappedLinear), 1.0);
}
