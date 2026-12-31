// Halo of the bright parts, at a quarter of the resolution. cinematic_grade.frag.wgsl lays it on the image.

@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var sceneTex: texture_2d<f32>;

const TAPS: i32 = 48;
const GOLDEN_ANGLE: f32 = 2.39996323;
/** Reach of the halo, as a share of the image height. */
const REACH: f32 = 0.09;

/** Only what is brighter than a lit surface glows; the fire is capped or it would fill the screen. */
fn bright(uv: vec2<f32>) -> vec3<f32> {
    let color = min(textureSampleLevel(sceneTex, s, uv, 0.0).rgb, vec3<f32>(4.0));
    let peak = max(color.r, max(color.g, color.b));
    return color * smoothstep(1.0, 2.0, peak);
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let dim = vec2<f32>(textureDimensions(sceneTex));
    // The engine sampler wraps around: stay inside, or one edge glows on the opposite one.
    let inset = 0.5 / dim;
    var color = bright(uv);
    var weights = 1.0;
    for (var i = 1; i <= TAPS; i++) {
        let away = f32(i) / f32(TAPS);
        let angle = f32(i) * GOLDEN_ANGLE;
        let offset = vec2<f32>(cos(angle), sin(angle)) * away * REACH * vec2<f32>(dim.y / dim.x, 1.0);
        let weight = exp(-3.0 * away * away) * away * 4.0;
        color += bright(clamp(uv + offset, inset, 1.0 - inset)) * weight;
        weights += weight;
    }
    return vec4<f32>(color / weights, 1.0);
}
