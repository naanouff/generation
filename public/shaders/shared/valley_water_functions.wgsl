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

// The river bed as a smooth curve: x of its centre at a given z, and its slope there.
// Same curve as RIVER_COURSE in riverCourse.ts.
fn valley_water_river_center(z: f32) -> vec2<f32> {
    var za = array<f32, 7>(-36.0, -22.0, -10.0, 0.0, 12.0, 24.0, 36.0);
    var xa = array<f32, 7>(-10.0, -13.0, -11.0, -9.0, -11.0, -7.0, -3.0);
    var sa = array<f32, 7>(-0.214286, -0.038462, 0.181818, 0.0, 0.083333, 0.333333, 0.333333);
    var i = 0;
    for (var k = 1; k < 6; k = k + 1) {
        if (z >= za[k]) { i = k; }
    }
    let h = za[i + 1] - za[i];
    let t = clamp((z - za[i]) / h, 0.0, 1.0);
    let t2 = t * t;
    let t3 = t2 * t;
    let x = (2.0 * t3 - 3.0 * t2 + 1.0) * xa[i] + (t3 - 2.0 * t2 + t) * h * sa[i]
        + (3.0 * t2 - 2.0 * t3) * xa[i + 1] + (t3 - t2) * h * sa[i + 1];
    let slope = (6.0 * t2 - 6.0 * t) / h * (xa[i] - xa[i + 1])
        + (3.0 * t2 - 4.0 * t + 1.0) * sa[i] + (3.0 * t2 - 2.0 * t) * sa[i + 1];
    return vec2<f32>(x, slope);
}

fn valley_water_river_dist(p: vec2<f32>) -> f32 {
    let z = clamp(p.y, -36.0, 36.0);
    let center = valley_water_river_center(z);
    let across = (p.x - center.x) / sqrt(1.0 + center.y * center.y);
    return length(vec2<f32>(across, p.y - z));
}

// Where the current goes, in world x and z.
fn valley_water_flow(world: vec2<f32>) -> vec2<f32> {
    return normalize(vec2<f32>(valley_water_river_center(world.y).y, 1.0));
}

// Fast in the middle, slow along the banks, in metres per second.
fn valley_water_speed(uv: vec2<f32>) -> f32 {
    let side = clamp(uv.x * 2.0 - 1.0, -1.0, 1.0);
    return 0.3 + 0.95 * (1.0 - side * side);
}

fn valley_water_gradient(cell: vec2<f32>, d: vec2<f32>) -> f32 {
    let angle = valley_water_hash(cell) * 6.2831853;
    return dot(vec2<f32>(cos(angle), sin(angle)), d);
}

// Rolling noise from -1 to 1. Unlike valley_water_noise it draws no squares, even once turned into slopes.
fn valley_water_roll(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    let low = mix(valley_water_gradient(i, f), valley_water_gradient(i + vec2<f32>(1.0, 0.0), f - vec2<f32>(1.0, 0.0)), u.x);
    let high = mix(valley_water_gradient(i + vec2<f32>(0.0, 1.0), f - vec2<f32>(0.0, 1.0)), valley_water_gradient(i + vec2<f32>(1.0, 1.0), f - vec2<f32>(1.0, 1.0)), u.x);
    return mix(low, high, u.y) * 1.4;
}

// Ripples combed downstream by the current. `at` is in metres: across the bed, then along it.
// `detail` drops the small ones where a pixel can no longer hold them.
fn valley_water_ripples(at: vec2<f32>, detail: vec2<f32>) -> f32 {
    let bend = valley_water_roll(at * vec2<f32>(0.7, 0.35)) * 0.7;
    let swell = valley_water_roll(vec2<f32>(at.x * 1.1 + bend, at.y * 0.55 + at.x * 0.18));
    let chop = valley_water_roll(vec2<f32>(at.x * 2.7 - at.y * 0.35 + bend, at.y * 1.25 + 5.3));
    let fine = valley_water_roll(vec2<f32>(at.x * 5.9 + at.y * 0.8 - bend, at.y * 2.7 + 1.9));
    return swell * 0.42 + chop * 0.2 * detail.x + fine * 0.07 * detail.y;
}

// The middle runs faster than the banks: scrolled forever, the pattern would shear into threads.
// Two copies take turns, each restarting while the other shows.
fn valley_water_wave_field(uv: vec2<f32>, time: f32, detail: vec2<f32>) -> f32 {
    let at = vec2<f32>(uv.x * 5.6, uv.y);
    let run = valley_water_speed(uv) * 3.2;
    let turn = fract(time / 3.2);
    let other = fract(turn + 0.5);
    let first = valley_water_ripples(at - vec2<f32>(0.0, run * (turn - 0.5)), detail);
    let second = valley_water_ripples(at + vec2<f32>(3.7, 11.3 - run * (other - 0.5)), detail);
    return mix(second, first, 1.0 - abs(turn * 2.0 - 1.0));
}

// Shallow stones across the ford break the current.
fn valley_water_ford(world: vec2<f32>) -> f32 {
    let d = (world - vec2<f32>(-9.8, -3.6)) / vec2<f32>(3.2, 1.7);
    return 1.0 - valley_water_smoothstep(0.35, 1.0, length(d));
}

fn valley_water_riffle(uv: vec2<f32>, time: f32, world: vec2<f32>) -> f32 {
    let n = valley_water_noise(vec2<f32>(uv.x * 13.0, uv.y * 2.6 - time * 1.9));
    let n2 = valley_water_noise(vec2<f32>(uv.x * 29.0 + 2.7, uv.y * 5.5 - time * 2.6));
    return valley_water_ford(world) * valley_water_smoothstep(0.55, 0.8, n * 0.62 + n2 * 0.38) * 0.8;
}

// The two arms of foam a stone leaves behind it, opening downstream.
fn valley_water_wake(world: vec2<f32>, stone: vec3<f32>, flow: vec2<f32>, time: f32) -> f32 {
    let dir = normalize(flow);
    let d = world - stone.xy;
    let along = dot(d, dir);
    let across = abs(dot(d, vec2<f32>(-dir.y, dir.x)));
    let arm = abs(across - 0.3 - stone.z * 0.4 - along * 0.24);
    let line = 1.0 - valley_water_smoothstep(0.03, 0.16, arm);
    let fade = valley_water_smoothstep(-0.1, 0.3, along) * (1.0 - valley_water_smoothstep(0.8, 3.6, along));
    let n = valley_water_noise(vec2<f32>(across * 6.0, along * 3.4 - time * 2.4));
    return line * fade * valley_water_smoothstep(0.3, 0.65, n) * 0.8;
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
    let drift = uv.y * 1.15 - time * 0.85;
    // The foam laps: wide here, almost gone a step further.
    let lap = valley_water_noise(vec2<f32>(uv.y * 1.7 - time * 0.45, floor(uv.x + 0.5) * 7.0)) * 0.7 + valley_water_noise(vec2<f32>(uv.y * 5.1 - time * 0.7, 2.6)) * 0.3;
    let contact = 1.0 - valley_water_smoothstep(-0.005, 0.018 + 0.05 * lap, shore);
    let n = valley_water_noise(vec2<f32>(uv.x * 7.4, drift));
    let n2 = valley_water_noise(vec2<f32>(uv.x * 16.0 + 1.4, drift * 1.7));
    let broken = valley_water_smoothstep(0.18, 0.7, n * 0.58 + n2 * 0.42);
    let bank = clamp(contact * (0.5 + 0.5 * broken), 0.0, 1.0);
    let world = world_pos.xz;
    var stone = 0.0;
    let stone0 = valley_water_bend_stone(vec2<f32>(-10.0, -36.0), vec2<f32>(-13.0, -22.0), vec2<f32>(-11.0, -10.0));
    stone = max(stone, valley_water_stone_ring(world, stone0, time));
    stone = max(stone, valley_water_wake(world, stone0, vec2<f32>(-11.0, -10.0) - vec2<f32>(-10.0, -36.0), time));
    let stone1 = valley_water_bend_stone(vec2<f32>(-11.0, -10.0), vec2<f32>(-9.0, 0.0), vec2<f32>(-11.0, 12.0));
    stone = max(stone, valley_water_stone_ring(world, stone1, time));
    stone = max(stone, valley_water_wake(world, stone1, vec2<f32>(-11.0, 12.0) - vec2<f32>(-11.0, -10.0), time));
    let stone2 = valley_water_bend_stone(vec2<f32>(-9.0, 0.0), vec2<f32>(-11.0, 12.0), vec2<f32>(-7.0, 24.0));
    stone = max(stone, valley_water_stone_ring(world, stone2, time));
    stone = max(stone, valley_water_wake(world, stone2, vec2<f32>(-7.0, 24.0) - vec2<f32>(-9.0, 0.0), time));
    stone = max(stone, valley_water_riffle(uv, time, world));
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

// What one lily or duck does to the water. x: foam, yz: slope.
// `float`: x and z in the valley, radius, then 0 for a lily held against the current, -1 for a resting duck,
// or 10 + its heading for a swimming one.
fn valley_water_floater(world: vec2<f32>, float: vec4<f32>, time: f32) -> vec3<f32> {
    let d = world - float.xy;
    let dist = max(length(d), 1e-4);
    if (float.z <= 0.0 || dist > 2.6) { return vec3<f32>(0.0); }
    let out = dist - float.z;
    let swims = float.w > 1.0;

    // Rings leave the body and die within a metre.
    let ring = sin(out * 26.0 - time * 5.0) * exp(-max(out, 0.0) * 2.6) * valley_water_smoothstep(-0.05, 0.05, out);
    var slope = d / dist * ring * select(0.14, 0.32, float.w != 0.0);

    // A thin broken collar where the water touches.
    let n = valley_water_noise(d * 9.0 + vec2<f32>(time * 0.7, -time * 0.9));
    var foam = (1.0 - valley_water_smoothstep(0.0, 0.07, abs(out - 0.01))) * valley_water_smoothstep(0.35, 0.7, n) * 0.6;
    // The crests catch the light.
    foam = max(foam, valley_water_smoothstep(0.1, 0.7, ring) * select(0.14, 0.3, float.w != 0.0));

    // Two arms open behind: downstream of a lily, in the track of a duck.
    if (float.w >= 0.0) {
        let back = select(valley_water_flow(float.xy), -vec2<f32>(sin(float.w - 10.0), cos(float.w - 10.0)), swims);
        let along = dot(d, back);
        let across = abs(dot(d, vec2<f32>(-back.y, back.x)));
        let arm = across - float.z * 0.8 - max(along, 0.0) * 0.32;
        let fade = valley_water_smoothstep(-0.05, 0.15, along) * (1.0 - valley_water_smoothstep(0.4, 1.8, along));
        let line = 1.0 - valley_water_smoothstep(0.01, 0.075, abs(arm));
        let broken = valley_water_smoothstep(0.25, 0.65, valley_water_noise(vec2<f32>(across * 9.0, along * 6.0 - time * 2.2)));
        foam = max(foam, line * fade * broken * select(0.5, 0.7, swims));
        slope += back * sin(along * 24.0 - time * 6.0) * fade * (1.0 - valley_water_smoothstep(-0.1, 0.05, arm)) * 0.09;
    }
    return vec3<f32>(foam, slope);
}

// x: all the foam, yz: slope of the rings around what floats.
fn valley_water_life(uv: vec2<f32>, world_pos: vec3<f32>, time: f32, f0: vec4<f32>, f1: vec4<f32>, f2: vec4<f32>, f3: vec4<f32>, f4: vec4<f32>, f5: vec4<f32>, f6: vec4<f32>, f7: vec4<f32>, f8: vec4<f32>, f9: vec4<f32>, f10: vec4<f32>) -> vec4<f32> {
    var floaters = array<vec4<f32>, 11>(f0, f1, f2, f3, f4, f5, f6, f7, f8, f9, f10);
    var life = vec4<f32>(valley_water_foam(uv, time, world_pos), 0.0, 0.0, 0.0);
    for (var i = 0; i < 11; i = i + 1) {
        let one = valley_water_floater(world_pos.xz, floaters[i], time);
        life = vec4<f32>(max(life.x, one.x), life.yz + one.yz, 0.0);
    }
    return life;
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

// Long threads of light the current draws on the surface.
fn valley_water_streak(uv: vec2<f32>, time: f32) -> f32 {
    let sway = valley_water_noise(vec2<f32>(uv.y * 0.35 - time * 0.2, 3.3)) * 1.6;
    let n = valley_water_noise(vec2<f32>(uv.x * 24.0 + sway, uv.y * 0.5 - time * 0.9));
    return valley_water_smoothstep(0.66, 0.92, n);
}

fn valley_water_look(uv: vec2<f32>, time: f32, weather_clear: f32, world_pos: vec3<f32>, life: vec4<f32>, mirror: vec4<f32>, ice: f32) -> vec4<f32> {
    let deep = valley_water_deep(uv, world_pos);
    let shallow = vec3<f32>(0.36, 0.60, 0.68);
    let deep_color = vec3<f32>(0.10, 0.30, 0.27);
    var color = mix(shallow, deep_color, deep);
    let foam = life.x;
    let caustic = valley_water_caustic(uv, time) * clamp(weather_clear, 0.0, 1.0) * (1.0 - foam) * (0.35 + 0.65 * (1.0 - deep));
    color += vec3<f32>(0.55, 0.72, 0.58) * caustic * 0.2;
    color += vec3<f32>(0.62, 0.74, 0.76) * valley_water_streak(uv, time) * deep * 0.22;
    color = mix(color, vec3<f32>(0.97, 0.99, 1.0), foam);
    color = color * (1.0 - mirror.w);
    color = mix(color, valley_water_ice_color(uv, world_pos), ice);
    return vec4<f32>(color, 1.0);
}

fn valley_water_opacity(uv: vec2<f32>, time: f32, world_pos: vec3<f32>, life: vec4<f32>, mirror: vec4<f32>, ice: f32) -> f32 {
    let deep = valley_water_deep(uv, world_pos);
    let foam = life.x;
    return mix(mix(mix(mix(0.12, 0.60, deep), 0.94, foam), 1.0, mirror.w), 0.97, ice);
}

fn valley_water_transmission(uv: vec2<f32>, time: f32, world_pos: vec3<f32>, life: vec4<f32>, mirror: vec4<f32>, ice: f32) -> f32 {
    let deep = valley_water_deep(uv, world_pos);
    let foam = life.x;
    return mix(mix(mix(0.96, 0.55, deep), 0.06, foam) * (1.0 - mirror.w), 0.0, ice);
}

fn valley_water_roughness(roughness: f32, uv: vec2<f32>, world_pos: vec3<f32>, ice: f32) -> f32 {
    let frozen = mix(0.2, 0.85, max(valley_water_ice_snow(uv, world_pos.xz), valley_water_ice_crack(world_pos.xz) * 0.7));
    return mix(roughness, frozen, ice);
}

// Slope of the rings raindrops open on the river, one drop per cell and per beat.
fn valley_water_drops(p: vec2<f32>, time: f32, size: f32) -> vec2<f32> {
    let cell = floor(p / size);
    let clock = time * 1.2 + valley_water_hash(cell) * 9.0;
    let beat = floor(clock);
    let age = fract(clock);
    let drop = vec2<f32>(
        0.3 + 0.4 * valley_water_hash(cell + vec2<f32>(beat, 3.7)),
        0.3 + 0.4 * valley_water_hash(cell + vec2<f32>(5.1, beat))
    );
    let d = p / size - cell - drop;
    let dist = max(length(d), 1e-4);
    let ring = dist - age * 0.3;
    return d / dist * sin(ring * 62.0) * exp(-ring * ring * 420.0) * (1.0 - age) * (1.0 - age);
}

fn valley_water_normal(uv: vec2<f32>, time: f32, world_pos: vec3<f32>, rain: f32, life: vec4<f32>, ice: f32) -> vec3<f32> {
    let e = 0.03;
    let world = world_pos.xz;
    let pixel = max(length(dpdx(world)), length(dpdy(world)));
    let detail = vec2<f32>(1.0 - smoothstep(0.05, 0.2, pixel), 1.0 - smoothstep(0.02, 0.08, pixel));
    let h = valley_water_wave_field(uv, time, detail);
    let across = (valley_water_wave_field(uv + vec2<f32>(e / 5.6, 0.0), time, detail) - h) / e;
    let along = (valley_water_wave_field(uv + vec2<f32>(0.0, e), time, detail) - h) / e;
    let rough = 0.1 + 0.05 * valley_water_speed(uv) + 0.16 * valley_water_ford(world);
    // Downstream, and its right-hand side: the ripples turn with the bends.
    let flow = valley_water_flow(world);
    var tilt = -(flow * along + vec2<f32>(flow.y, -flow.x) * across) * rough - life.yz;
    let drops = valley_water_drops(world, time, 0.36) + valley_water_drops(world + vec2<f32>(0.17, 0.23), time * 1.3, 0.5);
    tilt = (tilt - drops * 0.45 * rain) * (1.0 - ice);
    return normalize(vec3<f32>(tilt.x, 1.0, tilt.y));
}

// --- The sky mirrored by the river. Same gradient, sun, moon and clouds as procedural_skybox_realtime.wgsl:
// change one, change the other.

fn valley_sky_hash(p: vec2<f32>) -> f32 {
    return fract(sin(dot(p, vec2<f32>(12.9898, 78.233))) * 43758.5453);
}

fn valley_sky_noise(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let low = mix(valley_sky_hash(i), valley_sky_hash(i + vec2<f32>(1.0, 0.0)), u.x);
    let high = mix(valley_sky_hash(i + vec2<f32>(0.0, 1.0)), valley_sky_hash(i + vec2<f32>(1.0, 1.0)), u.x);
    return mix(low, high, u.y);
}

fn valley_sky_clouds(p: vec2<f32>) -> f32 {
    let warp = vec2<f32>(valley_sky_noise(p * 0.7 + 4.1), valley_sky_noise(p * 0.7 + 17.3)) - 0.5;
    let q = p + warp * 0.9;
    return valley_sky_noise(q) * 0.5 + valley_sky_noise(q * 2.0) * 0.25 + valley_sky_noise(q * 4.0) * 0.125 + 0.045;
}

// horizon.w: hour of the day. clouds: density, scale, speed, brightness.
fn valley_sky_color(dir: vec3<f32>, horizon: vec4<f32>, zenith: vec4<f32>, clouds: vec4<f32>) -> vec3<f32> {
    let angle = (horizon.w - 6.0) / 24.0 * 6.283185;
    let sun = normalize(vec3<f32>(cos(angle), sin(angle), 0.2));
    let night = 1.0 - smoothstep(-0.3, 0.1, sun.y);
    let overcast = smoothstep(0.6, 0.88, clouds.x);
    let dusk = exp(-pow(sun.y * 4.0, 2.0)) * (1.0 - overcast * 0.85);
    var color = mix(horizon.rgb, zenith.rgb, clamp(dir.y, 0.0, 1.0));
    let toward = max(dot(dir, sun), 0.0);
    color += mix(vec3<f32>(1.0, 0.9, 0.8), vec3<f32>(1.0, 0.4, 0.1), dusk) * (toward * 0.8 + pow(toward, 400.0) * 6.0) * (1.0 - night);
    let moon = max(dot(dir, -sun), 0.0);
    color += (pow(moon, 900.0) * 3.0 + pow(moon, 16.0) * 0.4) * vec3<f32>(0.4, 0.5, 0.8) * night;

    let lift = dir.y + 0.42;
    let at = dir.xz / (lift + 0.22) * clouds.y + frame.totalTime * clouds.z * vec2<f32>(1.0, 0.4);
    let edge = 1.0 - clouds.x;
    let cover = smoothstep(edge, edge + 0.1, valley_sky_clouds(at)) * step(0.001, clouds.x);
    var cloud = mix(vec3<f32>(0.96, 0.98, 1.0), vec3<f32>(1.0, 0.62, 0.42), dusk * 0.8) * clouds.w * 0.95;
    cloud = mix(cloud, vec3<f32>(0.045, 0.055, 0.095), night);
    return mix(color, cloud, cover);
}

// xyz: light of the mirrored sky, w: how much of the water it hides, stronger at a low angle.
fn valley_water_reflection(world_pos: vec3<f32>, normal: vec3<f32>, foam: vec4<f32>, horizon: vec4<f32>, zenith: vec4<f32>, clouds: vec4<f32>, ice: f32) -> vec4<f32> {
    let view = normalize(frame.cameraPosition - world_pos);
    // Ripples bend the picture without breaking it.
    let calm = normalize(vec3<f32>(normal.x * 0.45, normal.y, normal.z * 0.45));
    let facing = clamp(dot(view, calm), 0.0, 1.0);
    let share = (0.13 + 0.77 * pow(1.0 - facing, 2.5)) * (1.0 - ice) * (1.0 - clamp(foam.x, 0.0, 1.0));
    var dir = reflect(-view, calm);
    dir.y = abs(dir.y);
    return vec4<f32>(valley_sky_color(normalize(dir), horizon, zenith, clouds) * share, share);
}
