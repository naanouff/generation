/**
 * @file irradiance.frag.wgsl
 * @project w3dts
 * @description Pre-integrates diffuse cosine-weighted hemisphere irradiance from a mipped HDR environment cubemap.
 * @author Cyril Tarriet
 */

#include "../shared/math_common.wgsl"
#include "../shared/structs.wgsl"

@group(0) @binding(1) var environmentMap: texture_cube<f32>;
@group(0) @binding(2) var envSampler: sampler;

@fragment
fn main(@location(0) local_pos: vec3<f32>) -> @location(0) vec4<f32> {
    let normal = normalize(local_pos);
    var irradiance = vec3<f32>(0.0);

    var up = vec3<f32>(0.0, 1.0, 0.0);
    if (abs(normal.y) > 0.999) {
        up = vec3<f32>(1.0, 0.0, 0.0);
    }
    let right = normalize(cross(up, normal));
    let tangent_up = cross(normal, right);

    let sampleDelta = 0.025;
    var nrSamples = 0u;

    // Select source mip matching the angular step (~64 texels/face) to suppress 1-texel HDR sun aliasing.
    let envDim = f32(max(textureDimensions(environmentMap).x, 1u));
    let maxEnvMip = f32(max(textureNumLevels(environmentMap), 1u) - 1u);
    let irrMip = clamp(log2(max(envDim / 64.0, 1.0)), 0.0, maxEnvMip);

    for (var phi = 0.0; phi < 2.0 * PI; phi = phi + sampleDelta) {
        for (var theta = 0.0; theta < 0.5 * PI; theta = theta + sampleDelta) {
            let tangentSample = vec3<f32>(sin(theta) * cos(phi), sin(theta) * sin(phi), cos(theta));
            let sampleVec = tangentSample.x * right + tangentSample.y * tangent_up + tangentSample.z * normal;
            irradiance += textureSampleLevel(environmentMap, envSampler, sampleVec, irrMip).rgb * cos(theta) * sin(theta);
            nrSamples += 1u;
        }
    }

    irradiance = PI * irradiance * (1.0 / f32(max(nrSamples, 1u)));
    return vec4<f32>(irradiance, 1.0);
}
