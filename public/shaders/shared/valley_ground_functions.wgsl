// Valley ground look for the Tison mockup.
// Masks are evaluated per pixel from world xz so soft and frank edges stay free of mesh stairs.
// The noise under them never changes: it is read from two textures baked once at load
// (compute/valley_ground_fields.compute.wgsl). Thresholds stay here, so edges keep their sharpness.

#include "./valley_ground_fields.wgsl"

struct ValleyGroundMasks {
    dark_tache: f32,
    light_tache: f32,
    bank: f32,
    path: f32,
}

fn valley_smoothstep(edge0: f32, edge1: f32, x: f32) -> f32 {
    let t = clamp((x - edge0) / max(edge1 - edge0, 1e-5), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
}

fn valley_tache(value: f32, threshold: f32, softness: f32) -> f32 {
    return valley_smoothstep(threshold, threshold + softness, value);
}

fn valley_river_water_height(p: vec2<f32>) -> f32 {
    return mix(2.28, 1.92, (clamp(p.y, -36.0, 36.0) + 36.0) / 72.0);
}

fn valley_wear_uv(world_pos: vec3<f32>) -> vec2<f32> {
    let cell = (world_pos.xz + vec2<f32>(30.0, 30.0)) / 0.5;
    return clamp((cell + vec2<f32>(0.5, 0.5)) / 121.0, vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 1.0));
}

fn valley_field(fields: texture_2d<f32>, p: vec2<f32>) -> vec4<f32> {
    return textureSampleLevel(fields, textureSampler, valley_field_uv(p), 0.0);
}

// patches: patch, light tache, bank warp, fine. places: path stain, macro, river distance, snow drift.
fn valley_ground_masks(patches: vec4<f32>, places: vec4<f32>, wear: f32) -> ValleyGroundMasks {
    let warp = patches.z;
    let fine_n = patches.w;

    var masks: ValleyGroundMasks;
    masks.dark_tache = valley_tache(patches.x, -0.04, 0.07);
    masks.light_tache = valley_tache(patches.y, 0.08, 0.07);

    let river_dist = places.z;
    let bank_edge = 2.92 + warp * 0.62 + fine_n * 0.34;
    var bank = 1.0 - valley_smoothstep(bank_edge, bank_edge + 0.12, river_dist);
    let grass_bite = select(0.0, valley_smoothstep(0.18, 0.46, fine_n) * 0.55, river_dist > 2.35);
    masks.bank = bank * (1.0 - grass_bite);

    let ribbon = valley_smoothstep(0.16, 0.28, wear);
    let path_stain = 0.78 + 0.22 * valley_tache(places.x, -0.08, 0.15);
    masks.path = ribbon * path_stain;
    return masks;
}

fn valley_ground_height(
    patch_fields: texture_2d<f32>,
    place_fields: texture_2d<f32>,
    p: vec2<f32>,
    wear: f32
) -> f32 {
    let masks = valley_ground_masks(valley_field(patch_fields, p), valley_field(place_fields, p), wear);
    var height = 0.0;
    height = height + masks.dark_tache * 0.024;
    height = height + masks.light_tache * (1.0 - masks.dark_tache) * 0.036;
    height = height - masks.bank * 0.018;
    height = height - masks.path * 0.062;
    return height;
}

fn valley_ground_look(
    world_pos: vec3<f32>,
    weather_wet: f32,
    season: vec4<f32>,
    wear: f32,
    patch_fields: texture_2d<f32>,
    place_fields: texture_2d<f32>
) -> vec4<f32> {
    let p = world_pos.xz;
    let patches = valley_field(patch_fields, p);
    let places = valley_field(place_fields, p);
    let masks = valley_ground_masks(patches, places, wear);
    let macro_n = places.y;
    let fine_n = patches.w;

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

    // Autumn dries the meadow in patches, spring brings a tender green.
    let dry = season.x * (0.72 + 0.26 * valley_tache(fine_n, -0.12, 0.30));
    color = mix(color, vec3<f32>(0.60, 0.39, 0.11) * (0.45 + 1.45 * color.g), dry);
    color = color * mix(vec3<f32>(1.0), vec3<f32>(1.08, 1.16, 0.82), season.z);

    // Banks and paths are rare: their own stains are only read where they show.
    if (masks.bank > 0.0) {
        let bank_stain = valley_tache(valley_field(patch_fields, p + vec2<f32>(3.0, 1.0)).x, 0.04, 0.12);
        var bank_color = mix(sand, earth, 0.28 + 0.22 * valley_field(patch_fields, p + vec2<f32>(8.0, -5.0)).w);
        bank_color = mix(bank_color, earth, 0.35 * bank_stain);
        color = mix(color, bank_color, masks.bank);
    }
    if (masks.path > 0.0) {
        let path_stain = valley_tache(valley_field(patch_fields, p + vec2<f32>(1.4, -0.6)).x, -0.04, 0.14);
        let path_tone = valley_field(patch_fields, p + vec2<f32>(2.0, -1.0)).w;
        color = mix(color, mix(earth, dirt, 0.56 + 0.18 * path_stain + 0.08 * path_tone), masks.path);
    }

    let wet = clamp(weather_wet, 0.0, 1.0);
    color = mix(color, color * vec3<f32>(0.62, 0.68, 0.74), wet);
    // Snow settles and melts in patches, never as one even veil.
    let drift = 0.7 * clamp(places.w, 0.0, 1.0);
    let snow = 0.78 * valley_smoothstep(drift, drift + 0.30, season.y);
    color = mix(color, vec3<f32>(0.86, 0.89, 0.92), snow);

    let river_water = valley_river_water_height(p);
    let near_river = 1.0 - valley_smoothstep(4.85, 5.35, places.z);
    let under_water = 1.0 - valley_smoothstep(river_water - 0.015, river_water + 0.055, world_pos.y);
    let submerged = near_river * under_water;
    color = mix(color, mix(color * vec3<f32>(0.28, 0.30, 0.26), vec3<f32>(0.14, 0.11, 0.07), 0.45), submerged);

    return vec4<f32>(color, 1.0);
}

fn valley_ground_normal(
    world_pos: vec3<f32>,
    base_normal: vec3<f32>,
    wear: f32,
    wear_x: f32,
    wear_z: f32,
    patch_fields: texture_2d<f32>,
    place_fields: texture_2d<f32>
) -> vec3<f32> {
    let p = world_pos.xz;
    let eps = 0.05;
    let height = valley_ground_height(patch_fields, place_fields, p, wear);
    let height_x = valley_ground_height(patch_fields, place_fields, p + vec2<f32>(eps, 0.0), wear_x);
    let height_z = valley_ground_height(patch_fields, place_fields, p + vec2<f32>(0.0, eps), wear_z);
    let bump = normalize(vec3<f32>(-(height_x - height) / eps, 1.0, -(height_z - height) / eps));
    let geo = normalize(base_normal);
    return normalize(mix(geo, normalize(geo + bump - vec3<f32>(0.0, 1.0, 0.0)), 0.94));
}
