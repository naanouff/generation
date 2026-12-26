// Valley river look: organic flow, bank foam, clear-weather caustics.

fn valley_water_hash(p: vec2<f32>) -> f32 {
    return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453123);
}

fn valley_water_noise(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let a = valley_water_hash(i);
    let b = valley_water_hash(i + vec2<f32>(1.0, 0.0));
    let c = valley_water_hash(i + vec2<f32>(0.0, 1.0));
    let d = valley_water_hash(i + vec2<f32>(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn valley_water_wave_field(uv: vec2<f32>, time: f32) -> f32 {
    let flow = uv.y * 0.52 - time * 0.82;
    let warp = valley_water_noise(vec2<f32>(uv.x * 2.3, flow * 0.62));
    let n1 = valley_water_noise(vec2<f32>(uv.x * 3.05 + warp * 1.35, flow));
    let n2 = valley_water_noise(vec2<f32>(uv.x * 7.2 - 1.6, flow * 1.78 + warp * 0.85));
    let n3 = sin(flow * 2.15 + warp * 4.4 + uv.x * 1.55);
    return (n1 - 0.5) * 0.56 + (n2 - 0.5) * 0.27 + n3 * 0.17;
}

fn valley_water_foam(uv: vec2<f32>, time: f32) -> f32 {
    let edge = abs(uv.x - 0.5);
    let rim = smoothstep(0.355, 0.495, edge);
    let drift = uv.y * 0.9 - time * 0.95;
    let n = valley_water_noise(vec2<f32>(uv.x * 6.5, drift));
    let n2 = valley_water_noise(vec2<f32>(uv.x * 14.0 + 1.8, drift * 1.65));
    let broken = smoothstep(0.16, 0.64, n * 0.62 + n2 * 0.38);
    return clamp(rim * (0.48 + 0.52 * broken), 0.0, 1.0);
}

fn valley_water_caustic(uv: vec2<f32>, time: f32) -> f32 {
    let flow = uv.y * 0.68 - time * 0.52;
    let p = vec2<f32>(uv.x * 8.6, flow);
    let a = valley_water_noise(p);
    let b = valley_water_noise(p * 1.62 + vec2<f32>(1.7, time * 0.21));
    let ridge = 1.0 - smoothstep(0.018, 0.155, abs(a - b));
    return ridge * ridge;
}

fn valley_water_look(uv: vec2<f32>, time: f32, weather_clear: f32) -> vec4<f32> {
    let wave = valley_water_wave_field(uv, time);
    let deep = vec3<f32>(0.42, 0.68, 0.82);
    let shallow = vec3<f32>(0.62, 0.82, 0.92);
    var color = mix(deep, shallow, 0.38 + wave * 0.16 + (1.0 - abs(uv.x - 0.5) * 1.25) * 0.12);
    let foam = valley_water_foam(uv, time);
    let caustic = valley_water_caustic(uv, time) * clamp(weather_clear, 0.0, 1.0) * (1.0 - foam);
    color += vec3<f32>(0.55, 0.72, 0.58) * caustic * 0.22;
    color = mix(color, vec3<f32>(0.93, 0.97, 0.99), foam);
    return vec4<f32>(color, 1.0);
}

fn valley_water_opacity(uv: vec2<f32>, time: f32) -> f32 {
    let foam = valley_water_foam(uv, time);
    return mix(0.38, 0.9, foam);
}

fn valley_water_normal(uv: vec2<f32>, time: f32) -> vec3<f32> {
    let e = 0.034;
    let h = valley_water_wave_field(uv, time);
    let hx = valley_water_wave_field(uv + vec2<f32>(e, 0.0), time);
    let hy = valley_water_wave_field(uv + vec2<f32>(0.0, e), time);
    let dx = (hx - h) / e;
    let dz = (hy - h) / e;
    return normalize(vec3<f32>(-dx * 0.42, 1.0, -dz * 0.42));
}
