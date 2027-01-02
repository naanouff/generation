// The picture of a cut scene: air, colours, halo, lens defects, grain and black bars, on the finished image.
// Values come from gradeParams() in src/cinematic/stage/picture.ts. All zero leaves the image untouched.

#include "../shared/structs.wgsl"
#include "../shared/cinematic_air.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

struct GradeParams {
    contrast: f32,
    saturation: f32,
    temperature: f32,
    tint: f32,
    shadows: vec3<f32>,
    vignette: f32,
    highlights: vec3<f32>,
    grain: f32,
    aberration: f32,
    glow: f32,
    // Width over height of the picture between the black bars; 0 for none.
    bars: f32,
    grain_frame: f32,
    // Toward the sun; w is how much colour it keeps in a world without any.
    sun: vec4<f32>,
};

// Values come from emberParams() in the same file.
struct EmberParams {
    // World position of each ember; w is the reach of its glow in the air, 0 when it is not there.
    places: array<vec4<f32>, 2>,
    // How far an ember tints the image with its own light, in metres; 0 for none.
    reach: f32,
    // How far the colours have come back around the embers, in metres; 0 for not yet.
    front: f32,
    // 0 to 1: how well the embers burn.
    fire: f32,
    unused: f32,
};

@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var imageTex: texture_2d<f32>;
@group(1) @binding(2) var depthTex: texture_depth_2d;
@group(1) @binding(3) var glowTex: texture_2d<f32>;
@group(1) @binding(4) var mistTex: texture_2d<f32>;
@group(1) @binding(5) var<uniform> grade: GradeParams;
@group(1) @binding(6) var<uniform> embers: EmberParams;
@group(1) @binding(7) var<uniform> air: AirParams;

#include "../shared/valley_half_res.wgsl"

const LUMA = vec3<f32>(0.2126, 0.7152, 0.0722);

fn hash(p: vec3<f32>) -> f32 {
    var q = fract(p * 0.1031);
    q += dot(q, q.zyx + 31.32);
    return fract((q.x + q.y) * q.z);
}

// Past this distance the land counts as one, and the sky comes after it, from the horizon up.
const FARTHEST_LAND: f32 = 250.0;
const SKY_RISE: f32 = 150.0;

struct EmberLight {
    // 0 to 1: the glow in the air, which stays when the colours are back.
    air: f32,
    // 0 to 1: the light of the ember on what is around it.
    ground: f32,
    // 0 to 1: the colours are back.
    awake: f32,
    // 0 to 1: the edge of the returning colours, where the light passes.
    edge: f32,
};

/** The half resolution mist of cinematic_mist.frag.wgsl, read without spilling over the edges of things. */
fn mist_at(uv: vec2<f32>) -> vec4<f32> {
    let full_dim = vec2<f32>(textureDimensions(depthTex));
    let half_dim = vec2<f32>(textureDimensions(mistTex));
    let here = valley_view_distance(vec2<i32>(floor(uv * full_dim)));
    let at = uv * half_dim - 0.5;
    let last = vec2<i32>(half_dim) - 1;
    let share = fract(at);
    var mist = vec4<f32>(0.0);
    var weights = 0.0;
    for (var y = 0; y <= 1; y++) {
        for (var x = 0; x <= 1; x++) {
            let texel = clamp(vec2<i32>(floor(at)) + vec2<i32>(x, y), vec2<i32>(0), last);
            let there = valley_view_distance(valley_source_pixel(texel, half_dim, full_dim));
            let near = mix(1.0 - share, share, vec2<f32>(f32(x), f32(y)));
            let weight = near.x * near.y * valley_same_surface(here, there) + 1e-5;
            mist += textureLoad(mistTex, texel, 0) * weight;
            weights += weight;
        }
    }
    return mist / weights;
}

fn ember_light(at: Seen) -> EmberLight {
    var result = EmberLight(0.0, 0.0, 0.0, 0.0);
    if (embers.reach <= 0.0 && embers.front <= 0.0) {
        return result;
    }
    let far = at.far;
    let ray = at.ray;
    let seen = ray * far;
    let sky = at.sky;

    var nearest = 1e6;
    for (var i = 0; i < 2; i++) {
        let place = embers.places[i];
        if (place.w <= 0.0) {
            continue;
        }
        let toward = place.xyz - frame.cameraPosition;
        let to_surface = select(length(seen - toward), 1e6, sky);
        nearest = min(nearest, to_surface);
        if (embers.reach > 0.0) {
            // The glow hangs in the air around the ember, even in front of a far background.
            let along = clamp(dot(toward, ray), 0.0, far);
            result.air = max(result.air, 1.0 - smoothstep(0.4 * place.w, place.w, length(ray * along - toward)));
            result.ground = max(result.ground, embers.fire * (1.0 - smoothstep(0.12 * embers.reach, embers.reach, to_surface)));
        }
    }
    if (embers.front > 0.0) {
        let away = select(min(nearest, FARTHEST_LAND), FARTHEST_LAND + SKY_RISE * max(ray.y, 0.0), sky);
        let soft = embers.front * 0.3;
        result.awake = 1.0 - smoothstep(embers.front - soft, embers.front, away);
        // A small ring sits on ground the ember already lights: at full strength it would burn out.
        result.edge = 4.0 * result.awake * (1.0 - result.awake) * mix(0.3, 1.0, smoothstep(0.5, 4.0, embers.front));
    }
    return result;
}

/** The light of the tison on grey: deep orange, then gold where it is bright. */
fn ember_tone(light: f32) -> vec3<f32> {
    return mix(vec3<f32>(1.45, 0.62, 0.16) * light, vec3<f32>(1.0, 0.84, 0.48), smoothstep(0.55, 1.0, light));
}

/** 0 to 1: how much of the sun is seen here. Around it, and on what it lights: the shadows stay grey. */
fn sun_light(ray: vec3<f32>, light: f32) -> f32 {
    let near = smoothstep(0.88, 1.0, dot(ray, grade.sun.xyz));
    return grade.sun.w * near * smoothstep(0.3, 0.75, light);
}

/** Pale gold where it dazzles, a soft orange around. */
fn sun_tone(light: f32) -> vec3<f32> {
    return mix(vec3<f32>(1.22, 0.84, 0.48) * light, vec3<f32>(1.0, 0.9, 0.66), smoothstep(0.7, 1.0, light));
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let dim = vec2<f32>(textureDimensions(imageTex));
    let aspect = dim.x / dim.y;
    let centred = uv - 0.5;
    let seen = look_at(uv);
    var read = uv;
    if (air.heat > 0.0 && air.fire.w > 0.0) {
        read = hot_air(uv, seen);
    }

    let split = centred * dot(centred, centred) * grade.aberration * 0.03;
    var color = vec3<f32>(
        textureSampleLevel(imageTex, s, read - split, 0.0).r,
        textureSampleLevel(imageTex, s, read, 0.0).g,
        textureSampleLevel(imageTex, s, read + split, 0.0).b
    );

    let halo = clamp(textureSampleLevel(glowTex, s, uv, 0.0).rgb * grade.glow, vec3<f32>(0.0), vec3<f32>(1.0));
    color = 1.0 - (1.0 - color) * (1.0 - halo);
    if (air.mist > 0.0) {
        let mist = mist_at(uv);
        // Flames shine through: greyed, they would lose their gold.
        color = mix(color * (1.0 - mist.a) + mist.rgb, color, smoothstep(0.45, 0.75, color.r - color.b));
    }

    color *= vec3<f32>(
        1.0 + 0.25 * grade.temperature + 0.08 * grade.tint,
        1.0 - 0.16 * grade.tint,
        1.0 - 0.25 * grade.temperature + 0.08 * grade.tint
    );
    // Around middle grey, so that contrast does not change the exposure.
    // Like the grey, it leaves where the colours are back: the last shot ends on the picture of the game.
    let ember = ember_light(seen);
    color = (color - 0.45) * (1.0 + 0.8 * grade.contrast * (1.0 - ember.awake)) + 0.45;
    let light = clamp(dot(color, LUMA), 0.0, 1.0);
    let own = color;
    // A flame already has the colour of fire: grey, then tinted, its red rim would turn brown.
    let flame = ember.air * smoothstep(0.72, 0.9, color.r - color.b);
    color = mix(vec3<f32>(light), color, 1.0 + mix(grade.saturation, 0.0, ember.awake));
    color = mix(color, sun_tone(light), sun_light(seen.ray, light) * (1.0 - ember.awake));
    color = mix(color, ember_tone(light), max(ember.air, ember.ground * (1.0 - ember.awake)));
    color = mix(color, own, flame);
    // Light passes with the edge: it adds to the image, it does not paint over it.
    color += vec3<f32>(0.62, 0.30, 0.06) * ember.edge * (0.25 + light);
    color += grade.shadows * (1.0 - light) * (1.0 - light) + grade.highlights * light * light;

    // Measured inside the bars, or their corners would hide it.
    var frame = vec2<f32>(1.0);
    if (grade.bars > 0.0) {
        frame = min(vec2<f32>(1.0), vec2<f32>(grade.bars / aspect, aspect / grade.bars));
    }
    let corner = length(centred / frame) / 0.7071;
    color *= 1.0 - grade.vignette * 0.85 * smoothstep(0.35, 1.1, corner);

    let noise = hash(vec3<f32>(floor(uv * dim), grade.grain_frame)) - 0.5;
    color += noise * grade.grain * 0.16 * (1.0 - 0.6 * light);

    let inside = step(abs(centred.x) * 2.0, frame.x) * step(abs(centred.y) * 2.0, frame.y);
    return vec4<f32>(clamp(color, vec3<f32>(0.0), vec3<f32>(1.0)) * inside, 1.0);
}
