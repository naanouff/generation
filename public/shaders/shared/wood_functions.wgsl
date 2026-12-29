/**
 * @file wood_functions.wgsl
 * @project w3dts
 * @author Cyril TARRIET
 * @date 2026-08-20
 * @description Procedural sawn lumber & twisted hemp bridge cordage (Nyquist-bandlimited).
 */

fn wood_hash21(p: vec2<f32>) -> vec2<f32> {
    var p3 = fract(vec3<f32>(p.x, p.y, p.x) * vec3<f32>(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

fn wood_value_noise(uv: vec2<f32>) -> f32 {
    let i = floor(uv);
    let f = fract(uv);
    let a = wood_hash21(i).x;
    let b = wood_hash21(i + vec2<f32>(1.0, 0.0)).x;
    let c = wood_hash21(i + vec2<f32>(0.0, 1.0)).x;
    let d = wood_hash21(i + vec2<f32>(1.0, 1.0)).x;
    let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn wood_fbm(p: vec2<f32>) -> f32 {
    var total = 0.0;
    var frequency = 1.0;
    var amplitude = 0.5;
    for (var o: u32 = 0u; o < 4u; o = o + 1u) {
        total += wood_value_noise(p * frequency) * amplitude;
        frequency *= 2.03;
        amplitude *= 0.5;
    }
    return total;
}

fn wood_plane_eval(
    across: f32,
    along: f32,
    seed2: vec2<f32>,
    seed: f32,
    s: f32,
    ka: f32,
    mid_fade: f32,
    fine_fade: f32
) -> vec4<f32> {
    // Stretch `along` so rings read as long sawn-board fibres; `across` is growth-ring axis.
    let p = vec2<f32>(across, along) * s * vec2<f32>(2.35, 0.32) + seed2;
    let warp = vec2<f32>(wood_fbm(p * 0.42), wood_fbm(p * 0.42 + vec2<f32>(19.0, 7.0)));
    let gp = p + (warp - 0.5) * 1.15;

    let ringCoord = gp.x + (wood_fbm(gp * 0.32) - 0.5) * 1.7;
    let raw_rings = 0.5 + 0.5 * sin(ringCoord * 12.5);
    // Crisp latewood strips on rough outdoor timber (bandlimited via mid_fade, no hard zebra).
    let rings = mix(0.5, smoothstep(0.32, 0.68, raw_rings), mid_fade);
    let pores = mix(0.5, wood_fbm(gp * vec2<f32>(16.0, 1.4)), fine_fade);
    var grain = clamp(mix(0.12, 0.94, rings) + (pores - 0.5) * 0.22 * fine_fade, 0.0, 1.0);

    // Circular / bandsaw chatter ridges across the board face (planche brute).
    let saw_fine = 0.5 + 0.5 * sin(gp.y * 42.0 + wood_fbm(gp * 5.2) * 1.8);
    let saw_coarse = 0.5 + 0.5 * sin(gp.y * 13.0 + wood_fbm(gp * 1.6) * 2.4);
    let sawMix = ((saw_fine - 0.5) * 0.28 + (saw_coarse - 0.5) * 0.22) * fine_fade
        + (saw_coarse - 0.5) * 0.14 * mid_fade;

    // Sparse, realistic knots (~0% at ka=0, ~14% of cells at ka=0.85).
    let knotUv = vec2<f32>(across, along) * s * 0.72 + seed2 * 0.6;
    let cell = floor(knotUv);
    var knot = 0.0;
    var knotRings = 0.5;
    for (var j: i32 = -1; j <= 1; j = j + 1) {
        for (var i: i32 = -1; i <= 1; i = i + 1) {
            let c = cell + vec2<f32>(f32(i), f32(j));
            let h = wood_hash21(c + vec2<f32>(seed, 3.1));
            if (h.x < mix(0.996, 0.85, ka)) {
                continue;
            }
            let center = c + 0.24 + 0.52 * wood_hash21(c + vec2<f32>(8.2, seed));
            let d = (knotUv - center) * vec2<f32>(1.45, 0.62);
            let ed = length(d);
            let radius = 0.12 + 0.16 * h.y;
            let k = (1.0 - smoothstep(radius * 0.22, radius, ed)) * mid_fade;
            if (k > knot) {
                knot = k;
                knotRings = mix(0.5, 0.5 + 0.5 * sin(ed * 30.0), fine_fade);
            }
        }
    }
    knot *= ka * 0.72;
    grain = clamp(mix(grain + sawMix * 0.75, mix(knotRings * 0.55, 0.38, knot * 0.6), knot), 0.0, 1.0);

    // Height from raw rings + saw (before soft albedo shaping) so normals keep real micro-relief.
    let bump = clamp(
        0.5 + (raw_rings - 0.5) * 0.9 * mid_fade + sawMix * 2.4 - knot * 0.25,
        0.0,
        1.0
    );
    let extraRough = 0.06 + grain * 0.14 + abs(sawMix) * 0.45 + knot * 0.18;
    return vec4<f32>(grain, knot, bump, extraRough);
}

fn rope_hemp_eval(
    pos: vec3<f32>,
    n: vec3<f32>,
    uv: vec2<f32>,
    seed: f32,
    s: f32,
    px_world: f32
) -> vec4<f32> {
    // `uv.y` runs monotonically [0..1] along the ~16.5 m catenary rope; De Moivre 3-angle polynomial
    // around radial normal avoids any atan2 branch-cut seam or derivative spike.
    let rad_len = max(length(vec2<f32>(n.y, n.z)), 1e-4);
    let c = n.y / rad_len;
    let sn = n.z / rad_len;
    let cos3 = c * c * c - 3.0 * c * sn * sn;
    let sin3 = 3.0 * c * c * sn - sn * sn * sn;

    // Physical 3-ply rope lay ~6 cm -> readable hemp twist close-up, soft sisal beyond mid range.
    let strand_fade = 1.0 - smoothstep(0.010, 0.032, px_world);
    let fiber_fade = 1.0 - smoothstep(0.004, 0.014, px_world);

    let lay_phase = uv.y * 1650.0 + seed * 1.7;
    let cp = cos(lay_phase);
    let sp = sin(lay_phase);
    let helix = 0.5 + 0.5 * (cos3 * cp - sin3 * sp);
    let ply = mix(0.58, pow(clamp(helix, 0.0, 1.0), 0.58), strand_fade);

    let fine_fibers = mix(0.5, wood_fbm(vec2<f32>(uv.y * 320.0, (c + sn) * 4.5) + vec2<f32>(seed, 2.3)), fiber_fade);
    let macro_var = wood_fbm(vec2<f32>(uv.y * 6.0, pos.z * 1.5) + vec2<f32>(seed * 0.7, 5.1));

    let valley = (1.0 - ply) * 0.42;
    let grain = clamp(0.14 + valley + (fine_fibers - 0.5) * 0.14 + (macro_var - 0.5) * 0.08, 0.0, 0.58);
    let bump = clamp(0.5 + (ply - 0.58) * 0.45 + (fine_fibers - 0.5) * 0.12, 0.0, 1.0);
    let extraRough = 0.18 + valley * 0.14;
    return vec4<f32>(grain, 0.0, bump, extraRough);
}

/**
 * Triplanar sawn-board & twisted-hemp bridge rope look (Nyquist-bandlimited):
 * - Standard wood (`uv.x < 5.0`): smooth vertex-normal triplanar sawn timber along board axis.
 * - Bridge ropes (`uv.x >= 5.0`, tagged via TransformUV in GProc): 3-strand helical hemp cordage.
 * Returns x = grain mix, y = knot mask, z = bump, w = extra roughness.
 */
fn wood_look(
    pos: vec3<f32>,
    world_normal: vec3<f32>,
    uv: vec2<f32>,
    seed: f32,
    scale: f32,
    knotAmount: f32
) -> vec4<f32> {
    let s = max(scale, 0.08);
    let ka = clamp(knotAmount, 0.0, 1.0);

    let n_len = length(world_normal);
    let n = select(vec3<f32>(0.0, 1.0, 0.0), world_normal / max(n_len, 1e-6), n_len > 1e-6);

    let dPdx = dpdx(pos);
    let dPdy = dpdy(pos);
    let px_world = max(length(dPdx), length(dPdy));
    let px = px_world * s;
    // Keep growth rings readable from bridge overview; fine saw marks fade sooner.
    let fine_fade = 1.0 - smoothstep(0.010, 0.040, px);
    let mid_fade = 1.0 - smoothstep(0.035, 0.120, px);
    return wood_look_eval(pos, n, uv, seed, s, ka, mid_fade, fine_fade, px_world);
}

/** Convert wood_look bump channel to meters of micro-relief (rough-sawn ~±7 mm peak). */
fn wood_bump_to_meters(bump: f32) -> f32 {
    return (bump - 0.5) * 0.014;
}

/** Bandlimited wood/rope evaluation without screen derivatives (safe inside tetrahedral taps). */
fn wood_look_eval(
    pos: vec3<f32>,
    n: vec3<f32>,
    uv: vec2<f32>,
    seed: f32,
    s: f32,
    ka: f32,
    mid_fade: f32,
    fine_fade: f32,
    px_world: f32
) -> vec4<f32> {
    let seed2 = vec2<f32>(seed * 1.73, seed * 0.41);
    var w = pow(abs(n), vec3<f32>(4.0));
    w = w / max(w.x + w.y + w.z, 1e-5);

    let look_y = wood_plane_eval(pos.x, pos.z, seed2, seed, s, ka, mid_fade, fine_fade);
    let look_x = wood_plane_eval(pos.y, pos.z, seed2 + vec2<f32>(3.7, 1.9), seed, s, ka, mid_fade, fine_fade);
    let look_z = wood_plane_eval(pos.x, pos.y, seed2 + vec2<f32>(7.3, 5.1), seed, s * 0.9, ka * 0.5, mid_fade, fine_fade);
    let timber = look_x * w.x + look_y * w.y + look_z * w.z;

    let rope = rope_hemp_eval(pos, n, uv, seed, s, px_world);
    let is_rope = smoothstep(4.5, 5.5, uv.x);
    return mix(timber, rope, is_rope);
}

/**
 * Tetrahedral world-space normal for planche brute / hemp cordage.
 * Avoids screen-derivative BlendNormalDetail (which vanishes when grain is high-frequency).
 * All dpdx/dpdy stay in uniform control flow (no early returns before them).
 */
fn wood_micro_normal(
    pos: vec3<f32>,
    world_pos: vec3<f32>,
    world_normal: vec3<f32>,
    uv: vec2<f32>,
    seed: f32,
    scale: f32,
    knotAmount: f32,
    strength: f32
) -> vec3<f32> {
    let n = normalize(world_normal);
    let dOdx = dpdx(pos);
    let dOdy = dpdy(pos);
    let dWdx = dpdx(world_pos);
    let dWdy = dpdy(world_pos);
    let world_px = max(length(dWdx), length(dWdy));
    let dist_fade = 1.0 - smoothstep(0.022, 0.085, world_px);
    let bump_str = clamp(strength, 0.0, 1.5) * dist_fade;

    let s = max(scale, 0.08);
    let ka = clamp(knotAmount, 0.0, 1.0);
    let px = world_px * s;
    let fine_fade = 1.0 - smoothstep(0.010, 0.040, px);
    let mid_fade = 1.0 - smoothstep(0.035, 0.120, px);

    // Keep tap spacing small enough to catch bandsaw ridges (~1 cm wavelength).
    let eps = max(0.0007, max(length(dOdx), length(dOdy)) * 0.45);
    let k0 = vec3<f32>(1.0, -1.0, -1.0);
    let k1 = vec3<f32>(-1.0, -1.0, 1.0);
    let k2 = vec3<f32>(-1.0, 1.0, -1.0);
    let k3 = vec3<f32>(1.0, 1.0, 1.0);

    let h0 = wood_bump_to_meters(wood_look_eval(pos + k0 * eps, n, uv, seed, s, ka, mid_fade, fine_fade, world_px).z);
    let h1 = wood_bump_to_meters(wood_look_eval(pos + k1 * eps, n, uv, seed, s, ka, mid_fade, fine_fade, world_px).z);
    let h2 = wood_bump_to_meters(wood_look_eval(pos + k2 * eps, n, uv, seed, s, ka, mid_fade, fine_fade, world_px).z);
    let h3 = wood_bump_to_meters(wood_look_eval(pos + k3 * eps, n, uv, seed, s, ka, mid_fade, fine_fade, world_px).z);

    let grad_obj = (k0 * h0 + k1 * h1 + k2 * h2 + k3 * h3) / (4.0 * eps);
    let dHdx = dot(grad_obj, dOdx);
    let dHdy = dot(grad_obj, dOdy);

    let r1 = cross(dWdy, n);
    let r2 = cross(n, dWdx);
    let det = dot(dWdx, r1);
    let use_grad = select(0.0, 1.0, abs(det) > 1e-16);

    var grad_world = (r1 * dHdx + r2 * dHdy) / max(det, 1e-16);
    grad_world = grad_world - n * dot(grad_world, n);
    let gLen = length(grad_world);
    // ~28° max facet tilt: readable saw / fibre relief without black grazing cliffs.
    let maxSlope = 0.52;
    grad_world = grad_world * (min(gLen, maxSlope) / max(gLen, 1e-6)) * use_grad;
    return normalize(n - grad_world * (bump_str * 2.1));
}
