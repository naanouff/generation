/**
 * @file prefilter.frag.wgsl
 * @project w3dts
 * @description Khronos / Karis split-sum specular environment pre-filtering using Hammersley GGX
 * importance sampling (`N = V = R`) and solid-angle filtered mip selection.
 * @author Cyril Tarriet
 */

#include "../shared/math_common.wgsl"
#include "../shared/structs.wgsl"

struct PrefilterParams {
    roughness: f32,
    envResolution: f32,
};

@group(0) @binding(1) var environmentMap: texture_cube<f32>;
@group(0) @binding(2) var envSampler: sampler;
@group(0) @binding(3) var<uniform> params: PrefilterParams;

const SAMPLE_COUNT: u32 = 512u;

fn RadicalInverse_VdC(bits_in: u32) -> f32 {
    var bits = bits_in;
    bits = (bits << 16u) | (bits >> 16u);
    bits = ((bits & 0x55555555u) << 1u) | ((bits & 0xAAAAAAAAu) >> 1u);
    bits = ((bits & 0x33333333u) << 2u) | ((bits & 0xCCCCCCCCu) >> 2u);
    bits = ((bits & 0x0F0F0F0Fu) << 4u) | ((bits & 0xF0F0F0F0u) >> 4u);
    bits = ((bits & 0x00FF00FFu) << 8u) | ((bits & 0xFF00FF00u) >> 8u);
    return f32(bits) * 2.3283064365386963e-10;
}

fn Hammersley(i: u32, N: u32) -> vec2<f32> {
    return vec2<f32>(f32(i) / f32(N), RadicalInverse_VdC(i));
}

fn DistributionGGX_Prefilter(NdotH: f32, roughness: f32) -> f32 {
    let a = roughness * roughness;
    let a2 = a * a;
    let nh2 = NdotH * NdotH;
    let denom = max(nh2 * (a2 - 1.0) + 1.0, 1e-8);
    let ratio = a / denom;
    return ratio * ratio * INV_PI;
}

fn ImportanceSampleGGX(Xi: vec2<f32>, roughness: f32, N: vec3<f32>) -> vec3<f32> {
    let a = roughness * roughness;
    let a2 = a * a;
    let phi = 2.0 * PI * Xi.x;
    let cosTheta = sqrt((1.0 - Xi.y) / (1.0 + (a2 - 1.0) * Xi.y));
    let sinTheta = sqrt(max(1.0 - cosTheta * cosTheta, 0.0));

    let H_local = vec3<f32>(sinTheta * cos(phi), sinTheta * sin(phi), cosTheta);
    let up = select(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 0.0, 1.0), abs(N.z) < 0.999);
    let tangent = normalize(cross(up, N));
    let bitangent = cross(N, tangent);

    return normalize(tangent * H_local.x + bitangent * H_local.y + N * H_local.z);
}

@fragment
fn main(@location(0) local_pos: vec3<f32>) -> @location(0) vec4<f32> {
    let N = normalize(local_pos);
    let R = N;
    let V = R;
    let r = clamp(params.roughness, 0.0, 1.0);

    // Mirror fast-path: mip 0 preserves crisp reflections at roughness == 0 without Monte-Carlo variance.
    if (r <= 1e-4) {
        return vec4<f32>(textureSampleLevel(environmentMap, envSampler, R, 0.0).rgb, 1.0);
    }

    let texDim = f32(max(textureDimensions(environmentMap).x, 1u));
    let envRes = max(params.envResolution, texDim);
    let maxEnvMip = f32(max(textureNumLevels(environmentMap), 1u) - 1u);
    let saTexel = (4.0 * PI) / max(6.0 * envRes * envRes, 1.0);

    var prefilteredColor = vec3<f32>(0.0);
    var totalWeight: f32 = 0.0;

    for (var i: u32 = 0u; i < SAMPLE_COUNT; i = i + 1u) {
        let Xi = Hammersley(i, SAMPLE_COUNT);
        let H = ImportanceSampleGGX(Xi, r, N);
        let HdotV = max(dot(H, V), 0.0);
        let L = normalize(2.0 * HdotV * H - V);

        let NdotL = max(dot(N, L), 0.0);
        if (NdotL > 0.0) {
            let NdotH = max(dot(N, H), 0.0);
            let D = DistributionGGX_Prefilter(NdotH, r);
            let pdf = (D * NdotH) / max(4.0 * HdotV, 1e-5) + 1e-4;
            let saSample = 1.0 / (f32(SAMPLE_COUNT) * pdf);
            let mipLevel = clamp(0.5 * log2(max(saSample / saTexel, 1.0)), 0.0, maxEnvMip);

            prefilteredColor += textureSampleLevel(environmentMap, envSampler, L, mipLevel).rgb * NdotL;
            totalWeight += NdotL;
        }
    }

    prefilteredColor = prefilteredColor / max(totalWeight, 1e-5);
    return vec4<f32>(prefilteredColor, 1.0);
}
