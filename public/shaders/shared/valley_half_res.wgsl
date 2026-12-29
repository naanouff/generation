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

/** 1 on the same surface, near 0 across an edge. Relative to distance, so far slopes still count as one surface. */
fn valley_same_surface(here: f32, there: f32) -> f32 {
    let gap = (here - there) / (0.02 * here);
    return exp(-gap * gap) + 1e-4;
}
