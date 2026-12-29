// public/shaders/shared/mesh_maps_functions.wgsl

struct TriplanarTBNResult {
  tangent: vec3f,
  bitangent: vec3f,
  normal: vec3f,
}

fn triplanar_tbn(world_normal: vec3f) -> TriplanarTBNResult {
  let n = normalize(world_normal);
  let abs_n = abs(n);
  var tangent = vec3f(0.0, 0.0, 0.0);
  var bitangent = vec3f(0.0, 0.0, 0.0);

  if (abs_n.y >= abs_n.x && abs_n.y >= abs_n.z) {
    tangent = normalize(vec3f(1.0, 0.0, 0.0));
    bitangent = normalize(cross(n, tangent));
    tangent = cross(bitangent, n);
  } else if (abs_n.x >= abs_n.z) {
    tangent = normalize(vec3f(0.0, 1.0, 0.0));
    bitangent = normalize(cross(n, tangent));
    tangent = cross(bitangent, n);
  } else {
    tangent = normalize(vec3f(0.0, 1.0, 0.0));
    bitangent = normalize(cross(n, tangent));
    tangent = cross(bitangent, n);
  }

  return TriplanarTBNResult(tangent, bitangent, n);
}

fn unpack_mesh_maps(color: vec4f) -> vec4f {
  // Unbaked meshes often ship white vertex color — avoid saturating moss + wear.
  if (all(color > vec4f(0.995))) {
    return vec4f(0.0, 0.0, 1.0, 0.5);
  }
  return color;
}

fn blend_normal_detail(
  base_normal: vec3f,
  detail_noise: f32,
  tangent: vec3f,
  bitangent: vec3f,
  normal: vec3f,
  scale: f32,
  world_pos: vec3f
) -> vec3f {
  let n = normalize(normal);
  var dHdx = dpdx(detail_noise);
  var dHdy = dpdy(detail_noise);
  let dHLenRaw = length(vec2f(dHdx, dHdy));
  // Soft-clamp extreme screen derivatives (anti 2x2 blocks) WITHOUT zeroing lod from high-frequency saw grain.
  let maxDh = 0.08;
  let dHScale = min(1.0, maxDh / max(dHLenRaw, 1e-6));
  dHdx = dHdx * dHScale;
  dHdy = dHdy * dHScale;
  let dPdx = dpdx(world_pos);
  let dPdy = dpdy(world_pos);
  let world_px = max(length(dPdx), length(dPdy));
  // Distance / footprint fade only — derivative magnitude must not kill rough timber relief.
  let dist_fade = 1.0 - smoothstep(0.018, 0.070, world_px);
  let lod_atten = dist_fade / (1.0 + world_px * 28.0);
  // Physical micro-relief (~3–4 mm at scale≈0.7): readable rough-sawn timber without shadow cliffs.
  let amp_m = clamp(scale, 0.0, 2.0) * 0.0055 * lod_atten;
  let r1 = cross(dPdy, n);
  let r2 = cross(n, dPdx);
  let det = dot(dPdx, r1);
  var perturbed: vec3f;
  if (abs(det) > 1e-10) {
    var grad = (r1 * (dHdx * amp_m) + r2 * (dHdy * amp_m)) / det;
    grad = grad - n * dot(grad, n);
    let gLen = length(grad);
    let maxSlope = 0.34;
    grad = grad * (min(gLen, maxSlope) / max(gLen, 1e-6));
    perturbed = normalize(n - grad);
  } else {
    let t = normalize(tangent - n * dot(n, tangent));
    let b = normalize(cross(n, t));
    let slope_ts = clamp(scale, 0.0, 1.5) * 1.05 * lod_atten;
    let detail_ts = vec3f(-dHdx * slope_ts, -dHdy * slope_ts, 1.0);
    perturbed = normalize(t * detail_ts.x + b * detail_ts.y + n * detail_ts.z);
  }
  return normalize(mix(base_normal, perturbed, clamp(scale * 1.45, 0.0, 1.0)));
}

fn screen_space_curvature_fallback(normal: vec3f) -> f32 {
  let dx = dpdx(normal);
  let dy = dpdy(normal);
  return clamp(length(dx) + length(dy), 0.0, 1.0);
}

// --- Geological Stratified & Jointed 3D Lithology (Nyquist-bandlimited, zero Voronoi/cells) ---
// Combines:
//   1. Strictly monotonic tilted sedimentary/gneiss strata ledges (never forms closed contour loops)
//   2. Non-periodic T-junction diaclase rock fissures (1–2 real cracks, zero periodic grids)
//   3. Meso-scale angular cleavage steps & mineral clasts (4–20 px wide, zero 1-px TV static)
//   4. 3D cushion moss anchored in crevices & strata shelves

fn rock_hash31(p: vec3f) -> f32 {
  var p3 = fract(p * vec3f(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

fn rock_value_noise3(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  let n000 = rock_hash31(i + vec3f(0.0, 0.0, 0.0));
  let n100 = rock_hash31(i + vec3f(1.0, 0.0, 0.0));
  let n010 = rock_hash31(i + vec3f(0.0, 1.0, 0.0));
  let n110 = rock_hash31(i + vec3f(1.0, 1.0, 0.0));
  let n001 = rock_hash31(i + vec3f(0.0, 0.0, 1.0));
  let n101 = rock_hash31(i + vec3f(1.0, 0.0, 1.0));
  let n011 = rock_hash31(i + vec3f(0.0, 1.0, 1.0));
  let n111 = rock_hash31(i + vec3f(1.0, 1.0, 1.0));

  let nx00 = mix(n000, n100, u.x);
  let nx10 = mix(n010, n110, u.x);
  let nx01 = mix(n001, n101, u.x);
  let nx11 = mix(n011, n111, u.x);
  let nxy0 = mix(nx00, nx10, u.y);
  let nxy1 = mix(nx01, nx11, u.y);
  return mix(nxy0, nxy1, u.z);
}

fn rock_rot_octave(p: vec3f) -> vec3f {
  return vec3f(
     0.80 * p.x + 0.48 * p.y - 0.36 * p.z,
    -0.48 * p.x + 0.84 * p.y + 0.25 * p.z,
     0.36 * p.x - 0.03 * p.y + 0.93 * p.z
  );
}

fn rock_fbm3(p_in: vec3f, octaves: u32) -> f32 {
  var p = p_in;
  var total = 0.0;
  var norm = 0.0;
  var amplitude = 0.5;
  for (var o: u32 = 0u; o < octaves; o = o + 1u) {
    total += rock_value_noise3(p) * amplitude;
    norm += amplitude;
    p = rock_rot_octave(p) * 2.07 + vec3f(13.7, 7.9, 21.3);
    amplitude *= 0.5;
  }
  return total / max(norm, 1e-4);
}

// Tilted geological bedding coordinate frame (strike u, dip-normal v, cross-strike w).
fn rock_bedding_frame(pos_local: vec3f) -> vec3f {
  let u = normalize(vec3f(0.91, -0.24, 0.34));
  let v = normalize(vec3f(0.24, 0.95, 0.19));
  let w = cross(u, v);
  return vec3f(dot(pos_local, u), dot(pos_local, v), dot(pos_local, w));
}

// Evaluates non-periodic T-junction diaclase fractures in local boulder coordinates.
// Returns vec3f(crack_depth [0..1], crack_lip [0..1], quartz_vein [0..1]).
fn rock_diaclase_fissures(pos_local: vec3f, p: vec3f, concavity: f32, mid_fade: f32) -> vec3f {
  let warp1 = (rock_fbm3(p * 2.6 + vec3f(4.1, 8.2, 1.7), 3u) - 0.5) * 0.26;
  let warp2 = (rock_fbm3(p * 3.4 + vec3f(11.3, 2.9, 7.4), 3u) - 0.5) * 0.20;

  // Primary oblique diaclase fracture plane (single non-periodic plane near d1 = 0.08)
  let d1 = dot(pos_local, normalize(vec3f(0.68, 0.42, -0.60))) - 0.08 + warp1;
  let gate1 = smoothstep(0.32, 0.62, rock_fbm3(p * 1.4 + vec3f(2.0, 7.0, 5.0), 2u) + concavity * 0.45);
  let f1 = (1.0 - smoothstep(0.0, 0.026, abs(d1))) * gate1;
  let lip1 = (1.0 - smoothstep(0.020, 0.058, abs(d1))) * gate1 * (1.0 - f1);

  // Secondary fracture plane terminating in a T-junction against primary plane (d1 > -0.01)
  let d2 = dot(pos_local, normalize(vec3f(-0.48, 0.56, 0.67))) + 0.14 + warp2;
  let t_junc = smoothstep(-0.02, 0.03, d1);
  let gate2 = smoothstep(0.38, 0.66, rock_fbm3(p * 1.8 + vec3f(9.0, 3.0, 1.0), 2u)) * t_junc;
  let f2 = (1.0 - smoothstep(0.0, 0.019, abs(d2))) * gate2;
  let lip2 = (1.0 - smoothstep(0.016, 0.046, abs(d2))) * gate2 * (1.0 - f2);

  // Single thin pale quartz/calcite mineral vein sealed inside the stone
  let dv = dot(pos_local, normalize(vec3f(0.34, -0.64, 0.69))) - 0.18 + warp2 * 0.85;
  let gate_v = smoothstep(0.42, 0.68, rock_fbm3(p * 1.5 + vec3f(6.2, 12.1, 3.8), 2u));
  let vein = (1.0 - smoothstep(0.0, 0.012, abs(dv))) * gate_v;

  return vec3f(
    clamp((f1 + f2 * 0.85) * mid_fade, 0.0, 1.0),
    clamp((lip1 + lip2 * 0.75) * mid_fade, 0.0, 1.0),
    vein * mid_fade
  );
}

// Multi-harmonic stratified rock profile along strictly monotonic bedding coordinate h_bed.
// Returns vec2f(strata_height [-1..1], shelf_mask [0..1] on upward-facing step ledges).
fn rock_strata_profile(bf: vec3f, p: vec3f) -> vec2f {
  // Strictly monotonic along bf.y because |grad(warp)| < 0.35 << 1.0 — zero closed loops!
  let bed_warp = (rock_fbm3(p * 1.45 + vec3f(3.2, 6.7, 1.9), 3u) - 0.5) * 0.34;
  let h_bed = bf.y + bed_warp;
  let strike_mod = (rock_fbm3(vec3f(bf.x * 1.6, bf.y * 0.5, bf.z * 1.6), 2u) - 0.5) * 1.1;

  // Irregular thick + medium + thin sedimentary/metamorphic beds
  let w1 = sin(h_bed * 6.8 + strike_mod * 0.5);
  let w2 = sin(h_bed * 14.5 + strike_mod * 0.9 + 1.7);
  let w3 = sin(h_bed * 27.0 + strike_mod * 1.3 + 3.1);
  let raw_bed = w1 * 0.52 + w2 * 0.31 + w3 * 0.17;

  // Sharpen bed transitions into crisp rock cleavage ledges
  let stepped = mix(raw_bed, smoothstep(-0.38, 0.38, raw_bed) * 2.0 - 1.0, 0.62);
  let shelf = smoothstep(0.25, 0.75, raw_bed);
  return vec2f(stepped, shelf);
}

// Shared physical 3D stone heightfield (in meters) used by both tetrahedral normals & micro-shadows.
// Bandlimited strictly below Nyquist (~38 cycles/m) so relief is sculptural, crisp, and alias-free.
fn rock_relief_eval(
  pos_local: vec3f,
  p: vec3f,
  concavity: f32,
  moss_amount: f32,
  up01: f32,
  mid_fade: f32,
  fine_fade: f32
) -> f32 {
  let bf = rock_bedding_frame(pos_local);
  let strata = rock_strata_profile(bf, p);
  let fissures = rock_diaclase_fissures(pos_local, p, concavity, mid_fade);

  // Anisotropic coordinates stretched along bedding strike so rock chips follow strata
  let pf = vec3f(bf.x * 1.2, bf.y * 2.8, bf.z * 1.3);

  // 1. Meso angular rock cleavage chips (~8–15 cm, crisp stepped faces)
  let meso_fbm = rock_fbm3(pf * 4.8 + vec3f(3.1, 7.4, 2.2), 4u);
  let meso_chips = (smoothstep(0.28, 0.72, meso_fbm) - 0.5) * mid_fade;

  // 2. Coarse mineral clasts & fracture roughness (~3–6 cm)
  let clast_fbm = rock_fbm3(p * 13.5 + vec3f(6.2, 1.8, 9.5), 3u) - 0.5;

  // 3. Bandlimited crystalline granite/greywacke grain (~1–2 cm, crisp 3–6 px detail, zero 1-px static)
  let crystal_med = (rock_fbm3(p * 26.0 + vec3f(2.9, 8.4, 4.7), 2u) - 0.5) * fine_fade;
  let crystal_fine = (rock_value_noise3(p * 42.0 + vec3f(7.3, 1.9, 5.6)) - 0.5) * fine_fade;

  // 4. Isolated weathering pits
  let pit_val = rock_value_noise3(p * 22.0 + vec3f(7.1, 2.3, 9.4));
  let pits = smoothstep(0.77, 0.91, pit_val) * mid_fade;

  // 5. Raised 3D cushion moss micro-tufts inside sheltered crevices
  let shelter = concavity * 1.15 + fissures.x * 0.9 + strata.y * concavity * 0.5;
  let moss_colony = rock_fbm3(p * 18.0 + vec3f(4.4, 2.1, 8.3), 2u);
  let moss_active = smoothstep(0.32, 0.55, shelter * (0.4 + 0.6 * up01) + (moss_colony - 0.5) * 0.3 - (1.0 - moss_amount) * 0.45);
  let moss_tufts = rock_value_noise3(p * 38.0 + vec3f(9.2, 1.4, 4.8)) * moss_active * fine_fade;

  return strata.x * 0.0125 * mid_fade
    + meso_chips * 0.0105
    + clast_fbm * 0.0065 * mid_fade
    + crystal_med * 0.0038
    + crystal_fine * 0.0020
    + fissures.z * 0.0028
    + moss_tufts * 0.0065
    - fissures.x * 0.026
    - pits * 0.0075;
}

/**
 * Geological 3D rock surface synthesis (stratified granite / alpine greywacke).
 * Returns linear vec4f(albedo.rgb, roughness).
 */
fn rock_surface_masks(
  object_pos: vec3f,
  object_normal: vec3f,
  world_normal: vec3f,
  mesh_maps: vec4f,
  rock_color: vec3f,
  moss_color: vec3f,
  wear_color: vec3f,
  seed: f32,
  scale: f32,
  moss_amount: f32,
  edge_wear: f32,
  ao_strength: f32,
  base_roughness: f32
) -> vec4f {
  let maps = unpack_mesh_maps(mesh_maps);
  let concavity = clamp(maps.x, 0.0, 1.0);
  let convexity = clamp(maps.y, 0.0, 1.0);
  let vtx_ao = clamp(maps.z, 0.0, 1.0);
  let height = clamp(maps.w, 0.0, 1.0);

  let s = max(scale, 0.25);
  let seed_off = vec3f(seed * 1.73, seed * 3.19, seed * 1.13);
  let p = object_pos * s + seed_off;
  let n_world = normalize(world_normal);
  let up = clamp(n_world.y, -1.0, 1.0);
  let up01 = clamp(up, 0.0, 1.0);

  let px = max(length(dpdx(p)), length(dpdy(p)));
  let fine_fade = 1.0 - smoothstep(0.018, 0.055, px);
  let mid_fade = 1.0 - smoothstep(0.050, 0.16, px);

  let bf = rock_bedding_frame(object_pos);
  let strata = rock_strata_profile(bf, p);
  let fissures = rock_diaclase_fissures(object_pos, p, concavity, mid_fade);
  let pf = vec3f(bf.x * 1.2, bf.y * 2.8, bf.z * 1.3) * s + seed_off;

  // 1. Stratified mineral lithology (cool grey greywacke beds, warm feldspar beds & iron-oxide patina)
  let macro_patch = rock_fbm3(p * 0.85 + vec3f(3.7, 0.9, 6.4), 4u);
  let bed_color_mix = clamp(strata.x * 0.38 + 0.5 + (macro_patch - 0.5) * 0.55, 0.0, 1.0);
  let ochre_stain = smoothstep(0.48, 0.82, rock_fbm3(pf * 1.35 + vec3f(11.4, 4.2, 1.8), 3u));
  let meso_clast = rock_fbm3(pf * 4.8 + vec3f(3.1, 7.4, 2.2), 4u);

  let cool_slate = rock_color * vec3f(0.72, 0.75, 0.79);
  let warm_feldspar = rock_color * vec3f(1.24, 1.16, 1.04);
  let iron_rust = rock_color * vec3f(1.36, 1.02, 0.72);

  var col = mix(cool_slate, warm_feldspar, smoothstep(0.20, 0.80, bed_color_mix));
  col = mix(col, iron_rust, ochre_stain * 0.34);
  col *= 0.80 + 0.38 * meso_clast;

  // Subtle sedimentary bed-parting shadow under each stratum step & pale sunlit lip
  let bed_under = smoothstep(-0.20, -0.78, strata.x) * mid_fade;
  col *= 1.0 - bed_under * 0.24 + strata.y * 0.08 * mid_fade;

  // 2. Bandlimited mineral clasts & subtle crystalline glints (clean, never pixelated static!)
  let clast_detail = rock_fbm3(p * 13.5 + vec3f(6.2, 1.8, 9.5), 3u);
  let crystal_med = rock_fbm3(p * 26.0 + vec3f(2.9, 8.4, 4.7), 2u);
  let crystal_glint_n = rock_value_noise3(p * 38.0 + vec3f(4.3, 8.1, 2.7));
  let dark_biotite = smoothstep(0.62, 0.82, rock_value_noise3(p * 32.0 + vec3f(1.7, 5.9, 3.4))) * fine_fade;
  let quartz_glint = smoothstep(0.74, 0.90, crystal_glint_n) * fine_fade;
  let pits = smoothstep(0.77, 0.91, rock_value_noise3(p * 22.0 + vec3f(7.1, 2.3, 9.4))) * mid_fade;

  col *= 1.0 + (clast_detail - 0.5) * 0.34 * mid_fade + (crystal_med - 0.5) * 0.22 * fine_fade;
  col = mix(col, col * 0.38, dark_biotite * 0.48);
  col = mix(col, col * 1.45 + vec3f(0.030, 0.028, 0.025), quartz_glint * 0.52);
  col *= 1.0 - pits * 0.48;

  // 3. Sealed pale quartz vein & sharp dark diaclase rock fissures
  let cracks = fissures.x;
  let crack_lip = fissures.y;
  let quartz_vein = fissures.z;

  col = mix(col, wear_color * 1.22, quartz_vein * 0.78);
  col = mix(col, wear_color * 0.96, crack_lip * 0.45);
  col = mix(col, col * 0.14, cracks * 0.92);

  // 4. Correlated directional micro-horizon self-shadowing from 3D relief
  let h_here = rock_relief_eval(object_pos, p, concavity, moss_amount, up01, mid_fade, fine_fade);
  let h_light = rock_relief_eval(
    object_pos + vec3f(-0.008, 0.011, 0.006),
    p + vec3f(-0.008, 0.011, 0.006) * s,
    concavity,
    moss_amount,
    up01,
    mid_fade,
    fine_fade
  );
  let micro_shadow = clamp((h_light - h_here) * 75.0, 0.0, 1.0);
  col *= 1.0 - micro_shadow * 0.38;

  // 5. Crisp chipped mineral edge wear along convex boulder ridges & strata crests
  let chip_break = rock_fbm3(pf * 7.5 + vec3f(2.1, 6.4, 3.7), 3u);
  let chip_fine = rock_fbm3(p * 24.0 + vec3f(5.5, 1.2, 7.8), 2u);
  let ridge_driver = convexity * (0.28 + 0.95 * chip_break) + strata.y * convexity * 0.25;
  let wear_mask = clamp(
    smoothstep(0.24, 0.56, ridge_driver) * (0.50 + 0.50 * chip_fine) * edge_wear,
    0.0,
    1.0
  );
  col = mix(col, wear_color * (0.88 + 0.24 * chip_fine), wear_mask * 0.80);

  // 6. Crustose pale-sage & ochre lichen rosettes on dry upper stone faces
  let lich_patch = rock_fbm3(p * 6.2 + vec3f(15.2, 5.1, 8.7), 3u);
  let lich_ring = rock_value_noise3(p * 28.0 + vec3f(1.0, 5.0, 3.0));
  let lich_expose = smoothstep(0.22, 0.68, up) * (1.0 - concavity * 0.85) * (1.0 - cracks);
  let lich_val = lich_patch * lich_expose + (lich_ring - 0.5) * 0.16 * mid_fade;
  let lich_mask = smoothstep(0.62, 0.67, lich_val) * clamp(moss_amount * 0.72, 0.0, 0.50);
  let lich_col = mix(vec3f(0.150, 0.162, 0.122), vec3f(0.225, 0.228, 0.182), lich_ring);
  col = mix(col, lich_col, lich_mask * 0.65);

  // 7. Integrated 3D cushion moss anchored in fissures, strata shelves & concave pockets (sharp organic edge!)
  let shelter_var = rock_fbm3(p * 9.5 + vec3f(8.1, 3.4, 2.9), 3u);
  let crevice_shelter = clamp(
    concavity * (0.75 + 0.85 * shelter_var)
      + cracks * 1.15
      + strata.y * concavity * 0.55
      + (1.0 - vtx_ao) * 0.38,
    0.0,
    1.6
  );
  let moss_colony = rock_fbm3(p * 18.0 + vec3f(4.4, 2.1, 8.3), 3u);
  let moss_frond = rock_value_noise3(p * 38.0 + vec3f(9.2, 1.4, 4.8));
  let moss_driver = crevice_shelter * (0.36 + 0.64 * up01)
    + (moss_colony - 0.5) * 0.34
    + (moss_frond - 0.5) * 0.20 * fine_fade
    - (1.0 - moss_amount) * 0.46;

  let shelter_gate = smoothstep(0.28, 0.50, crevice_shelter) * smoothstep(-0.04, 0.30, up);
  let damp_border = smoothstep(0.42, 0.50, moss_driver) * shelter_gate;
  // Crisp organic colony boundary (width 0.035 -> never a blurry green smudge!)
  let moss_mask = smoothstep(0.50, 0.535, moss_driver) * shelter_gate;

  col *= 1.0 - damp_border * (1.0 - moss_mask) * 0.38;

  let moss_shadow = moss_color * vec3f(0.58, 0.62, 0.42);
  let moss_sunlit = moss_color * vec3f(1.42, 1.52, 0.86);
  let moss_tone = clamp(moss_frond * 0.58 + moss_colony * 0.42, 0.0, 1.0);
  let moss_col = mix(moss_shadow, moss_sunlit, moss_tone) * (1.0 - micro_shadow * 0.25);

  // 8. Earthy crevice dust, basal ground dampness & cavity ambient occlusion (applied to stone before moss)
  let dirt_fbm = rock_fbm3(p * 11.0 + vec3f(3.3, 9.1, 5.7), 3u);
  let crevice_dirt = clamp(concavity * (0.45 + 0.65 * dirt_fbm), 0.0, 1.0);
  let dust_col = rock_color * vec3f(0.56, 0.50, 0.42);
  col = mix(col, dust_col, crevice_dirt * 0.44 * (1.0 - moss_mask));

  let basal_soil = (1.0 - smoothstep(0.0, 0.22, height)) * (0.55 + 0.45 * macro_patch);
  col *= 1.0 - basal_soil * 0.34;

  let cavity_occ = clamp(1.0 - concavity * 0.45 - cracks * 0.50 - pits * 0.25, 0.16, 1.0);
  let combined_ao = clamp(vtx_ao * cavity_occ, 0.14, 1.0);
  col *= mix(1.0, combined_ao, clamp(ao_strength, 0.0, 1.0));

  // Layer cushion moss on top of occluded crevice stone so moss retains natural olive-green color
  let moss_ao = mix(1.0, clamp(vtx_ao * 0.85 + 0.15, 0.42, 1.0), clamp(ao_strength * 0.65, 0.0, 1.0));
  col = mix(col, moss_col * moss_ao, moss_mask * 0.94);

  // 9. Physically grounded silicate roughness: matte stone matrix + crisp quartz crystal glints
  var rough = clamp(base_roughness, 0.76, 0.96);
  rough += (0.5 - meso_clast) * 0.07;
  rough -= quartz_glint * 0.42;
  rough -= quartz_vein * 0.24;
  rough -= wear_mask * 0.10;
  rough += concavity * 0.06 + cracks * 0.08 + pits * 0.06;
  rough = mix(rough, 0.95, moss_mask);
  rough = clamp(rough, 0.38, 0.99);

  return vec4f(max(col, vec3f(0.005)), rough);
}

/**
 * Full-resolution per-pixel world-space rock normal via 4-tap tetrahedral 3D gradient
 * of the stratified & fissured 3D stone heightfield.
 */
fn rock_micro_height(
  object_pos: vec3f,
  world_pos: vec3f,
  world_normal: vec3f,
  mesh_maps: vec4f,
  seed: f32,
  scale: f32,
  strength: f32
) -> vec3f {
  let maps = unpack_mesh_maps(mesh_maps);
  let concavity = clamp(maps.x, 0.0, 1.0);
  let n = normalize(world_normal);
  let up01 = clamp(n.y, 0.0, 1.0);

  let s = max(scale, 0.25);
  let seed_off = vec3f(seed * 1.73, seed * 3.19, seed * 1.13);
  let p = object_pos * s + seed_off;

  let px = max(length(dpdx(p)), length(dpdy(p)));
  let fine_fade = 1.0 - smoothstep(0.018, 0.055, px);
  let mid_fade = 1.0 - smoothstep(0.050, 0.16, px);

  let eps_obj = max(0.0022, max(length(dpdx(object_pos)), length(dpdy(object_pos))) * 0.65);
  let k0 = vec3f( 1.0, -1.0, -1.0);
  let k1 = vec3f(-1.0, -1.0,  1.0);
  let k2 = vec3f(-1.0,  1.0, -1.0);
  let k3 = vec3f( 1.0,  1.0,  1.0);

  let h0 = rock_relief_eval(object_pos + k0 * eps_obj, p + k0 * eps_obj * s, concavity, 0.30, up01, mid_fade, fine_fade);
  let h1 = rock_relief_eval(object_pos + k1 * eps_obj, p + k1 * eps_obj * s, concavity, 0.30, up01, mid_fade, fine_fade);
  let h2 = rock_relief_eval(object_pos + k2 * eps_obj, p + k2 * eps_obj * s, concavity, 0.30, up01, mid_fade, fine_fade);
  let h3 = rock_relief_eval(object_pos + k3 * eps_obj, p + k3 * eps_obj * s, concavity, 0.30, up01, mid_fade, fine_fade);

  let grad_obj = (k0 * h0 + k1 * h1 + k2 * h2 + k3 * h3) / (4.0 * eps_obj);

  let dOdx = dpdx(object_pos);
  let dOdy = dpdy(object_pos);
  let dHdx = dot(grad_obj, dOdx);
  let dHdy = dot(grad_obj, dOdy);

  let dWdx = dpdx(world_pos);
  let dWdy = dpdy(world_pos);
  let r1 = cross(dWdy, n);
  let r2 = cross(n, dWdx);
  let det = dot(dWdx, r1);

  if (abs(det) > 1e-16) {
    var grad_world = (r1 * dHdx + r2 * dHdy) / det;
    grad_world = grad_world - n * dot(grad_world, n);
    let gLen = length(grad_world);
    // ~43° max slope: crisp sunlit strata ledges & sharp diaclase cracks without grazing Fresnel inversion
    let maxSlope = 0.94;
    grad_world = grad_world * (min(gLen, maxSlope) / max(gLen, 1e-6));
    let bump = clamp(strength, 0.0, 1.0) * 2.25;
    return normalize(n - grad_world * bump);
  }

  return n;
}

// --- LEGO ABS plastic (injection-molded gloss: grease + fine mechanical scratches) ---
// Distinct from geological rock_surface_masks / rock_micro_height.

fn lego_abs_scratch_layer(q: vec3f, px_q: f32) -> f32 {
  let fade = 1.0 - smoothstep(0.09, 0.28, px_q);
  if (fade <= 1e-4) {
    return 0.0;
  }

  let cell = floor(q);
  let local_p = fract(q) - 0.5;

  let presence = rock_hash31(cell + vec3f(11.3, 4.7, 8.9));
  let gate = step(0.46, presence);

  // Keep segment strictly inside [-0.44, 0.44]^3 so value & gradient vanish on cell borders.
  let c_off = (vec3f(
    rock_hash31(cell + vec3f(1.7, 9.2, 3.4)),
    rock_hash31(cell + vec3f(5.3, 2.8, 7.1)),
    rock_hash31(cell + vec3f(8.6, 6.1, 1.9))
  ) - 0.5) * 0.28;

  let theta = rock_hash31(cell + vec3f(2.7, 5.1, 1.3)) * 6.2831853;
  let z_tilt = (rock_hash31(cell + vec3f(4.1, 8.3, 2.6)) - 0.5) * 1.5;
  let dir = normalize(vec3f(cos(theta), z_tilt, sin(theta)));

  let half_len = mix(0.14, 0.28, rock_hash31(cell + vec3f(7.4, 1.6, 5.2)));
  let rel = local_p - c_off;
  let t_proj = dot(rel, dir);
  let t_clamped = clamp(t_proj, -half_len, half_len);
  let dist = length(rel - dir * t_clamped);
  let tip_taper = 1.0 - smoothstep(half_len * 0.55, half_len, abs(t_proj));

  let radius = max(0.024, px_q * 0.90);
  let line_val = (1.0 - smoothstep(0.0, radius, dist)) * tip_taper;
  return line_val * gate * fade;
}

fn lego_abs_scratch_eval(p: vec3f, px: f32) -> f32 {
  let s1 = lego_abs_scratch_layer(p * 2.1 + vec3f(0.4, 2.1, 0.7), px * 2.1);
  let q2 = rock_rot_octave(p) * 3.4 + vec3f(5.7, 2.3, 8.1);
  let s2 = lego_abs_scratch_layer(q2, px * 3.4);
  return clamp(max(s1, s2 * 0.75), 0.0, 1.0);
}

fn lego_abs_stress_mask(
  mesh_maps: vec4f,
  world_normal: vec3f,
  object_pos: vec3f,
  seed: f32,
  scale: f32
) -> f32 {
  let maps = unpack_mesh_maps(mesh_maps);
  let concavity = clamp(maps.x, 0.0, 1.0);
  let convexity = clamp(maps.y, 0.0, 1.0);
  let vtx_ao = clamp(maps.z, 0.0, 1.0);
  let height = clamp(maps.w, 0.0, 1.0);

  let n = normalize(world_normal);
  let up01 = clamp(n.y, 0.0, 1.0);
  let curv = screen_space_curvature_fallback(n);

  // Mechanical clutch hotspots:
  // 1) Stud rims, top deck perimeter bevels & corners (convex + curvature).
  let ridge = smoothstep(0.14, 0.56, convexity + curv * 0.75);
  // 2) Stud-base collars on upper deck (mild concavity outside deep underside cavities).
  let collar = smoothstep(0.16, 0.62, concavity)
    * smoothstep(0.45, 0.86, height)
    * smoothstep(0.35, 0.78, vtx_ao);
  // 3) Bottom clutch rim where brick snaps onto studs below.
  let bottom_rim = (1.0 - smoothstep(0.0, 0.16, height)) * smoothstep(0.12, 0.50, convexity + curv * 0.6);

  let top_bias = mix(0.42, 1.0, max(up01, smoothstep(0.55, 0.92, height)));
  let s = max(scale, 0.25);
  let seed_off = vec3f(seed * 0.91, seed * 1.37, seed * 2.11);
  let p = object_pos * s + seed_off;
  let patch_var = smoothstep(0.30, 0.74, rock_fbm3(p * 1.5 + vec3f(4.2, 1.1, 7.3), 3u));

  let raw_stress = (ridge * 0.78 + collar * 0.68) * top_bias + bottom_rim * 0.50;
  return clamp(raw_stress * (0.42 + 0.58 * patch_var), 0.0, 1.0);
}

fn lego_abs_grease_mask(p: vec3f, vtx_ao: f32, grease_gloss: f32) -> f32 {
  let g = clamp(grease_gloss, 0.0, 1.0);
  if (g < 1e-4) {
    return 0.0;
  }
  // Broad soft finger-smudge patches on accessible outer surfaces (excluded from deep cavities).
  let blotch_a = rock_fbm3(p * 0.95 + vec3f(6.1, 2.4, 9.8), 3u);
  let blotch_b = rock_fbm3(p * 2.15 + vec3f(1.9, 7.5, 3.3), 2u);
  let smudge = smoothstep(0.40, 0.74, blotch_a * 0.72 + blotch_b * 0.28);
  let touch_reach = smoothstep(0.42, 0.85, vtx_ao);
  return smudge * g * touch_reach;
}

/**
 * Injection-molded ABS plastic: saturated base color, grease in roughness, fine stress scratches.
 * Returns linear vec4f(albedo.rgb, roughness).
 */
fn lego_abs_surface(
  object_pos: vec3f,
  object_normal: vec3f,
  world_normal: vec3f,
  mesh_maps: vec4f,
  rock_color: vec3f,
  wear_color: vec3f,
  seed: f32,
  scale: f32,
  edge_wear: f32,
  ao_strength: f32,
  base_roughness: f32,
  grease_gloss: f32,
  macro_albedo: f32
) -> vec4f {
  // object_normal kept for graph socket parity with rock_surface_masks.
  let _obj_n = normalize(object_normal);
  let maps = unpack_mesh_maps(mesh_maps);
  let vtx_ao = clamp(maps.z, 0.0, 1.0);

  let s = max(scale, 0.25);
  let seed_off = vec3f(seed * 1.73, seed * 3.19, seed * 1.13);
  let p = object_pos * s + seed_off + _obj_n * 0.0;

  let px = max(length(dpdx(p)), length(dpdy(p)));

  let stress = lego_abs_stress_mask(mesh_maps, world_normal, object_pos, seed, scale);
  let grease = lego_abs_grease_mask(p, vtx_ao, grease_gloss);
  let scratch = lego_abs_scratch_eval(p, px) * stress;
  let wear_amt = clamp(edge_wear, 0.0, 1.0);

  // Uniform ABS body — optional tiny macro tone only when macro_albedo > 0 (ABS defaults keep 0).
  var col = max(rock_color, vec3f(0.001));
  let macro_tone = (rock_fbm3(p * 0.55 + vec3f(1.2, 4.8, 2.6), 3u) - 0.5) * clamp(macro_albedo, 0.0, 1.0);
  col *= 1.0 + macro_tone * 0.08;

  // Subtle stress-whitening / micro-scuff only on the tightest stressed mechanical edges & collars.
  let edge_dust = scratch * wear_amt * 0.16 + smoothstep(0.62, 0.95, stress) * wear_amt * 0.05;
  col = mix(col, wear_color, clamp(edge_dust, 0.0, 0.24));

  let ao = mix(1.0, vtx_ao, clamp(ao_strength, 0.0, 1.0));
  col *= ao;

  // Glossy ABS base; finger grease modulates specular lobe softness; micro-scratches roughen locally.
  var rough = clamp(base_roughness, 0.04, 0.95);
  let smudge_rough = clamp(rough + 0.075, 0.08, 0.45);
  let sheen_rough = max(0.08, rough * 0.72);
  let polish_wave = rock_value_noise3(p * 1.35 + vec3f(3.4, 8.2, 1.5));
  let target_grease_rough = mix(sheen_rough, smudge_rough, polish_wave);
  rough = mix(rough, target_grease_rough, grease * 0.85);
  rough += scratch * wear_amt * 0.22;
  rough = clamp(rough, 0.05, 0.92);

  return vec4f(col, rough);
}

/**
 * Subtle ABS micro-scratches as world-space normal perturbation via 4-tap tetrahedral 3D gradient
 * (avoids 2x2 quad blockiness on glossy ABS specular highlights; zero rock relief).
 */
fn lego_abs_normal(
  object_pos: vec3f,
  world_pos: vec3f,
  world_normal: vec3f,
  mesh_maps: vec4f,
  seed: f32,
  scale: f32,
  strength: f32,
  edge_wear: f32
) -> vec3f {
  let n = normalize(world_normal);
  let s = max(scale, 0.25);
  let seed_off = vec3f(seed * 1.73, seed * 3.19, seed * 1.13);
  let p = object_pos * s + seed_off;

  let px = max(length(dpdx(p)), length(dpdy(p)));
  let stress = lego_abs_stress_mask(mesh_maps, world_normal, object_pos, seed, scale);
  let wear_amt = clamp(edge_wear, 0.0, 1.0);
  let dOdx = dpdx(object_pos);
  let dOdy = dpdy(object_pos);
  let dWdx = dpdx(world_pos);
  let dWdy = dpdy(world_pos);

  let mask = stress * wear_amt * clamp(strength, 0.0, 1.0);
  if (mask <= 1e-4) {
    return n;
  }

  let eps_obj = max(0.0018, max(length(dOdx), length(dOdy)) * 0.65);
  let k0 = vec3f( 1.0, -1.0, -1.0);
  let k1 = vec3f(-1.0, -1.0,  1.0);
  let k2 = vec3f(-1.0,  1.0, -1.0);
  let k3 = vec3f( 1.0,  1.0,  1.0);

  // Scratches are fine indented grooves (-scratch).
  let h0 = -lego_abs_scratch_eval(p + k0 * (eps_obj * s), px);
  let h1 = -lego_abs_scratch_eval(p + k1 * (eps_obj * s), px);
  let h2 = -lego_abs_scratch_eval(p + k2 * (eps_obj * s), px);
  let h3 = -lego_abs_scratch_eval(p + k3 * (eps_obj * s), px);

  let grad_obj = (k0 * h0 + k1 * h1 + k2 * h2 + k3 * h3) / (4.0 * eps_obj);
  let dHdx = dot(grad_obj, dOdx);
  let dHdy = dot(grad_obj, dOdy);

  let r1 = cross(dWdy, n);
  let r2 = cross(n, dWdx);
  let det = dot(dWdx, r1);
  if (abs(det) <= 1e-16) {
    return n;
  }

  var grad_world = (r1 * dHdx + r2 * dHdy) / det;
  grad_world = grad_world - n * dot(grad_world, n);
  let gLen = length(grad_world);
  let maxSlope = 0.16;
  grad_world = grad_world * (min(gLen, maxSlope) / max(gLen, 1e-6));
  let bump = mask * 0.012;
  return normalize(n - grad_world * bump);
}
