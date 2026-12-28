// Rain puddle look: dark water film in a ring of wet mud, hit by raindrops.
// Sky reflection comes from PBR roughness, not painted highlights.

fn valley_puddle_hash(p: vec2<f32>) -> f32 {
    return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453123);
}

fn valley_puddle_rand(seed: f32, k: f32) -> f32 {
    return fract(sin(seed * 127.1 + k * 311.7) * 43758.5453123);
}

fn valley_puddle_noise(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let low = mix(valley_puddle_hash(i), valley_puddle_hash(i + vec2<f32>(1.0, 0.0)), u.x);
    let high = mix(valley_puddle_hash(i + vec2<f32>(0.0, 1.0)), valley_puddle_hash(i + vec2<f32>(1.0, 1.0)), u.x);
    return mix(low, high, u.y);
}

fn valley_puddle_blob(uv: vec2<f32>, center: vec2<f32>, radius: vec2<f32>) -> f32 {
    let d = (uv - center) / radius;
    return exp(-dot(d, d) * 1.35);
}

fn valley_puddle_field(uv: vec2<f32>, seed: f32) -> f32 {
    let p = uv * 2.0 - 1.0;
    let body = vec2<f32>(
        (valley_puddle_rand(seed, 1.0) - 0.5) * 0.16,
        (valley_puddle_rand(seed, 2.0) - 0.5) * 0.16
    );
    let body_r = vec2<f32>(
        0.4 + valley_puddle_rand(seed, 3.0) * 0.22,
        0.3 + valley_puddle_rand(seed, 4.0) * 0.2
    );
    var field = valley_puddle_blob(p, body, body_r);
    for (var i = 0; i < 5; i = i + 1) {
        let fi = f32(i);
        let ang = valley_puddle_rand(seed, 10.0 + fi) * 6.2831853;
        let dist = 0.16 + valley_puddle_rand(seed, 20.0 + fi) * 0.3;
        let center = body + vec2<f32>(cos(ang), sin(ang)) * dist;
        let radius = vec2<f32>(
            0.12 + valley_puddle_rand(seed, 30.0 + fi) * 0.2,
            0.1 + valley_puddle_rand(seed, 40.0 + fi) * 0.18
        );
        field = field + valley_puddle_blob(p, center, radius) * (0.72 + valley_puddle_rand(seed, 50.0 + fi) * 0.28);
    }
    let q = p * (2.6 + valley_puddle_rand(seed, 8.0) * 1.6) + vec2<f32>(seed * 17.0, seed * 9.0);
    let warp = (valley_puddle_noise(q) - 0.5) * 0.34 + (valley_puddle_noise(q * 2.7) - 0.5) * 0.14;
    // Fades to nothing before the edge of the quad, whatever the seed.
    let edge = 1.0 - smoothstep(0.72, 0.98, length(p));
    return (field * 1.55 + warp) * edge;
}

fn valley_puddle_rim(field: f32) -> f32 {
    let rise = smoothstep(0.88, 1.08, field);
    let fall = smoothstep(1.12, 1.42, field);
    return rise * (1.0 - fall);
}

fn valley_puddle_height(uv: vec2<f32>, seed: f32) -> f32 {
    return valley_puddle_rim(valley_puddle_field(uv, seed));
}

// 0 on the ground, 1 where water stands.
fn valley_puddle_water(field: f32) -> f32 {
    return smoothstep(0.92, 1.02, field);
}

fn valley_puddle_look(uv: vec2<f32>, seed: f32) -> vec4<f32> {
    let field = valley_puddle_field(uv, seed);
    let mud = vec3<f32>(0.085, 0.062, 0.042);
    let shallow = vec3<f32>(0.17, 0.145, 0.11);
    let deep = vec3<f32>(0.075, 0.085, 0.08);
    let water = mix(shallow, deep, smoothstep(0.98, 2.1, field));
    return vec4<f32>(mix(mud, water, valley_puddle_water(field)), 1.0);
}

fn valley_puddle_opacity(uv: vec2<f32>, seed: f32) -> f32 {
    let field = valley_puddle_field(uv, seed);
    let mud = smoothstep(0.35, 0.95, field) * 0.5;
    let water = mix(0.6, 0.92, smoothstep(0.98, 1.9, field));
    return mix(mud, water, valley_puddle_water(field));
}

fn valley_puddle_roughness(roughness: f32, uv: vec2<f32>, seed: f32) -> f32 {
    return mix(0.62, roughness, valley_puddle_water(valley_puddle_field(uv, seed)));
}

// Slope of the rings raindrops open on the water, one drop per cell and per beat.
fn valley_puddle_drops(p: vec2<f32>, time: f32, size: f32) -> vec2<f32> {
    let cell = floor(p / size);
    let clock = time * 1.1 + valley_puddle_hash(cell) * 9.0;
    let beat = floor(clock);
    let age = fract(clock);
    let drop = vec2<f32>(
        0.3 + 0.4 * valley_puddle_hash(cell + vec2<f32>(beat, 3.7)),
        0.3 + 0.4 * valley_puddle_hash(cell + vec2<f32>(5.1, beat))
    );
    let d = p / size - cell - drop;
    let dist = max(length(d), 1e-4);
    let ring = dist - age * 0.3;
    let wave = sin(ring * 62.0) * exp(-ring * ring * 420.0) * (1.0 - age) * (1.0 - age);
    return d / dist * wave;
}

fn valley_puddle_normal(uv: vec2<f32>, seed: f32, time: f32, world_pos: vec3<f32>) -> vec3<f32> {
    let eps = 0.018;
    let field = valley_puddle_field(uv, seed);
    let height = valley_puddle_rim(field);
    let hx = valley_puddle_height(uv + vec2<f32>(eps, 0.0), seed);
    let hz = valley_puddle_height(uv + vec2<f32>(0.0, eps), seed);
    let slope = vec2<f32>(hx - height, hz - height) / eps * 0.012;
    let p = world_pos.xz;
    let drops = valley_puddle_drops(p, time, 0.34) + valley_puddle_drops(p + vec2<f32>(0.17, 0.23), time * 1.3, 0.47);
    let tilt = slope - drops * 0.5 * valley_puddle_water(field);
    return normalize(vec3<f32>(-tilt.x, 1.0, -tilt.y));
}
