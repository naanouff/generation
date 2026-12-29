struct FrameUniforms {
    projectionMatrix: mat4x4<f32>,
    viewMatrix: mat4x4<f32>,
    inverseViewProjectionMatrix: mat4x4<f32>,
    cameraPosition: vec3<f32>,
};

struct PreviewUniforms {
    centerRadius: vec4<f32>,
    layerPad: vec4<f32>,
};

@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(1) @binding(0) var probePrefilter: texture_cube_array<f32>;
@group(1) @binding(1) var probeSampler: sampler;
@group(1) @binding(2) var<uniform> preview: PreviewUniforms;

struct VsOut {
    @builtin(position) clip: vec4<f32>,
    @location(0) normal: vec3<f32>,
};

@vertex
fn vs_main(@location(0) position: vec3<f32>, @location(1) normal: vec3<f32>) -> VsOut {
    let world = preview.centerRadius.xyz + position * preview.centerRadius.w;
    var out: VsOut;
    out.clip = frame.projectionMatrix * frame.viewMatrix * vec4<f32>(world, 1.0);
    out.normal = normal;
    return out;
}

@fragment
fn fs_main(input: VsOut) -> @location(0) vec4<f32> {
    let dir = normalize(input.normal);
    let layer = i32(preview.layerPad.x);
    let rgb = textureSampleLevel(probePrefilter, probeSampler, dir, layer, 0.0).rgb;
    return vec4<f32>(rgb, 1.0);
}
