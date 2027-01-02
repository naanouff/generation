// The wind in leaves and grass. `gale`: 0, the breeze of a calm day; 1, a storm.

// Storm gusts: they come and go, and shake faster than the breeze.
fn wind_gust(calm: f32, inst: vec3<f32>, time: f32, gale: f32) -> f32 {
    let travel = dot(inst.xz, vec2<f32>(0.34, 0.24));
    let shake = sin(travel - time * 3.4) * 0.6 + sin(travel * 2.7 - time * 7.1) * 0.4;
    let gust = 0.65 + 0.35 * sin(dot(inst.xz, vec2<f32>(0.14, 0.10)) - time * 1.3);
    return mix(calm, shake * gust * 1.6, gale);
}

// A tuft one unit high: its foot holds, its tips bend.
fn wind_tuft(local: vec3<f32>, inst: vec3<f32>, time: f32, strength: f32, gale: f32) -> vec3<f32> {
    let travel = dot(inst.xz, vec2<f32>(0.34, 0.24));
    let calm = sin(travel - time * 1.15) * 0.7 + sin(dot(inst.xz, vec2<f32>(0.14, 0.10)) - time * 0.58 + 1.7) * 0.3;
    let bend = wind_gust(calm, inst, time, gale) * strength * local.y * local.y;
    return local + vec3<f32>(0.82, 0.0, 0.57) * bend;
}
