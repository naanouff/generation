/**
 * @file procedural_skybox_realtime.wgsl
 */

#include "../shared/structs.wgsl"
#include "../shared/noise_functions.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

struct SkyboxParams {
    sunSize: f32, // negative: ambient bake, the sun disk is left to the directional light
    sunBloom: f32,
    cloudDensity: f32,
    cloudScale: f32,
    cloudSpeed: f32,
    cloudBrightness: f32,
    starsThreshold: f32,
    timeOfDay: f32, 
};

@group(1) @binding(0) var<uniform> params: SkyboxParams;
@group(1) @binding(1) var gradientRamp: texture_2d<f32>;
@group(1) @binding(2) var rampSampler: sampler;

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex : u32) -> VertexOutput {
    let pos = array<vec3<f32>, 36>(
        vec3(-1.0, -1.0, 1.0), vec3(1.0, -1.0, 1.0), vec3(1.0, 1.0, 1.0),
        vec3(-1.0, -1.0, 1.0), vec3(1.0, 1.0, 1.0), vec3(-1.0, 1.0, 1.0),
        vec3(-1.0, -1.0, -1.0), vec3(-1.0, 1.0, -1.0), vec3(1.0, 1.0, -1.0),
        vec3(-1.0, -1.0, -1.0), vec3(1.0, 1.0, -1.0), vec3(1.0, -1.0, -1.0),
        vec3(-1.0, 1.0, -1.0), vec3(-1.0, 1.0, 1.0), vec3(1.0, 1.0, 1.0),
        vec3(-1.0, 1.0, -1.0), vec3(1.0, 1.0, 1.0), vec3(1.0, 1.0, -1.0),
        vec3(-1.0, -1.0, -1.0), vec3(1.0, -1.0, -1.0), vec3(1.0, -1.0, 1.0),
        vec3(-1.0, -1.0, -1.0), vec3(1.0, -1.0, 1.0), vec3(-1.0, -1.0, 1.0),
        vec3(1.0, -1.0, -1.0), vec3(1.0, 1.0, -1.0), vec3(1.0, 1.0, 1.0),
        vec3(1.0, -1.0, -1.0), vec3(1.0, 1.0, 1.0), vec3(1.0, -1.0, 1.0),
        vec3(-1.0, -1.0, -1.0), vec3(-1.0, -1.0, 1.0), vec3(-1.0, 1.0, 1.0),
        vec3(-1.0, -1.0, -1.0), vec3(-1.0, 1.0, 1.0), vec3(-1.0, 1.0, -1.0)
    );

    var view_no_trans = frame.viewMatrix;
    view_no_trans[3] = vec4<f32>(0.0, 0.0, 0.0, 1.0);
    let p = pos[vertexIndex];
    var output: VertexOutput;
    output.clip_position = (frame.projectionMatrix * view_no_trans * vec4<f32>(p, 1.0)).xyww;
    output.world_position = p;
    output.uv = vec2(0.0);
    output.world_normal = p;
    output.color = vec4(0.0);
    output.shadowPos = vec4(0.0);
    output.tangent_space_light_dir = vec3(0.0);
    output.tangent_space_view_dir = vec3(0.0);
    return output;
}

// Étoiles fixes : une case de cube au plus une étoile, dont le disque reste dans sa case.
// Le rayon ne descend jamais sous un pixel, sinon l'étoile clignote dès que la caméra bouge.
const STAR_CELLS: f32 = 46.0;

fn star_field(dir: vec3<f32>, pixelAngle: f32, threshold: f32) -> vec3<f32> {
    let a = abs(dir);
    var uv: vec2<f32>;
    var face: f32;
    if (a.x >= a.y && a.x >= a.z) {
        uv = dir.yz / a.x;
        face = select(1.0, 2.0, dir.x > 0.0);
    } else if (a.y >= a.z) {
        uv = dir.xz / a.y;
        face = select(3.0, 4.0, dir.y > 0.0);
    } else {
        uv = dir.xy / a.z;
        face = select(5.0, 6.0, dir.z > 0.0);
    }
    let grid = uv * STAR_CELLS;
    let cell = vec3<f32>(floor(grid), face * 17.0);
    let presence = random_val_3d(cell);
    if (presence < threshold) { return vec3<f32>(0.0); }

    let center = vec2<f32>(0.3) + 0.4 * vec2<f32>(random_val_3d(cell + 3.7), random_val_3d(cell + 9.1));
    let magnitude = pow(random_val_3d(cell + 21.3), 3.0);
    let size = mix(0.035, 0.075, magnitude);
    let pixel = pixelAngle * STAR_CELLS * (1.0 + dot(uv, uv));
    let radius = clamp(max(size, pixel), size, 0.28);
    let light = 1.0 - smoothstep(0.0, radius, distance(fract(grid), center));
    let spread = (size * size) / (radius * radius);
    let tint = mix(vec3(0.75, 0.84, 1.0), vec3(1.0, 0.86, 0.7), random_val_3d(cell + 33.9));
    return tint * light * mix(0.5, 2.2, magnitude) * max(spread, 0.25);
}

const CLOUD_DIP: f32 = 0.42;

fn cloud_thickness(p: vec2<f32>) -> f32 {
    let warp = vec2(value_noise(p * 0.7 + 4.1), value_noise(p * 0.7 + 17.3)) - 0.5;
    return fractal_noise(p + warp * 0.9, 5u);
}

@fragment
fn fs_main(input: VertexOutput) -> @location(0) vec4<f32> {
    let dir = normalize(input.world_position);
    let h = params.timeOfDay;
    let pixelAngle = length(fwidth(dir));
    
    // 1. MÉCANIQUE CÉLESTE
    let sunAngle = ((h - 6.0) / 24.0) * 6.283185; 
    let sunDir = normalize(vec3<f32>(cos(sunAngle), sin(sunAngle), 0.2));
    let moonDir = -sunDir;

    let nightFactor = smoothstep(0.1, -0.3, sunDir.y);
    // Sous un ciel couvert, ni couchant doré ni étoiles.
    let overcast = smoothstep(0.6, 0.88, params.cloudDensity);
    let sunsetFactor = exp(-pow(sunDir.y * 4.0, 2.0)) * (1.0 - overcast * 0.85);

    // 2. GRADIENT RAMP (1×N elevation ramp; time axis sample is a no-op)
    let ramp_u = dir.y * 0.5 + 0.5;
    let ramp_v = h / 24.0;
    var skyColor = textureSampleLevel(gradientRamp, rampSampler, vec2(ramp_u, ramp_v), 0.0).rgb;
    // The engine darkens its day-only ramp here; ours already follows the hour.

    // 3. SOLEIL & LUNE
    let sunDot = max(dot(dir, sunDir), 0.0);
    let discSize = abs(params.sunSize);
    let sunDisk = select(
        smoothstep(1.0 - discSize, 1.0 - discSize * 0.7, sunDot),
        0.0,
        params.sunSize < 0.0
    );
    let sunColor = mix(vec3(1.0, 0.9, 0.8), vec3(1.0, 0.4, 0.1), sunsetFactor);
    skyColor += sunColor * (sunDisk * 40.0 + pow(sunDot, 1.0 / params.sunBloom) * 0.8) * (1.0 - nightFactor);

    let moonDot = max(dot(dir, moonDir), 0.0);
    let moonDisk = smoothstep(1.0 - discSize * 1.1, 1.0 - discSize * 0.8, moonDot);
    skyColor += (moonDisk * 3.0 + pow(moonDot, 16.0) * 0.4) * vec3(0.4, 0.5, 0.8) * nightFactor;

    // 4. VOIE LACTÉE (APPEL 3D CORRIGÉ)
    if (nightFactor > 0.0) {
        let galacticDir = normalize(vec3<f32>(dir.x + dir.y, dir.y - dir.x, dir.z));
        let galacticPlane = 1.0 - abs(galacticDir.y);
        let bandMask = pow(galacticPlane, 12.0);

        let nebulaNoise = fractal_noise_3d(dir.xyz * 2.5 + 42.0, 3u);
        let nebulaEffect = smoothstep(0.3, 0.8, nebulaNoise) * bandMask;
        let nebulaCol = mix(vec3(0.02, 0.02, 0.05), vec3(0.1, 0.05, 0.15), nebulaNoise);
        skyColor += nebulaEffect * nebulaCol * nightFactor * 3.0;

        let stars = star_field(dir, pixelAngle, params.starsThreshold - bandMask * 0.03);
        skyColor += stars * nightFactor * (1.0 - overcast);
    }

    // 5. NUAGES (APPEL 2D)
    // La caméra de gestion plonge : le ciel visible passe sous l'horizon, la nappe y descend aussi.
    let cloudLift = dir.y + CLOUD_DIP;
    if (params.cloudDensity > 0.0 && cloudLift > 0.0) {
        let cloudUV = (dir.xz / (cloudLift + 0.22)) * params.cloudScale;
        let drift = frame.totalTime * params.cloudSpeed * vec2(1.0, 0.4);
        let thickness = cloud_thickness(cloudUV + drift);
        let edge = 1.0 - params.cloudDensity;
        let cloudAlpha = smoothstep(edge, edge + 0.1, thickness);

        // Relief : le flanc tourné vers le soleil reste clair, le cœur du nuage s'assombrit.
        let towardSun = cloud_thickness(cloudUV + drift + normalize(sunDir.xz) * 0.22);
        let relief = clamp(0.96 + (thickness - towardSun) * 0.9 - max(thickness - edge, 0.0) * 0.5, 0.66, 1.12);

        let dayCloud = vec3(params.cloudBrightness) * vec3(0.96, 0.98, 1.0) * relief;
        let duskCloud = vec3(1.0, 0.62, 0.42) * params.cloudBrightness * relief;
        var finalCloudColor = mix(dayCloud, duskCloud, sunsetFactor * 0.8);
        finalCloudColor = mix(finalCloudColor, vec3(0.045, 0.055, 0.095) * relief, nightFactor);
        skyColor = mix(skyColor, finalCloudColor, cloudAlpha * smoothstep(0.0, 0.16, cloudLift));
    }

    return vec4<f32>(skyColor, 1.0);
}