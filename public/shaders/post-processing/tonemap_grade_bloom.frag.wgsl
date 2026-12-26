/**
 * @file tonemap_grade_bloom.frag.wgsl
 * @project w3dts
 * @description Fused bloom add + Khronos PBR Neutral (or ACES) tone map + sRGB OETF + 3D LUT grading.
 */

@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var sceneTex: texture_2d<f32>;
@group(0) @binding(2) var bloomTex: texture_2d<f32>;
@group(0) @binding(3) var lutTex: texture_2d<f32>;

struct FusedParams {
  exposure: f32,
  bloomIntensity: f32,
  gradingIntensity: f32,
  tonemapMode: f32, // 0.0 = Khronos PBR Neutral (default), 1.0 = ACESFitted
};
@group(0) @binding(4) var<uniform> params: FusedParams;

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

fn sampleLut(color: vec3<f32>) -> vec3<f32> {
  let lutHeight = 16.0;
  let lutWidth = 256.0;
  let slices = 16.0;
  let slice = color.b * (slices - 1.0);
  let sliceZ = floor(slice);
  let sliceZNext = min(sliceZ + 1.0, slices - 1.0);
  let interp = fract(slice);
  let uv1 = vec2<f32>(
    (sliceZ * lutHeight + color.r * (lutHeight - 1.0) + 0.5) / lutWidth,
    (color.g * (lutHeight - 1.0) + 0.5) / lutHeight
  );
  let uv2 = vec2<f32>(
    (sliceZNext * lutHeight + color.r * (lutHeight - 1.0) + 0.5) / lutWidth,
    (color.g * (lutHeight - 1.0) + 0.5) / lutHeight
  );
  let graded1 = textureSample(lutTex, s, uv1).rgb;
  let graded2 = textureSample(lutTex, s, uv2).rgb;
  return mix(graded1, graded2, interp);
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
  let scene = max(textureSample(sceneTex, s, uv).rgb, vec3<f32>(0.0));
  let bloom = max(textureSample(bloomTex, s, uv).rgb, vec3<f32>(0.0));
  let hdr = (scene + bloom * params.bloomIntensity) * params.exposure;
  let mappedLinear = select(pbrNeutralToneMapping(hdr), ACESFitted(hdr), params.tonemapMode >= 0.5);
  var ldr = linear_to_srgb(mappedLinear);
  ldr = mix(ldr, sampleLut(ldr), params.gradingIntensity);
  return vec4<f32>(ldr, 1.0);
}
