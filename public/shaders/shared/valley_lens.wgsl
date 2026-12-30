// Depth of field of the close view. The including shader declares `lens`.

struct LensParams {
    // Distance along the view axis that stays sharp.
    focus: f32,
    // Share of the distance that stays sharp on both sides.
    sharp_share: f32,
    // Largest blur radius, as a share of the image height.
    radius: f32,
    unused: f32,
};

/** Blur of a point, 0 to 1, from its distance along the view axis. */
fn valley_lens_blur(distance: f32) -> f32 {
    let gap = abs(distance - lens.focus) / max(distance, 0.01);
    return clamp((gap - lens.sharp_share) / 0.55, 0.0, 1.0);
}
