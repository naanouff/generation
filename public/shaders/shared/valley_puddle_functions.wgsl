// Rain puddle look: dark water film. Sky reflection comes from PBR roughness, not painted highlights.

fn valley_puddle_hash(p: vec2<f32>) -> f32 {
    return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453123);
}

fn valley_puddle_rand(seed: f32, k: f32) -> f32 {
    return fract(sin(seed * 127.1 + k * 311.7) * 43758.5453123);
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
    let warp_scale = 5.4 + valley_puddle_rand(seed, 8.0) * 4.2;
    let warp = (valley_puddle_hash(p * warp_scale + vec2<f32>(seed * 17.0, seed * 9.0)) - 0.5)
        * (0.05 + valley_puddle_rand(seed, 9.0) * 0.08);
    return field + warp;
}

fn valley_puddle_rim(field: f32) -> f32 {
    let rise = smoothstep(0.88, 1.08, field);
    let fall = smoothstep(1.12, 1.42, field);
    return rise * (1.0 - fall);
}

fn valley_puddle_height(uv: vec2<f32>, seed: f32) -> f32 {
    return valley_puddle_rim(valley_puddle_field(uv, seed));
}

fn valley_puddle_look(uv: vec2<f32>, seed: f32) -> vec4<f32> {
    let field = valley_puddle_field(uv, seed);
    let depth = smoothstep(1.02, 1.38, field);
    let shallow = vec3<f32>(0.10, 0.13, 0.14);
    let deep = vec3<f32>(0.045, 0.07, 0.085);
    return vec4<f32>(mix(shallow, deep, depth), 1.0);
}

fn valley_puddle_opacity(uv: vec2<f32>, seed: f32) -> f32 {
    let field = valley_puddle_field(uv, seed);
    let mask = smoothstep(0.9, 1.12, field);
    return mask * mix(0.5, 0.78, smoothstep(1.05, 1.4, field));
}

fn valley_puddle_normal(uv: vec2<f32>, seed: f32) -> vec3<f32> {
    let eps = 0.018;
    let height = valley_puddle_height(uv, seed);
    let hx = valley_puddle_height(uv + vec2<f32>(eps, 0.0), seed);
    let hz = valley_puddle_height(uv + vec2<f32>(0.0, eps), seed);
    let dx = (hx - height) / eps;
    let dz = (hz - height) / eps;
    let strength = 0.62;
    return normalize(vec3<f32>(-dx * strength, 1.0, -dz * strength));
}
