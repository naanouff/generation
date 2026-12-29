// Reading back effects computed at half resolution without spilling over object edges.
// The including shader declares `frame` and `depthTex`.

/** Distance along the view axis, from the depth buffer. */
fn valley_view_distance(pixel: vec2<i32>) -> f32 {
    let depth = textureLoad(depthTex, pixel, 0);
    return frame.projectionMatrix[3][2] / (depth + frame.projectionMatrix[2][2]);
}

/** Full resolution pixel whose depth a half resolution texel was computed from. */
fn valley_source_pixel(texel: vec2<i32>, half_dim: vec2<f32>, full_dim: vec2<f32>) -> vec2<i32> {
    return vec2<i32>(floor((vec2<f32>(texel) + 0.5) / half_dim * full_dim));
}
