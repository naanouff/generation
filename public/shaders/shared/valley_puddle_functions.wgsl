// Rain puddle look: dark water film in a ring of wet mud, hit by raindrops.
// One sheet lies on the ground; `hold` says how well each spot keeps water, `waterline` how high the rain came.
// Sky reflection comes from PBR roughness, not painted highlights.

fn valley_puddle_hash(p: vec2<f32>) -> f32 {
    return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453123);
}

fn valley_puddle_noise(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let low = mix(valley_puddle_hash(i), valley_puddle_hash(i + vec2<f32>(1.0, 0.0)), u.x);
    let high = mix(valley_puddle_hash(i + vec2<f32>(0.0, 1.0)), valley_puddle_hash(i + vec2<f32>(1.0, 1.0)), u.x);
    return mix(low, high, u.y);
}

// Above 0 water stands, just below the ground is muddy.
fn valley_puddle_depth(hold: f32, waterline: f32, world_pos: vec3<f32>) -> f32 {
    let p = world_pos.xz;
    let ragged = (valley_puddle_noise(p * 1.9) - 0.5) * 0.26 + (valley_puddle_noise(p * 5.3 + vec2<f32>(3.1, 7.7)) - 0.5) * 0.1;
    // The noise only shapes the shore: ground that holds nothing stays dry.
    return hold + ragged * smoothstep(0.08, 0.35, hold) - waterline;
}

fn valley_puddle_water(depth: f32) -> f32 {
    return smoothstep(-0.02, 0.02, depth);
}

fn valley_puddle_rim(depth: f32) -> f32 {
    return smoothstep(-0.05, 0.0, depth) * (1.0 - smoothstep(0.02, 0.09, depth));
}

fn valley_puddle_look(depth: f32) -> vec4<f32> {
    let mud = vec3<f32>(0.085, 0.062, 0.042);
    let shallow = vec3<f32>(0.17, 0.145, 0.11);
    let deep = vec3<f32>(0.075, 0.085, 0.08);
    let water = mix(shallow, deep, smoothstep(0.0, 0.35, depth));
    return vec4<f32>(mix(mud, water, valley_puddle_water(depth)), 1.0);
}

fn valley_puddle_opacity(depth: f32) -> f32 {
    let mud = smoothstep(-0.2, -0.01, depth) * 0.5;
    let water = mix(0.6, 0.92, smoothstep(0.0, 0.3, depth));
    return mix(mud, water, valley_puddle_water(depth));
}

fn valley_puddle_roughness(roughness: f32, depth: f32) -> f32 {
    return mix(0.62, roughness, valley_puddle_water(depth));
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

fn valley_puddle_normal(depth: f32, time: f32, world_pos: vec3<f32>, rain: f32) -> vec3<f32> {
    // Slope of the shore, read from the screen: the water meets the ground in a soft lip.
    let px = dpdx(world_pos);
    let py = dpdy(world_pos);
    let fx = dpdx(depth);
    let fy = dpdy(depth);
    let det = px.x * py.z - px.z * py.x;
    let safe = select(det, 1e-9, abs(det) < 1e-9);
    let slope = clamp(vec2<f32>(fx * py.z - fy * px.z, fy * px.x - fx * py.x) / safe, vec2<f32>(-3.0), vec2<f32>(3.0));
    let p = world_pos.xz;
    let drops = valley_puddle_drops(p, time, 0.34) + valley_puddle_drops(p + vec2<f32>(0.17, 0.23), time * 1.3, 0.47);
    let tilt = slope * 0.12 * valley_puddle_rim(depth) - drops * 0.5 * rain * valley_puddle_water(depth);
    return normalize(vec3<f32>(-tilt.x, 1.0, -tilt.y));
}
