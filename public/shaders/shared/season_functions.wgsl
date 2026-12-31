// Seasons for Tison. `season` = (autumn, snow, spring, unused), every share between 0 and 1.
// `life` is the colour of a plant instance: r = vigour, g = leaves still held, b = its own autumn hue.

fn season_hash(p: vec3<f32>) -> f32 {
    return fract(sin(dot(p, vec3<f32>(127.1, 311.7, 74.7))) * 43758.5453);
}

fn season_noise(p: vec3<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let x00 = mix(season_hash(i), season_hash(i + vec3<f32>(1.0, 0.0, 0.0)), u.x);
    let x10 = mix(season_hash(i + vec3<f32>(0.0, 1.0, 0.0)), season_hash(i + vec3<f32>(1.0, 1.0, 0.0)), u.x);
    let x01 = mix(season_hash(i + vec3<f32>(0.0, 0.0, 1.0)), season_hash(i + vec3<f32>(1.0, 0.0, 1.0)), u.x);
    let x11 = mix(season_hash(i + vec3<f32>(0.0, 1.0, 1.0)), season_hash(i + vec3<f32>(1.0, 1.0, 1.0)), u.x);
    return mix(mix(x00, x10, u.y), mix(x01, x11, u.y), u.z);
}

// Clumps the size of a hand to a head, spread over 0..1.
fn season_clump(pos: vec3<f32>) -> f32 {
    let n = season_noise(pos * 2.6) * 0.7 + season_noise(pos * 7.3) * 0.3;
    return clamp((n - 0.2) / 0.6, 0.0, 1.0);
}

// Tufts of leaves: small enough for a crown to thin out instead of being bitten.
fn season_tuft(pos: vec3<f32>) -> f32 {
    let n = season_noise(pos * 8.0) * 0.55 + season_noise(pos * 19.0) * 0.45;
    return clamp((n - 0.2) / 0.6, 0.0, 1.0);
}

// Snow lands on what faces the sky first, then thickens over the slopes.
fn season_snow_cover(pos: vec3<f32>, normal: vec3<f32>, snow: f32) -> f32 {
    let edge = mix(1.35, 0.34, snow) + (season_clump(pos) - 0.5) * 0.45;
    return smoothstep(edge - 0.05, edge + 0.05, normalize(normal).y) * step(0.001, snow);
}

fn season_snow_look(color: vec4<f32>, pos: vec3<f32>, normal: vec3<f32>, season: vec4<f32>) -> vec4<f32> {
    let cover = season_snow_cover(pos, normal, season.y);
    return vec4<f32>(mix(color.rgb, vec3<f32>(0.80, 0.85, 0.90), cover), color.a);
}

fn season_foliage_look(
    texel: vec4<f32>,
    life: vec4<f32>,
    pos: vec3<f32>,
    normal: vec3<f32>,
    season: vec4<f32>,
    deciduous: f32,
    snow_canopy: f32
) -> vec4<f32> {
    let leaf = smoothstep(0.0, 0.03, texel.g - max(texel.r, texel.b));
    let clump = season_clump(pos);
    let tuft = season_tuft(pos);

    // A tree that sheds is drawn with its bare twin, which brings the trunk.
    if (snow_canopy < 0.5 && life.g < 0.999 && (leaf < 0.5 || tuft >= life.g)) {
        discard;
    }
    // The bare tree is modelled with snow on its branches: it only holds what has fallen.
    let puff = snow_canopy * smoothstep(0.62, 0.88, texel.b / max(texel.r, 0.001));
    if (puff > 0.5 && tuft >= smoothstep(0.35, 0.95, season.y)) {
        discard;
    }

    let light = dot(texel.rgb, vec3<f32>(0.30, 0.59, 0.11)) / 0.20;
    var warm = mix(vec3<f32>(0.36, 0.05, 0.02), vec3<f32>(0.54, 0.17, 0.02), smoothstep(0.0, 0.45, life.b));
    warm = mix(warm, vec3<f32>(0.60, 0.38, 0.06), smoothstep(0.45, 1.0, life.b));
    let turned = smoothstep(clump * 0.6, clump * 0.6 + 0.4, season.x * deciduous) * leaf
        // What grows back in spring is green from the first leaf.
        * (1.0 - smoothstep(0.0, 0.15, season.z));
    var color = mix(texel.rgb, warm * clamp(light, 0.35, 1.5), turned);
    color = color * mix(vec3<f32>(1.0), vec3<f32>(1.30, 1.18, 0.85), season.z * leaf * deciduous);
    color = mix(vec3<f32>(0.20, 0.13, 0.08) * clamp(light, 0.4, 1.6), color, clamp(life.r + puff, 0.0, 1.0));

    color = mix(color, vec3<f32>(0.76, 0.81, 0.86), puff * 0.6);
    let cover = season_snow_cover(pos, normal, season.y) * (1.0 - puff);
    // Beyond 1, vigour is the pale air in front of a distant tree.
    return vec4<f32>(mix(color, vec3<f32>(0.80, 0.85, 0.90), cover) * max(1.0, life.r), texel.a);
}
