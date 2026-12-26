// Valley ground look for the Tison mockup.
// Masks are evaluated per pixel from world xz so soft and frank edges stay free of mesh stairs.

struct ValleyGroundMasks {
    dark_tache: f32,
    light_tache: f32,
    bank: f32,
    village: f32,
    path: f32,
    earth_stain: f32,
}

fn valley_hash(p: vec2<f32>) -> f32 {
    return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453123);
}

fn valley_noise(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let a = valley_hash(i);
    let b = valley_hash(i + vec2<f32>(1.0, 0.0));
    let c = valley_hash(i + vec2<f32>(0.0, 1.0));
    let d = valley_hash(i + vec2<f32>(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn valley_fbm(p: vec2<f32>) -> f32 {
    var value = 0.0;
    var amplitude = 0.5;
    var q = p;
    for (var i = 0; i < 3; i = i + 1) {
        value = value + amplitude * valley_noise(q);
        q = q * 2.03;
        amplitude = amplitude * 0.5;
    }
    return value * 2.0 - 1.0;
}

fn valley_smoothstep(edge0: f32, edge1: f32, x: f32) -> f32 {
    let t = clamp((x - edge0) / max(edge1 - edge0, 1e-5), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
}

fn valley_tache(value: f32, threshold: f32, softness: f32) -> f32 {
    return valley_smoothstep(threshold, threshold + softness, value);
}

fn valley_dist_seg(p: vec2<f32>, a: vec2<f32>, b: vec2<f32>) -> f32 {
    let ab = b - a;
    let denom = max(dot(ab, ab), 1e-6);
    let t = clamp(dot(p - a, ab) / denom, 0.0, 1.0);
    return length(p - (a + ab * t));
}

fn valley_river_hit(p: vec2<f32>) -> vec2<f32> {
    var best = 1e6;
    var best_t = 0.0;
    var traveled = 0.0;
    let total = 74.145;

    var ab = vec2<f32>(-3.0, 14.0);
    var u = clamp(dot(p - vec2<f32>(-10.0, -36.0), ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    var dist = length(p - (vec2<f32>(-10.0, -36.0) + ab * u));
    if (dist < best) {
        best = dist;
        best_t = (traveled + 14.318 * u) / total;
    }
    traveled = traveled + 14.318;

    ab = vec2<f32>(2.0, 12.0);
    u = clamp(dot(p - vec2<f32>(-13.0, -22.0), ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    dist = length(p - (vec2<f32>(-13.0, -22.0) + ab * u));
    if (dist < best) {
        best = dist;
        best_t = (traveled + 12.166 * u) / total;
    }
    traveled = traveled + 12.166;

    ab = vec2<f32>(2.0, 10.0);
    u = clamp(dot(p - vec2<f32>(-11.0, -10.0), ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    dist = length(p - (vec2<f32>(-11.0, -10.0) + ab * u));
    if (dist < best) {
        best = dist;
        best_t = (traveled + 10.198 * u) / total;
    }
    traveled = traveled + 10.198;

    ab = vec2<f32>(-2.0, 12.0);
    u = clamp(dot(p - vec2<f32>(-9.0, 0.0), ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    dist = length(p - (vec2<f32>(-9.0, 0.0) + ab * u));
    if (dist < best) {
        best = dist;
        best_t = (traveled + 12.166 * u) / total;
    }
    traveled = traveled + 12.166;

    ab = vec2<f32>(4.0, 12.0);
    u = clamp(dot(p - vec2<f32>(-11.0, 12.0), ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    dist = length(p - (vec2<f32>(-11.0, 12.0) + ab * u));
    if (dist < best) {
        best = dist;
        best_t = (traveled + 12.649 * u) / total;
    }
    traveled = traveled + 12.649;

    ab = vec2<f32>(4.0, 12.0);
    u = clamp(dot(p - vec2<f32>(-7.0, 24.0), ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    dist = length(p - (vec2<f32>(-7.0, 24.0) + ab * u));
    if (dist < best) {
        best = dist;
        best_t = (traveled + 12.649 * u) / total;
    }

    return vec2<f32>(best, best_t);
}

fn valley_river_dist(p: vec2<f32>) -> f32 {
    return valley_river_hit(p).x;
}

fn valley_river_water_height(p: vec2<f32>) -> f32 {
    return mix(2.28, 1.92, valley_river_hit(p).y);
}

fn valley_path_dist(p: vec2<f32>) -> f32 {
    var best = 1e6;
    best = min(best, valley_dist_seg(p, vec2<f32>(-1.2, -0.6), vec2<f32>(-2.6, -1.5)));
    best = min(best, valley_dist_seg(p, vec2<f32>(-2.6, -1.5), vec2<f32>(-4.2, -2.4)));
    best = min(best, valley_dist_seg(p, vec2<f32>(1.2, -0.5), vec2<f32>(2.8, -1.2)));
    best = min(best, valley_dist_seg(p, vec2<f32>(2.8, -1.2), vec2<f32>(4.6, -1.8)));
    best = min(best, valley_dist_seg(p, vec2<f32>(0.4, 1.3), vec2<f32>(0.9, 2.8)));
    best = min(best, valley_dist_seg(p, vec2<f32>(0.9, 2.8), vec2<f32>(1.4, 4.4)));
    best = min(best, valley_dist_seg(p, vec2<f32>(-1.15, 0.95), vec2<f32>(-1.3, 1.1)));
    best = min(best, valley_dist_seg(p, vec2<f32>(-1.3, 1.1), vec2<f32>(-2.6, 2.2)));
    best = min(best, valley_dist_seg(p, vec2<f32>(1.15, 0.95), vec2<f32>(1.9, 1.6)));
    best = min(best, valley_dist_seg(p, vec2<f32>(1.9, 1.6), vec2<f32>(2.8, 2.4)));
    best = min(best, valley_dist_seg(p, vec2<f32>(-1.4, 0.15), vec2<f32>(-3.4, 0.2)));
    best = min(best, valley_dist_seg(p, vec2<f32>(-3.4, 0.2), vec2<f32>(-5.4, 0.1)));
    return best;
}

fn valley_lobe(p: vec2<f32>, center: vec2<f32>, radius: f32, bite: f32) -> f32 {
    let dist = length(p - center) + bite;
    return 1.0 - valley_smoothstep(radius, radius + 0.70, dist);
}

fn valley_fire_wear(p: vec2<f32>) -> f32 {
    return 1.0 - valley_smoothstep(0.7, 3.8, length(p));
}

fn valley_door_wear(p: vec2<f32>) -> f32 {
    var nearest = length(p - vec2<f32>(-4.2, -2.4));
    nearest = min(nearest, length(p - vec2<f32>(4.6, -1.8)));
    nearest = min(nearest, length(p - vec2<f32>(1.4, 4.4)));
    nearest = min(nearest, length(p - vec2<f32>(-2.6, 2.2)));
    nearest = min(nearest, length(p - vec2<f32>(2.8, 2.4)));
    nearest = min(nearest, length(p - vec2<f32>(-5.4, 0.1)));
    return 1.0 - valley_smoothstep(0.35, 1.50, nearest);
}

fn valley_ground_masks(p: vec2<f32>) -> ValleyGroundMasks {
    let warp = valley_fbm(p * 0.11);
    let fine_n = valley_fbm(p * 0.27);
    let patch_n = valley_fbm(p * 0.82);
    let patch_b = valley_fbm((p + vec2<f32>(6.0, -4.0)) * 0.82);

    var masks: ValleyGroundMasks;
    masks.dark_tache = valley_tache(patch_n, -0.04, 0.07);
    masks.light_tache = valley_tache(valley_fbm((p + vec2<f32>(4.0, -2.0)) * 0.27), 0.08, 0.07);

    let river_dist = valley_river_dist(p);
    let bank_edge = 2.92 + warp * 0.62 + fine_n * 0.34;
    var bank = 1.0 - valley_smoothstep(bank_edge, bank_edge + 0.12, river_dist);
    let grass_bite = select(0.0, valley_smoothstep(0.18, 0.46, fine_n) * 0.55, river_dist > 2.35);
    masks.bank = bank * (1.0 - grass_bite);

    let bite = warp * 0.62 + fine_n * 0.42;
    var worn = valley_lobe(p, vec2<f32>(0.0, 0.0), 3.35, bite);
    worn = max(worn, valley_lobe(p, vec2<f32>(-4.2, -2.4), 2.25, bite));
    worn = max(worn, valley_lobe(p, vec2<f32>(4.6, -1.8), 2.25, bite));
    worn = max(worn, valley_lobe(p, vec2<f32>(1.4, 4.4), 2.25, bite));
    worn = max(worn, valley_lobe(p, vec2<f32>(-2.6, 2.2), 1.65, bite));
    worn = max(worn, valley_lobe(p, vec2<f32>(2.8, 2.4), 1.65, bite));
    worn = max(worn, valley_lobe(p, vec2<f32>(-5.4, 0.1), 1.85, bite));
    let away_from_bank = valley_smoothstep(3.45, 4.15, river_dist);
    let grass_in_clearing = valley_tache(patch_b, -0.16, 0.11);
    let fire_core = 1.0 - valley_smoothstep(1.15, 1.70, length(p));
    masks.village = worn * away_from_bank * (1.0 - grass_in_clearing * (1.0 - fire_core) * 0.94);
    masks.earth_stain = valley_tache(valley_fbm((p + vec2<f32>(-1.0, 2.0)) * 0.82), 0.06, 0.12);

    let path_width = 0.42 + 0.30 * valley_fire_wear(p) + 0.16 * valley_door_wear(p) + warp * 0.10 + fine_n * 0.16;
    let ribbon = 1.0 - valley_smoothstep(path_width, path_width + 0.10, valley_path_dist(p));
    let path_stain = 0.78 + 0.22 * valley_tache(valley_fbm(p * 0.53), -0.08, 0.15);
    masks.path = ribbon * path_stain;
    return masks;
}

fn valley_ground_height(p: vec2<f32>) -> f32 {
    let masks = valley_ground_masks(p);
    var height = 0.0;
    height = height + masks.dark_tache * 0.024;
    height = height + masks.light_tache * (1.0 - masks.dark_tache) * 0.036;
    height = height - masks.bank * 0.018;
    height = height - masks.village * 0.078;
    height = height - masks.earth_stain * masks.village * 0.028;
    height = height - masks.path * 0.062;
    return height;
}

fn valley_ground_look(world_pos: vec3<f32>, weather_wet: f32, weather_snow: f32) -> vec4<f32> {
    let p = world_pos.xz;
    let masks = valley_ground_masks(p);
    let macro_n = valley_fbm(p * 0.055);
    let fine_n = valley_fbm(p * 0.27);

    let grass = vec3<f32>(0.28, 0.40, 0.12);
    let grass_dark = vec3<f32>(0.16, 0.26, 0.07);
    let grass_light = vec3<f32>(0.40, 0.50, 0.16);
    let earth = vec3<f32>(0.48, 0.33, 0.17);
    let dirt = vec3<f32>(0.26, 0.16, 0.08);
    let sand = vec3<f32>(0.52, 0.40, 0.22);

    var color = grass;
    color = mix(color, grass_dark, masks.dark_tache);
    color = mix(color, grass_light, masks.light_tache * (1.0 - masks.dark_tache));
    color = mix(color, mix(grass, grass_dark, 0.35), 0.22 * max(-macro_n, 0.0));

    let bank_stain = valley_tache(valley_fbm((p + vec2<f32>(3.0, 1.0)) * 0.82), 0.04, 0.12);
    var bank_color = mix(sand, earth, 0.28 + 0.22 * valley_fbm((p + vec2<f32>(8.0, -5.0)) * 0.27));
    bank_color = mix(bank_color, earth, 0.35 * bank_stain);
    color = mix(color, bank_color, masks.bank);

    let earth_fine = valley_fbm((p + vec2<f32>(-3.0, 4.0)) * 0.27);
    var earth_color = mix(earth, dirt, 0.10 + 0.16 * earth_fine);
    earth_color = mix(earth_color, sand, 0.08 * max(earth_fine, 0.0));
    earth_color = mix(earth_color, dirt, 0.28 * masks.earth_stain);
    color = mix(color, earth_color, masks.village);

    let path_color = mix(earth, dirt, 0.56 + 0.18 * valley_tache(valley_fbm((p + vec2<f32>(1.4, -0.6)) * 0.82), -0.04, 0.14) + 0.08 * valley_fbm((p + vec2<f32>(2.0, -1.0)) * 0.27));
    color = mix(color, path_color, masks.path);

    let wet = clamp(weather_wet, 0.0, 1.0);
    color = mix(color, color * vec3<f32>(0.62, 0.68, 0.74), wet);
    let snow = clamp(weather_snow, 0.0, 1.0) * (0.55 + 0.45 * (1.0 - masks.village));
    color = mix(color, vec3<f32>(0.86, 0.89, 0.92), snow);

    let river_water = valley_river_water_height(p);
    let near_river = 1.0 - valley_smoothstep(4.85, 5.35, valley_river_dist(p));
    let under_water = 1.0 - valley_smoothstep(river_water - 0.015, river_water + 0.055, world_pos.y);
    let submerged = near_river * under_water;
    color = mix(color, mix(color * vec3<f32>(0.28, 0.30, 0.26), vec3<f32>(0.14, 0.11, 0.07), 0.45), submerged);

    return vec4<f32>(color, 1.0);
}

fn valley_ground_normal(world_pos: vec3<f32>, base_normal: vec3<f32>) -> vec3<f32> {
    let p = world_pos.xz;
    let eps = 0.05;
    let height = valley_ground_height(p);
    let height_x = valley_ground_height(p + vec2<f32>(eps, 0.0));
    let height_z = valley_ground_height(p + vec2<f32>(0.0, eps));
    let bump = normalize(vec3<f32>(-(height_x - height) / eps, 1.0, -(height_z - height) / eps));
    let geo = normalize(base_normal);
    return normalize(mix(geo, normalize(geo + bump - vec3<f32>(0.0, 1.0, 0.0)), 0.94));
}
