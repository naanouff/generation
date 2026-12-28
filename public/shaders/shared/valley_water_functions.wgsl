// Valley river look: bank foam, depth color, clear-weather caustics.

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

fn valley_water_smoothstep(edge0: f32, edge1: f32, x: f32) -> f32 {
    let t = clamp((x - edge0) / max(edge1 - edge0, 1e-5), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
}

fn valley_water_dist_seg(p: vec2<f32>, a: vec2<f32>, b: vec2<f32>) -> f32 {
    let ab = b - a;
    let denom = max(dot(ab, ab), 1e-6);
    let t = clamp(dot(p - a, ab) / denom, 0.0, 1.0);
    return length(p - (a + ab * t));
}

fn valley_water_river_dist(p: vec2<f32>) -> f32 {
    var best = 1e6;
    best = min(best, valley_water_dist_seg(p, vec2<f32>(-10.0, -36.0), vec2<f32>(-13.0, -22.0)));
    best = min(best, valley_water_dist_seg(p, vec2<f32>(-13.0, -22.0), vec2<f32>(-11.0, -10.0)));
    best = min(best, valley_water_dist_seg(p, vec2<f32>(-11.0, -10.0), vec2<f32>(-9.0, 0.0)));
    best = min(best, valley_water_dist_seg(p, vec2<f32>(-9.0, 0.0), vec2<f32>(-11.0, 12.0)));
    best = min(best, valley_water_dist_seg(p, vec2<f32>(-11.0, 12.0), vec2<f32>(-7.0, 24.0)));
    best = min(best, valley_water_dist_seg(p, vec2<f32>(-7.0, 24.0), vec2<f32>(-3.0, 36.0)));
    return best;
}

fn valley_water_wave_field(uv: vec2<f32>, time: f32) -> f32 {
    let flow = uv.y * 0.52 - time * 0.82;
    let warp = valley_water_noise(vec2<f32>(uv.x * 2.3, flow * 0.62));
    let n1 = valley_water_noise(vec2<f32>(uv.x * 3.05 + warp * 1.35, flow));
    let n2 = valley_water_noise(vec2<f32>(uv.x * 7.2 - 1.6, flow * 1.78 + warp * 0.85));
    let n3 = sin(flow * 2.15 + warp * 4.4 + uv.x * 1.55);
    return (n1 - 0.5) * 0.56 + (n2 - 0.5) * 0.27 + n3 * 0.17;
}

fn valley_water_bend_stone(prev: vec2<f32>, bend: vec2<f32>, next: vec2<f32>) -> vec3<f32> {
    let inn = bend - prev;
    let outv = next - bend;
    let il = max(length(inn), 1e-5);
    let ol = max(length(outv), 1e-5);
    let ix = inn.x / il;
    let iz = inn.y / il;
    let ox = outv.x / ol;
    let oz = outv.y / ol;
    let cross = ix * oz - iz * ox;
    let tx = ix + ox;
    let tz = iz + oz;
    let tangent = max(length(vec2<f32>(tx, tz)), 1e-5);
    let outside = select(vec2<f32>(tz, -tx), vec2<f32>(-tz, tx), cross < 0.0) / tangent;
    let p = bend + outside * 2.35;
    let height = 0.56 + valley_water_hash(bend + vec2<f32>(1.7, -0.8)) * 0.4;
    return vec3<f32>(p.x, p.y, height);
}

fn valley_water_stone_ring(world: vec2<f32>, stone: vec3<f32>, time: f32) -> f32 {
    let dist = length(world - stone.xy);
    let radius = 0.38 + stone.z * 1.05;
    let ring = 1.0 - valley_water_smoothstep(radius * 0.48, radius, dist);
    let n = valley_water_noise(vec2<f32>(world.x * 3.4 + time * 0.2, world.y * 3.4 - time * 0.55));
    return ring * (0.62 + 0.38 * n);
}

fn valley_water_foam(uv: vec2<f32>, time: f32, world_pos: vec3<f32>) -> f32 {
    let shore = min(uv.x, 1.0 - uv.x);
    let contact = 1.0 - valley_water_smoothstep(-0.005, 0.055, shore);
    let drift = uv.y * 1.15 - time * 0.85;
    let n = valley_water_noise(vec2<f32>(uv.x * 7.4, drift));
    let n2 = valley_water_noise(vec2<f32>(uv.x * 16.0 + 1.4, drift * 1.7));
    let broken = valley_water_smoothstep(0.18, 0.7, n * 0.58 + n2 * 0.42);
    let bank = clamp(contact * (0.78 + 0.22 * broken), 0.0, 1.0);
    let world = world_pos.xz;
    var stone = valley_water_stone_ring(world, valley_water_bend_stone(vec2<f32>(-10.0, -36.0), vec2<f32>(-13.0, -22.0), vec2<f32>(-11.0, -10.0)), time);
    stone = max(stone, valley_water_stone_ring(world, valley_water_bend_stone(vec2<f32>(-11.0, -10.0), vec2<f32>(-9.0, 0.0), vec2<f32>(-11.0, 12.0)), time));
    stone = max(stone, valley_water_stone_ring(world, valley_water_bend_stone(vec2<f32>(-9.0, 0.0), vec2<f32>(-11.0, 12.0), vec2<f32>(-7.0, 24.0)), time));
    let face = cross(dpdx(world_pos), dpdy(world_pos));
    let face_len = length(face);
    let steepness = select(0.0, 1.0 - abs(face.y) / max(face_len, 1e-12), face_len > 1e-12);
    return max(max(bank, stone), valley_water_fall_foam(uv, time, steepness));
}

// x: distance to the nearest plate edge, y: plate id.
fn valley_water_plates(p: vec2<f32>) -> vec2<f32> {
    let cell = floor(p);
    let f = fract(p);
    var nearest = 8.0;
    var second = 8.0;
    var id = 0.0;
    for (var j = -1; j <= 1; j = j + 1) {
        for (var i = -1; i <= 1; i = i + 1) {
            let o = vec2<f32>(f32(i), f32(j));
            let r = valley_water_hash(cell + o);
            let q = o + vec2<f32>(r, valley_water_hash(cell + o + vec2<f32>(19.7, 7.3))) - f;
            let d = length(q);
            if (d < nearest) {
                second = nearest;
                nearest = d;
                id = r;
            } else if (d < second) {
                second = d;
            }
        }
    }
    return vec2<f32>(second - nearest, id);
}

// Snow blown on the ice: thick along the banks, in soft patches in the middle.
fn valley_water_ice_snow(uv: vec2<f32>, world: vec2<f32>) -> f32 {
    let shore = min(uv.x, 1.0 - uv.x);
    let drift = valley_water_noise(world * 0.55) * 0.6 + valley_water_noise(world * 1.7 + vec2<f32>(4.1, 9.2)) * 0.4;
    let bank = 1.0 - valley_water_smoothstep(0.02, 0.2 + drift * 0.16, shore);
    let patches = valley_water_smoothstep(0.52, 0.72, drift);
    return clamp(max(bank, patches * 0.9), 0.0, 1.0);
}

fn valley_water_ice_crack(world: vec2<f32>) -> f32 {
    let bend = vec2<f32>(valley_water_noise(world * 1.9), valley_water_noise(world * 1.9 + vec2<f32>(8.3, 2.1))) * 0.55;
    let wide = 1.0 - valley_water_smoothstep(0.0, 0.035, valley_water_plates(world * 0.62 + bend).x);
    let fine = 1.0 - valley_water_smoothstep(0.0, 0.05, valley_water_plates(world * 1.75 + bend).x);
    return clamp(max(wide * 0.85, fine * 0.3), 0.0, 1.0);
}

fn valley_water_ice_color(uv: vec2<f32>, world_pos: vec3<f32>) -> vec3<f32> {
    let world = world_pos.xz;
    let deep = valley_water_deep(uv, world_pos);
    let cloud = valley_water_noise(world * 0.9) * 0.6 + valley_water_noise(world * 3.1) * 0.4;
    let plate = valley_water_plates(world * 0.62).y;
    var color = mix(vec3<f32>(0.60, 0.76, 0.85), vec3<f32>(0.30, 0.50, 0.60), deep * (0.55 + 0.45 * cloud));
    color = color * (0.94 + 0.1 * plate);
    color = mix(color, vec3<f32>(0.86, 0.94, 0.98), valley_water_ice_crack(world));
    return mix(color, vec3<f32>(0.90, 0.94, 0.98), valley_water_ice_snow(uv, world));
}

fn valley_water_fall_foam(uv: vec2<f32>, time: f32, steepness: f32) -> f32 {
    let streak = valley_water_noise(vec2<f32>(uv.x * 9.0, uv.y * 4.0 - time * 3.2));
    return valley_water_smoothstep(0.3, 0.7, steepness) * (0.75 + 0.25 * streak);
}

fn valley_water_deep(uv: vec2<f32>, world_pos: vec3<f32>) -> f32 {
    let across = min(uv.x, 1.0 - uv.x);
    let from_uv = valley_water_smoothstep(0.16, 0.46, across);
    let dist = valley_water_river_dist(world_pos.xz);
    let from_dist = 1.0 - valley_water_smoothstep(0.35, 2.25, dist);
    let near_river = 1.0 - valley_water_smoothstep(2.6, 3.4, dist);
    return clamp(from_uv * 0.45 + from_dist * 0.55 * near_river, 0.0, 1.0);
}

fn valley_water_caustic(uv: vec2<f32>, time: f32) -> f32 {
    let flow = uv.y * 0.68 - time * 0.52;
    let p = vec2<f32>(uv.x * 8.6, flow);
    let a = valley_water_noise(p);
    let b = valley_water_noise(p * 1.62 + vec2<f32>(1.7, time * 0.21));
    let ridge = 1.0 - valley_water_smoothstep(0.018, 0.155, abs(a - b));
    return ridge * ridge;
}

fn valley_water_look(uv: vec2<f32>, time: f32, weather_clear: f32, world_pos: vec3<f32>, ice: f32) -> vec4<f32> {
    let deep = valley_water_deep(uv, world_pos);
    let shallow = vec3<f32>(0.42, 0.72, 0.92);
    let deep_color = vec3<f32>(0.18, 0.40, 0.30);
    var color = mix(shallow, deep_color, deep);
    let foam = valley_water_foam(uv, time, world_pos);
    let caustic = valley_water_caustic(uv, time) * clamp(weather_clear, 0.0, 1.0) * (1.0 - foam) * (0.35 + 0.65 * (1.0 - deep));
    color += vec3<f32>(0.55, 0.72, 0.58) * caustic * 0.2;
    color = mix(color, vec3<f32>(0.97, 0.99, 1.0), foam);
    color = mix(color, valley_water_ice_color(uv, world_pos), ice);
    return vec4<f32>(color, 1.0);
}

fn valley_water_opacity(uv: vec2<f32>, time: f32, world_pos: vec3<f32>, ice: f32) -> f32 {
    let deep = valley_water_deep(uv, world_pos);
    let foam = valley_water_foam(uv, time, world_pos);
    return mix(mix(mix(0.10, 0.52, deep), 0.94, foam), 0.97, ice);
}

fn valley_water_transmission(uv: vec2<f32>, time: f32, world_pos: vec3<f32>, ice: f32) -> f32 {
    let deep = valley_water_deep(uv, world_pos);
    let foam = valley_water_foam(uv, time, world_pos);
    return mix(mix(mix(0.96, 0.55, deep), 0.06, foam), 0.0, ice);
}

fn valley_water_roughness(roughness: f32, uv: vec2<f32>, world_pos: vec3<f32>, ice: f32) -> f32 {
    let frozen = mix(0.2, 0.85, max(valley_water_ice_snow(uv, world_pos.xz), valley_water_ice_crack(world_pos.xz) * 0.7));
    return mix(roughness, frozen, ice);
}

fn valley_water_normal(uv: vec2<f32>, time: f32, ice: f32) -> vec3<f32> {
    let e = 0.034;
    let h = valley_water_wave_field(uv, time);
    let hx = valley_water_wave_field(uv + vec2<f32>(e, 0.0), time);
    let hy = valley_water_wave_field(uv + vec2<f32>(0.0, e), time);
    let dx = (hx - h) / e;
    let dz = (hy - h) / e;
    return normalize(vec3<f32>(-dx * 0.42 * (1.0 - ice), 1.0, -dz * 0.42 * (1.0 - ice)));
}
