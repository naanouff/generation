// The air of a cut scene: cold mist that hangs in the room, and hot air that shakes above a fire.
// The including shader binds `frame`, `depthTex` and `air`. Values come from airParams() in src/cinematic/stage/picture.ts.

struct AirParams {
    // World position of the fire; w is the height of its flames, 0 for no fire.
    fire: vec4<f32>,
    // Where the cold daylight comes in; w is the radius of the beam on the ground, 0 for no beam.
    beam_top: vec4<f32>,
    beam_foot: vec3<f32>,
    // 0 to 1: how thick the mist is.
    mist: f32,
    // 0 to 1: how much the hot air bends the image.
    heat: f32,
    // Height of the ground the mist lies on.
    floor: f32,
    unused: vec2<f32>,
};

/** What a pixel looks at: its direction from the camera, and how far the surface is. */
struct Seen {
    ray: vec3<f32>,
    far: f32,
    sky: bool,
};

fn look_at(uv: vec2<f32>) -> Seen {
    let depth = textureLoad(depthTex, vec2<i32>(floor(uv * vec2<f32>(textureDimensions(depthTex)))), 0);
    let raw = frame.inverseViewProjectionMatrix * vec4<f32>(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, min(depth, 0.99999), 1.0);
    let toward = raw.xyz / raw.w - frame.cameraPosition;
    let far = length(toward);
    return Seen(toward / far, far, depth >= 0.99999);
}

const AIR_STEPS: i32 = 18;
/** The mist is not followed any further, in metres. */
const AIR_REACH: f32 = 10.0;
/** Height at which the mist has thinned out to a third, in metres. */
const MIST_DEPTH: f32 = 0.32;

fn air_hash(p: vec3<f32>) -> f32 {
    var q = fract(p * 0.1031);
    q += dot(q, q.zyx + 31.32);
    return fract((q.x + q.y) * q.z);
}

fn air_noise(p: vec3<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let e = vec2<f32>(0.0, 1.0);
    let low = mix(mix(air_hash(i), air_hash(i + e.yxx), u.x), mix(air_hash(i + e.xyx), air_hash(i + e.yyx), u.x), u.y);
    let high = mix(mix(air_hash(i + e.xxy), air_hash(i + e.yxy), u.x), mix(air_hash(i + e.xyy), air_hash(i + e.yyy), u.x), u.y);
    return mix(low, high, u.z);
}

/** Banks that lie on the ground and drift. The fire dries the air around it. */
fn mist_density(p: vec3<f32>) -> f32 {
    let time = frame.totalTime;
    let drift = vec3<f32>(time * 0.07, -time * 0.02, time * 0.04);
    // Above head height nothing is left of the banks: only a thin haze.
    let low = max(0.0, exp(-max(0.0, p.y - air.floor) / MIST_DEPTH) - 0.01);
    var density = 0.04;
    if (low > 0.0) {
        let banks = air_noise(p * vec3<f32>(1.5, 2.6, 1.5) + drift * 1.5) * 0.65 + air_noise(p * vec3<f32>(3.9, 6.0, 3.9) - drift * 4.0) * 0.35;
        density += 4.5 * low * smoothstep(0.42, 0.7, banks);
    }
    if (air.fire.w > 0.0) {
        density *= smoothstep(1.0, 3.0, length(p - air.fire.xyz) / air.fire.w);
    }
    return density;
}

/** 0 to 1: how well the beam lights this point. */
fn beam_light(p: vec3<f32>) -> f32 {
    if (air.beam_top.w <= 0.0) {
        return 0.0;
    }
    let axis = air.beam_foot - air.beam_top.xyz;
    let along = clamp(dot(p - air.beam_top.xyz, axis) / dot(axis, axis), 0.0, 1.0);
    let away = length(p - air.beam_top.xyz - axis * along) / (air.beam_top.w * mix(0.5, 1.0, along));
    if (away >= 1.0) {
        return 0.0;
    }
    // Smoke and dust pass through it: it is never even.
    let dust = air_noise(p * vec3<f32>(3.0, 1.4, 3.0) + vec3<f32>(0.0, frame.totalTime * 0.12, 0.0));
    return (1.0 - smoothstep(0.45, 1.0, away)) * (0.45 + 0.8 * dust);
}

/** The mist between the camera and the surface. rgb: its light. a: how much it hides. */
fn cold_mist(seen: Seen, dice: f32) -> vec4<f32> {
    let step_size = min(seen.far, AIR_REACH) / f32(AIR_STEPS);
    var light = vec3<f32>(0.0);
    var clear = 1.0;
    for (var i = 0; i < AIR_STEPS; i++) {
        let p = frame.cameraPosition + seen.ray * (f32(i) + dice) * step_size;
        let beam = beam_light(p);
        let kept = exp(-air.mist * (mist_density(p) + 1.7 * beam) * step_size);
        light += clear * (1.0 - kept) * mix(vec3<f32>(0.36, 0.43, 0.52), vec3<f32>(0.86, 0.94, 1.0), min(beam, 1.0));
        clear *= kept;
    }
    return vec4<f32>(light, 1.0 - clear);
}

/** Where to read the image: the hot air above the fire bends what is behind it. */
fn hot_air(uv: vec2<f32>, seen: Seen) -> vec2<f32> {
    let toward = air.fire.xyz - frame.cameraPosition;
    // Where the ray crosses the column, seen as an upright sheet through the fire.
    let near = dot(toward.xz, toward.xz) / max(dot(toward.xz, seen.ray.xz), 0.0001);
    if (near > seen.far + 0.1 || near <= 0.0) {
        return uv;
    }
    let size = air.fire.w;
    let from_fire = (seen.ray * near - toward) / size;
    let side = length(from_fire.xz) * sign(from_fire.x * toward.z - from_fire.z * toward.x);
    let up = from_fire.y;
    let column = (1.0 - smoothstep(0.35, 1.0, abs(side) / (0.6 + 0.28 * max(up, 0.0)))) * smoothstep(0.2, 1.0, up) * (1.0 - smoothstep(2.2, 4.6, up));
    let time = frame.totalTime;
    let rising = vec3<f32>(side * 3.2, up * 2.0 - time * 2.6, time * 0.6);
    let fine = vec3<f32>(side * 7.0, up * 4.2 - time * 4.4, time * 0.9);
    let shake = vec2<f32>(air_noise(rising) + 0.5 * air_noise(fine), air_noise(rising + 19.0) + 0.5 * air_noise(fine + 43.0)) - 0.75;
    // The same shake looks smaller from further away.
    return uv + shake * vec2<f32>(1.0, 0.6) * column * air.heat * 0.2 * size / near;
}
