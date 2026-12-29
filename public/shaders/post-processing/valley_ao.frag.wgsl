// Horizon based ambient occlusion of the valley, at half resolution.
// Same measure as the engine's hbao.frag.wgsl. Its noise repeats every 4 texels instead of being random,
// so valley_ao_blur.frag.wgsl, 4 texels wide, cancels it exactly.

#include "../shared/structs.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var depthTex: texture_depth_2d;
@group(1) @binding(2) var normalTex: texture_2d<f32>;

struct AoParams {
    radius: f32,
    intensity: f32,
    bias: f32,
    steps: f32,
};
@group(1) @binding(3) var<uniform> params: AoParams;

#include "../shared/valley_half_res.wgsl"

const DIRECTIONS: i32 = 8;
const TURN: f32 = 6.28318531;
const ORDER = array<f32, 16>(0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);

fn view_position(pixel: vec2<i32>, dim: vec2<f32>) -> vec3<f32> {
    let ndc = (vec2<f32>(pixel) + 0.5) / dim * vec2<f32>(2.0, -2.0) + vec2<f32>(-1.0, 1.0);
    let away = valley_view_distance(pixel);
    let slope = vec2<f32>(frame.projectionMatrix[0][0], frame.projectionMatrix[1][1]);
    return vec3<f32>(ndc / slope * away, -away);
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>, @builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {
    let dim = vec2<f32>(textureDimensions(depthTex));
    let pixel = vec2<i32>(floor(uv * dim));
    if (params.steps < 1.0 || textureLoad(depthTex, pixel, 0) >= 0.9999) {
        return vec4<f32>(1.0);
    }

    let here = view_position(pixel, dim);
    let normal = normalize(textureLoad(normalTex, pixel, 0).xyz * 2.0 - 1.0);
    let reach = params.radius * dim.y * 0.5 * frame.projectionMatrix[1][1] / max(-here.z, 0.1);
    let stride = clamp(reach, 3.0, 128.0) / params.steps;

    var order = ORDER;
    let cell = vec2<u32>(at.xy) % 4u;
    let turn = order[cell.y * 4u + cell.x] / 16.0;
    let shift = order[cell.x * 4u + (cell.y + 2u) % 4u] / 16.0;

    var occlusion = 0.0;
    for (var d = 0; d < DIRECTIONS; d++) {
        let angle = (f32(d) + turn) * TURN / f32(DIRECTIONS);
        let heading = vec2<f32>(cos(angle), sin(angle));
        var horizon = params.bias;
        for (var step = 1.0; step <= params.steps; step += 1.0) {
            let sample = pixel + vec2<i32>(round(heading * (step - shift * 0.75) * stride));
            if (any(sample < vec2<i32>(0)) || any(sample >= vec2<i32>(dim))) {
                break;
            }
            let delta = view_position(sample, dim) - here;
            let distance = length(delta);
            if (distance > params.radius || distance < 1e-4) {
                continue;
            }
            let rise = dot(delta, normal);
            let angle_up = atan2(rise, length(delta - normal * rise));
            if (angle_up > horizon) {
                let share = distance / params.radius;
                occlusion += (sin(angle_up) - sin(horizon)) * (1.0 - share * share);
                horizon = angle_up;
            }
        }
    }
    let light = 1.0 - clamp(occlusion / f32(DIRECTIONS) * params.intensity, 0.0, 1.0);
    return vec4<f32>(vec3<f32>(light), 1.0);
}
