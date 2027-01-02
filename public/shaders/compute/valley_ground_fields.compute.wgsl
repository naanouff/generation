// Bakes the noise of the valley ground once, so ground and grass read it instead of computing it per pixel.
// Channels are described in shared/valley_ground_functions.wgsl.

#include "../shared/valley_river.wgsl"
#include "../shared/valley_ground_noise.wgsl"
#include "../shared/valley_ground_fields.wgsl"

@group(0) @binding(0) var patch_fields: texture_storage_2d<rgba16float, write>;
@group(0) @binding(1) var place_fields: texture_storage_2d<rgba16float, write>;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
    let size = textureDimensions(patch_fields);
    let p = valley_field_point((vec2<f32>(id.xy) + vec2<f32>(0.5)) / vec2<f32>(size));

    textureStore(patch_fields, id.xy, vec4<f32>(
        valley_fbm(p * 0.82),
        valley_fbm((p + vec2<f32>(4.0, -2.0)) * 0.27),
        valley_fbm(p * 0.11),
        valley_fbm(p * 0.27)
    ));
    textureStore(place_fields, id.xy, vec4<f32>(
        valley_fbm(p * 0.53),
        valley_fbm(p * 0.055),
        valley_river_dist(p),
        0.5 + 0.35 * valley_fbm(p * 0.45) + 0.25 * valley_fbm(p * 1.7)
    ));
}
