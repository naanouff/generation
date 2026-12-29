/**
 * Shared path-trace traversal, sampling and shading helpers.
 * Included after bindings and constants in path_trace.compute.wgsl.
 * Bindings, overrides and firefly caps stay in the including shader.
 */

fn get_triangle_count() -> u32 { return pathTracerParams[12]; }

fn get_triangle_positions(i: u32) -> mat3x3<f32> {
    let base = i * FLOATS_PER_TRIANGLE;
    return mat3x3<f32>(
        vec3<f32>(triangles[base], triangles[base+1u], triangles[base+2u]),
        vec3<f32>(triangles[base+3u], triangles[base+4u], triangles[base+5u]),
        vec3<f32>(triangles[base+6u], triangles[base+7u], triangles[base+8u])
    );
}

fn get_triangle_normals(i: u32) -> mat3x3<f32> {
    let base = i * FLOATS_PER_TRIANGLE + 9u;
    return mat3x3<f32>(
        vec3<f32>(triangles[base], triangles[base+1u], triangles[base+2u]),
        vec3<f32>(triangles[base+3u], triangles[base+4u], triangles[base+5u]),
        vec3<f32>(triangles[base+6u], triangles[base+7u], triangles[base+8u])
    );
}

fn get_triangle_tangents(i: u32) -> mat3x3<f32> {
    let base = i * FLOATS_PER_TRIANGLE + 18u;
    return mat3x3<f32>(
        vec3<f32>(triangles[base], triangles[base+1u], triangles[base+2u]),
        vec3<f32>(triangles[base+3u], triangles[base+4u], triangles[base+5u]),
        vec3<f32>(triangles[base+6u], triangles[base+7u], triangles[base+8u])
    );
}

fn get_triangle_bitangents(i: u32) -> mat3x3<f32> {
    let base = i * FLOATS_PER_TRIANGLE + 27u;
    return mat3x3<f32>(
        vec3<f32>(triangles[base], triangles[base+1u], triangles[base+2u]),
        vec3<f32>(triangles[base+3u], triangles[base+4u], triangles[base+5u]),
        vec3<f32>(triangles[base+6u], triangles[base+7u], triangles[base+8u])
    );
}

fn get_triangle_uvs(i: u32) -> mat3x2<f32> {
    let b = i * FLOATS_PER_TRIANGLE + 36u;
    return mat3x2<f32>(
        vec2<f32>(triangles[b], triangles[b+1u]),
        vec2<f32>(triangles[b+2u], triangles[b+3u]),
        vec2<f32>(triangles[b+4u], triangles[b+5u])
    );
}

fn get_triangle_uvs1(i: u32) -> mat3x2<f32> {
    let b = i * FLOATS_PER_TRIANGLE + 42u;
    return mat3x2<f32>(
        vec2<f32>(triangles[b], triangles[b+1u]),
        vec2<f32>(triangles[b+2u], triangles[b+3u]),
        vec2<f32>(triangles[b+4u], triangles[b+5u])
    );
}

fn get_triangle_base_color(i: u32) -> vec3<f32> {
    let base = i * FLOATS_PER_TRIANGLE + 48u;
    return vec3<f32>(triangles[base], triangles[base+1u], triangles[base+2u]);
}

fn get_triangle_metallic(i: u32) -> f32 {
    return triangles[i * FLOATS_PER_TRIANGLE + 51u];
}

fn get_triangle_roughness(i: u32) -> f32 {
    return triangles[i * FLOATS_PER_TRIANGLE + 52u];
}

fn get_triangle_emissive(i: u32) -> vec3<f32> {
    let base = i * FLOATS_PER_TRIANGLE + 53u;
    return vec3<f32>(triangles[base], triangles[base+1u], triangles[base+2u]);
}

fn get_triangle_material_index(i: u32) -> u32 {
    let mi = u32(triangles[i * FLOATS_PER_TRIANGLE + 56u]);
    return select(0u, mi, mi < arrayLength(&pathTracerMaterials));
}

fn material_tex_slot(mat: PathTracerMaterial) -> u32 {
    return u32(mat.header.x);
}

/** Single-winding Möller–Trumbore; `abs(a)` rejects parallel rays only (not backfaces). */
fn ray_triangle_hit_bary_once(ro: vec3<f32>, rd: vec3<f32>, p0: vec3<f32>, p1: vec3<f32>, p2: vec3<f32>) -> vec4<f32> {
    let e1 = p1 - p0;
    let e2 = p2 - p0;
    let h = cross(rd, e2);
    let a = dot(e1, h);
    let eps = 1e-7;
    if (abs(a) < eps) { return vec4<f32>(-1.0, 0.0, 0.0, 0.0); }
    let f = 1.0 / a;
    let s = ro - p0;
    let u = f * dot(s, h);
    if (u < 0.0 || u > 1.0) { return vec4<f32>(-1.0, 0.0, 0.0, 0.0); }
    let q = cross(s, e1);
    let v = f * dot(rd, q);
    if (v < 0.0 || u + v > 1.0) { return vec4<f32>(-1.0, 0.0, 0.0, 0.0); }
    let t = f * dot(e2, q);
    if (t <= 1e-7) { return vec4<f32>(-1.0, 0.0, 0.0, 0.0); }
    return vec4<f32>(t, u, v, 0.0);
}

/**
 * Double-sided hit. `ray_triangle_hit_bary_once` already accepts both windings:
 * it rejects only parallel rays (`abs(a) < eps`), so a second test with swapped
 * vertices does not recover extra hits and doubles the cost of every miss.
 * Barycentrics stay in the (p0, p1, p2) convention used for normals and UVs.
 */
fn ray_triangle_hit_bary(ro: vec3<f32>, rd: vec3<f32>, p0: vec3<f32>, p1: vec3<f32>, p2: vec3<f32>) -> vec4<f32> {
    return ray_triangle_hit_bary_once(ro, rd, p0, p1, p2);
}

fn aabb_ray_interval(ro: vec3<f32>, rd: vec3<f32>, bmin: vec3<f32>, bmax: vec3<f32>) -> vec2<f32> {
    var t0 = -1e30;
    var t1 = 1e30;
    let ox = ro.x;
    let oy = ro.y;
    let oz = ro.z;
    let dx = rd.x;
    let dy = rd.y;
    let dz = rd.z;
    var invD = 1.0 / dx;
    var tNear = (bmin.x - ox) * invD;
    var tFar = (bmax.x - ox) * invD;
    if (tNear > tFar) { let tmp = tNear; tNear = tFar; tFar = tmp; }
    t0 = max(t0, tNear);
    t1 = min(t1, tFar);
    invD = 1.0 / dy;
    tNear = (bmin.y - oy) * invD;
    tFar = (bmax.y - oy) * invD;
    if (tNear > tFar) { let tmp = tNear; tNear = tFar; tFar = tmp; }
    t0 = max(t0, tNear);
    t1 = min(t1, tFar);
    invD = 1.0 / dz;
    tNear = (bmin.z - oz) * invD;
    tFar = (bmax.z - oz) * invD;
    if (tNear > tFar) { let tmp = tNear; tNear = tFar; tFar = tmp; }
    t0 = max(t0, tNear);
    t1 = min(t1, tFar);
    return vec2<f32>(t0, t1);
}

/**
 * Slab interval overlaps [0, tLimit]. A missed box has entry > exit; without that test only boxes
 * beyond the current hit are culled, which degrades traversal to a near-linear scan before the first hit.
 */
fn aabb_interval_hit(iv: vec2<f32>, tLimit: f32) -> bool {
    return iv.x <= iv.y && iv.y >= 0.0 && iv.x <= tLimit;
}

fn sample_albedo_tex(slot: u32, uv: vec2<f32>) -> vec4<f32> {
    return textureSampleLevel(tAlbedo, pathTracerSampler, uv, i32(slot), 0.0);
}

fn sample_albedo(slot: u32, uv: vec2<f32>) -> vec3<f32> {
    return sample_albedo_tex(slot, uv).rgb;
}

/**
 * Self-intersection bias. A fixed 0.002 skips watch hands and dial decals, which sit
 * a fraction of a millimetre under the crystal.
 */
fn surface_bias(refDist: f32) -> f32 {
    return clamp(refDist * 1.0e-4, 1.0e-6, 1.0e-3);
}

/**
 * 0 = skip the hit, 1 = shade it. MASK is binary; BLEND is coverage (texture alpha × opacity).
 * Dielectrics ignore this: transmission already decides reflect vs refract.
 */
fn surface_coverage(mat: PathTracerMaterial, slot: u32, bu: f32, bv: f32, uvs: mat3x2<f32>) -> f32 {
    let mode = mat.header.w;
    if (mode == 0.0 || mat.transmission.x > 0.001) { return 1.0; }
    var a = mat.transmission.y;
    if (slot < MAX_MAT_TEX_SLOTS && slot != MAT_SLOT_NONE) {
        let flags = pathTracerTexSlotFlags[slot];
        if ((flags & 1u) != 0u) {
            let w0 = 1.0 - bu - bv;
            let uv = uvs[0] * w0 + uvs[1] * bu + uvs[2] * bv;
            a = a * sample_albedo_tex(slot, uv).a;
        }
    }
    if (mode > 0.0) {
        return select(0.0, 1.0, a >= mode);
    }
    return clamp(a, 0.0, 1.0);
}

fn sample_normal_map(slot: u32, uv: vec2<f32>) -> vec3<f32> {
    return textureSampleLevel(tNormal, pathTracerSampler, uv, i32(slot), 0.0).rgb;
}

fn sample_emissive_tex(slot: u32, uv: vec2<f32>) -> vec3<f32> {
    return textureSampleLevel(tEmissive, pathTracerSampler, uv, i32(slot), 0.0).rgb;
}

fn sample_orm(slot: u32, uv: vec2<f32>) -> vec2<f32> {
    let c = textureSampleLevel(tOrm, pathTracerSampler, uv, i32(slot), 0.0);
    return vec2<f32>(c.g, c.b);
}

fn mat_normal_scale(slot: u32) -> f32 {
    if (slot >= MAX_MAT_TEX_SLOTS || slot == MAT_SLOT_NONE) { return 1.0; }
    return max(pathTracerMatFactors[slot], 0.0);
}

fn eval_surface_albedo(
    slot: u32,
    bu: f32,
    bv: f32,
    uvs: mat3x2<f32>,
    baseF: vec3<f32>
) -> vec3<f32> {
    let w0 = 1.0 - bu - bv;
    let uv = uvs[0] * w0 + uvs[1] * bu + uvs[2] * bv;
    var base = baseF;
    if (slot < MAX_MAT_TEX_SLOTS && slot != MAT_SLOT_NONE) {
        let flags = pathTracerTexSlotFlags[slot];
        if ((flags & 1u) != 0u) {
            base = base * sample_albedo(slot, uv);
        }
    }
    return base;
}

fn emissive_intensity_scale() -> f32 {
    return max(1.0 + bitcast<f32>(pathTracerParams[22]), 0.0);
}

fn emissive_bounce_scale() -> f32 {
    return max(1.0 + bitcast<f32>(pathTracerParams[23]), 0.0);
}

fn eval_surface_emissive(
    slot: u32,
    bu: f32,
    bv: f32,
    uvs: mat3x2<f32>,
    uvs1: mat3x2<f32>,
    baseEmit: vec3<f32>
) -> vec3<f32> {
    let w0 = 1.0 - bu - bv;
    let uv0 = uvs[0] * w0 + uvs[1] * bu + uvs[2] * bv;
    let uv1 = uvs1[0] * w0 + uvs1[1] * bu + uvs1[2] * bv;
    var e = baseEmit;
    if (slot < MAX_MAT_TEX_SLOTS && slot != MAT_SLOT_NONE) {
        let flags = pathTracerTexSlotFlags[slot];
        if ((flags & 8u) != 0u) {
            let uvEmis = select(uv0, uv1, (flags & TEX_FLAG_EMISSIVE_UV1) != 0u);
            e = e * sample_emissive_tex(slot, uvEmis);
        }
    }
    return max(e, vec3<f32>(0.0)) * emissive_intensity_scale();
}

fn eval_surface_scalar(slot: u32, bu: f32, bv: f32, uvs: mat3x2<f32>, uvs1: mat3x2<f32>, metF: f32, roughF: f32) -> vec2<f32> {
    let w0 = 1.0 - bu - bv;
    let uv0 = uvs[0] * w0 + uvs[1] * bu + uvs[2] * bv;
    let uv1 = uvs1[0] * w0 + uvs1[1] * bu + uvs1[2] * bv;
    var met = metF;
    var rough = roughF;
    if (slot < MAX_MAT_TEX_SLOTS && slot != MAT_SLOT_NONE) {
        let flags = pathTracerTexSlotFlags[slot];
        if ((flags & 2u) != 0u) {
            let uvOrm = select(uv0, uv1, (flags & TEX_FLAG_ORM_UV1) != 0u);
            let orm = sample_orm(slot, uvOrm);
            rough = rough * orm.x;
            met = met * orm.y;
        }
    }
    return vec2<f32>(clamp(met, 0.0, 1.0), clamp(rough, 0.0, 1.0));
}

/** Per-path contribution luminance cap: glossy BRDF × sun spikes become fireflies once denoised. */
fn firefly_clamp_contrib(c: vec3<f32>, cap: f32) -> vec3<f32> {
    let lum = dot(c, vec3<f32>(0.2126, 0.7152, 0.0722));
    if (lum <= cap) { return c; }
    return c * (cap / max(lum, 1e-5));
}

fn build_shading_normal(
    matSlot: u32,
    bu: f32,
    bv: f32,
    uvs: mat3x2<f32>,
    N_geom: vec3<f32>,
    T_interp: vec3<f32>,
    B_interp: vec3<f32>
) -> vec3<f32> {
    let N_geo = normalize(N_geom);
    var T_i = T_interp;
    if (length(T_i) < 1e-20) {
        if (abs(N_geo.y) < 0.999) {
            T_i = cross(N_geo, vec3<f32>(0.0, 1.0, 0.0));
        } else {
            T_i = cross(N_geo, vec3<f32>(1.0, 0.0, 0.0));
        }
    }
    T_i = normalize(T_i);
    var B_i = B_interp;
    if (length(B_i) < 1e-20) {
        B_i = cross(N_geo, T_i);
    } else {
        B_i = normalize(B_i);
    }
    var T = T_i - dot(T_i, N_geo) * N_geo;
    if (length(T) < 1e-5) {
        if (abs(N_geo.y) < 0.999) {
            T = normalize(cross(N_geo, vec3<f32>(0.0, 1.0, 0.0)));
        } else {
            T = normalize(cross(N_geo, vec3<f32>(1.0, 0.0, 0.0)));
        }
    } else {
        T = normalize(T);
    }
    let handedness = select(-1.0, 1.0, dot(cross(N_geo, T), B_i) >= 0.0);
    let B = normalize(cross(N_geo, T)) * handedness;
    if (matSlot < MAX_MAT_TEX_SLOTS && matSlot != MAT_SLOT_NONE) {
        let flags = pathTracerTexSlotFlags[matSlot];
        if ((flags & 4u) != 0u) {
            let w0 = 1.0 - bu - bv;
            let uv = uvs[0] * w0 + uvs[1] * bu + uvs[2] * bv;
            let nm = sample_normal_map(matSlot, uv);
            var tn = nm * 2.0 - 1.0;
            let ns = mat_normal_scale(matSlot);
            tn = vec3<f32>(tn.x * ns, tn.y * ns, tn.z);
            tn = normalize(tn);
            return normalize(T * tn.x + B * tn.y + N_geo * tn.z);
        }
    }
    return N_geo;
}

fn pcg_hash(input: u32) -> u32 {
    var state = input * 747796405u + 2891336453u;
    let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

/** R2 quasirandom (Roberts 2018) — plastic constant bases. */
const R2_A1: f32 = 0.75487766624669276;
const R2_A2: f32 = 0.5698402909980532;

fn r2_sample(n: u32) -> vec2<f32> {
    return fract(vec2<f32>(f32(n) * R2_A1, f32(n) * R2_A2));
}

/** Per-pixel Cranley–Patterson offset (hash; blue-noise texture optional later). */
fn cranley_patterson_offset(pixel: vec2<u32>) -> vec2<f32> {
    let h0 = pcg_hash(pixel.x ^ (pixel.y * 747796405u));
    let h1 = pcg_hash(h0 ^ 0x9e3779b9u);
    return vec2<f32>(f32(h0), f32(h1)) * (1.0 / 4294967296.0);
}

/** Phase 4: R2 + Cranley–Patterson (replaces white-noise pcg for camera / BSDF / light). */
fn rand2(pixel: vec2<u32>, seed: u32) -> vec2<f32> {
    return fract(r2_sample(seed) + cranley_patterson_offset(pixel));
}

fn cosine_sample_hemisphere(N: vec3<f32>, pixel: vec2<u32>, bounce: u32, seed: u32) -> vec3<f32> {
    let r = rand2(pixel, seed * 17u + bounce * 31u + 7u);
    let phi = 2.0 * PI * r.x;
    let cosTheta = sqrt(r.y);
    let sinTheta = sqrt(1.0 - r.y);
    var tangent: vec3<f32>;
    if (abs(N.y) < 0.999) {
        tangent = normalize(cross(N, vec3<f32>(0.0, 1.0, 0.0)));
    } else {
        tangent = normalize(cross(N, vec3<f32>(1.0, 0.0, 0.0)));
    }
    let bitangent = cross(N, tangent);
    return normalize(tangent * cos(phi) * sinTheta + bitangent * sin(phi) * sinTheta + N * cosTheta);
}

fn sample_cone_around(axis: vec3<f32>, halfAngle: f32, pixel: vec2<u32>, seed: u32) -> vec3<f32> {
    let r = rand2(pixel, seed);
    let phi = 2.0 * PI * r.x;
    let cosTheta = 1.0 - r.y * (1.0 - cos(halfAngle));
    let sinTheta = sqrt(1.0 - cosTheta * cosTheta);
    var tangent: vec3<f32>;
    if (abs(axis.y) < 0.999) {
        tangent = normalize(cross(axis, vec3<f32>(0.0, 1.0, 0.0)));
    } else {
        tangent = normalize(cross(axis, vec3<f32>(1.0, 0.0, 0.0)));
    }
    let bitangent = cross(axis, tangent);
    return normalize(tangent * cos(phi) * sinTheta + bitangent * sin(phi) * sinTheta + axis * cosTheta);
}

/** HDR cubemap can carry very high radiance; scale down to reduce fireflies vs. analytic sky. */
fn env_sample(rd: vec3<f32>, iblIntensity: f32) -> vec3<f32> {
    return textureSampleLevel(envCubemap, pathTracerSampler, rd, 0.0).rgb * iblIntensity;
}

// Equirect layers in `pathTracerEnv` (layout: pathTracerEnvMap.ts). Cubemap stays the fallback.
const ENV_W = 512u;
const ENV_H = 256u;
const ENV_RADIANCE = 128u;
const ENV_MARGINAL = 1048704u;
const ENV_CONDITIONAL = 1049216u;

fn env_layer_count() -> u32 {
    return u32(max(pathTracerEnv[0], 0.0));
}

fn rot_x(d: vec3<f32>, a: f32) -> vec3<f32> {
    let c = cos(a);
    let s = sin(a);
    return vec3<f32>(d.x, c * d.y - s * d.z, s * d.y + c * d.z);
}

fn rot_y(d: vec3<f32>, a: f32) -> vec3<f32> {
    let c = cos(a);
    let s = sin(a);
    return vec3<f32>(c * d.x + s * d.z, d.y, -s * d.x + c * d.z);
}

fn rot_z(d: vec3<f32>, a: f32) -> vec3<f32> {
    let c = cos(a);
    let s = sin(a);
    return vec3<f32>(c * d.x - s * d.y, s * d.x + c * d.y, d.z);
}

/** `R = Ry · Rx · Rz`; sampling the map uses `Rᵀ · worldDir`. */
fn env_to_map(dir: vec3<f32>, layer: u32) -> vec3<f32> {
    let b = 16u + layer * 4u;
    return rot_z(rot_x(rot_y(dir, -pathTracerEnv[b + 1u]), -pathTracerEnv[b]), -pathTracerEnv[b + 2u]);
}

fn env_to_world(dir: vec3<f32>, layer: u32) -> vec3<f32> {
    let b = 16u + layer * 4u;
    return rot_y(rot_x(rot_z(dir, pathTracerEnv[b + 2u]), pathTracerEnv[b]), pathTracerEnv[b + 1u]);
}

fn env_wrap_x(x: i32) -> u32 {
    let w = i32(ENV_W);
    return u32((x % w + w) % w);
}

fn env_texel(layer: u32, x: u32, y: u32) -> vec4<f32> {
    let i = ENV_RADIANCE + (((layer * ENV_H + y) * ENV_W + x) * 4u);
    return vec4<f32>(pathTracerEnv[i], pathTracerEnv[i + 1u], pathTracerEnv[i + 2u], pathTracerEnv[i + 3u]);
}

fn env_equirect(layer: u32, worldDir: vec3<f32>) -> vec3<f32> {
    let d = env_to_map(worldDir, layer);
    let u = fract(0.5 + atan2(d.z, d.x) / (2.0 * PI));
    let v = clamp(acos(clamp(d.y, -1.0, 1.0)) / PI, 0.0, 0.9999);
    let fx = u * f32(ENV_W) - 0.5;
    let fy = v * f32(ENV_H) - 0.5;
    let x0 = i32(floor(fx));
    let y0 = i32(floor(fy));
    let tx = fract(fx);
    let ty = fract(fy);
    let yA = u32(clamp(y0, 0, i32(ENV_H) - 1));
    let yB = u32(clamp(y0 + 1, 0, i32(ENV_H) - 1));
    let c00 = env_texel(layer, env_wrap_x(x0), yA);
    let c10 = env_texel(layer, env_wrap_x(x0 + 1), yA);
    let c01 = env_texel(layer, env_wrap_x(x0), yB);
    let c11 = env_texel(layer, env_wrap_x(x0 + 1), yB);
    let row0 = mix(c00, c10, tx);
    let row1 = mix(c01, c11, tx);
    return mix(row0, row1, ty).rgb;
}

fn env_pdf_pixel(layer: u32, x: u32, y: u32) -> f32 {
    let lum = env_texel(layer, x, y).a;
    let sumW = pathTracerEnv[4u + layer];
    if (sumW <= 0.0 || lum <= 0.0) { return 0.0; }
    return lum * f32(ENV_W * ENV_H) / (sumW * 2.0 * PI * PI);
}

fn env_pdf(layer: u32, worldDir: vec3<f32>) -> f32 {
    if (layer >= env_layer_count()) { return 0.0; }
    let d = env_to_map(worldDir, layer);
    let u = fract(0.5 + atan2(d.z, d.x) / (2.0 * PI));
    let v = clamp(acos(clamp(d.y, -1.0, 1.0)) / PI, 0.0, 0.9999);
    let x = min(u32(u * f32(ENV_W)), ENV_W - 1u);
    let y = min(u32(v * f32(ENV_H)), ENV_H - 1u);
    return env_pdf_pixel(layer, x, y);
}

fn env_cdf_find(base: u32, n: u32, u: f32) -> u32 {
    var lo = 0u;
    var hi = n;
    loop {
        if (lo >= hi) { break; }
        let mid = (lo + hi) >> 1u;
        if (pathTracerEnv[base + mid] < u) {
            lo = mid + 1u;
        } else {
            hi = mid;
        }
    }
    return min(lo, n - 1u);
}

struct EnvSample {
    dir: vec3<f32>,
    pdf: f32,
}

fn sample_env(layer: u32, u: f32, v: f32) -> EnvSample {
    let y = env_cdf_find(ENV_MARGINAL + layer * ENV_H, ENV_H, clamp(u, 0.0, 0.9999));
    let x = env_cdf_find(ENV_CONDITIONAL + (layer * ENV_H + y) * ENV_W, ENV_W, clamp(v, 0.0, 0.9999));
    let theta = (f32(y) + 0.5) / f32(ENV_H) * PI;
    let phi = ((f32(x) + 0.5) / f32(ENV_W) - 0.5) * 2.0 * PI;
    let st = sin(theta);
    let mapDir = vec3<f32>(st * cos(phi), cos(theta), st * sin(phi));
    var s: EnvSample;
    s.dir = normalize(env_to_world(mapDir, layer));
    s.pdf = env_pdf_pixel(layer, x, y);
    return s;
}

fn softbox_weight(cosAxis: f32, phi: f32, halfAngle: f32, sides: f32, falloff: f32) -> f32 {
    let dist = acos(clamp(cosAxis, -1.0, 1.0));
    var radius = halfAngle;
    if (sides >= 3.0) {
        let sector = 2.0 * PI / sides;
        let wrapped = fract(phi / sector);
        let a = abs(wrapped - 0.5) * sector;
        radius = halfAngle * cos(PI / sides) / max(cos(a), 1e-3);
    }
    let inner = radius * (1.0 - clamp(falloff, 0.0, 1.0));
    if (dist >= radius) { return 0.0; }
    if (dist <= inner) { return 1.0; }
    let t = (radius - dist) / max(radius - inner, 1e-4);
    return t * t * (3.0 - 2.0 * t);
}

/** Radiance along `worldDir` for the softboxes linked to `layer`. Not the cone integral. */
fn softbox_emission(layer: u32, worldDir: vec3<f32>) -> vec3<f32> {
    var sum = vec3<f32>(0.0);
    let softCount = min(u32(pathTracerEnv[3u]), 4u);
    let D = normalize(worldDir);
    for (var si = 0u; si < softCount; si++) {
        let sb = 32u + si * 12u;
        if (pathTracerEnv[sb + 11u] < 0.5) { continue; }
        if (u32(pathTracerEnv[sb + 10u] + 0.5) != layer) { continue; }
        let axis = normalize(vec3<f32>(pathTracerEnv[sb], pathTracerEnv[sb + 1u], pathTracerEnv[sb + 2u]));
        let halfAngle = pathTracerEnv[sb + 7u];
        if (halfAngle <= 0.0) { continue; }
        let cosAxis = dot(D, axis);
        let basisT = select(
            normalize(cross(axis, vec3<f32>(0.0, 1.0, 0.0))),
            normalize(cross(axis, vec3<f32>(1.0, 0.0, 0.0))),
            abs(axis.y) >= 0.999
        );
        let basisB = cross(axis, basisT);
        let phi = atan2(dot(D, basisB), dot(D, basisT));
        let mask = softbox_weight(cosAxis, phi, halfAngle, pathTracerEnv[sb + 8u], pathTracerEnv[sb + 9u]);
        if (mask <= 0.0) { continue; }
        sum += pathTracerEnv[sb + 3u]
            * vec3<f32>(pathTracerEnv[sb + 4u], pathTracerEnv[sb + 5u], pathTracerEnv[sb + 6u])
            * mask;
    }
    return sum;
}

fn trace_closest_linear(ro: vec3<f32>, rd: vec3<f32>, count: u32) -> vec4<f32> {
    var hitDist = 1e10;
    var hitBu = 0.0;
    var hitBv = 0.0;
    var hitTri = 0u;
    for (var i = 0u; i < count; i++) {
        let pos = get_triangle_positions(i);
        let hb = ray_triangle_hit_bary(ro, rd, pos[0], pos[1], pos[2]);
        if (hb.x > 0.0 && hb.x < hitDist) {
            hitDist = hb.x;
            hitBu = hb.y;
            hitBv = hb.z;
            hitTri = i;
        }
    }
    if (hitDist >= 1e9) { return vec4<f32>(-1.0, 0.0, 0.0, 0.0); }
    return vec4<f32>(hitDist, hitBu, hitBv, f32(hitTri));
}

fn bvh_is_tri_leaf(left: u32) -> bool {
    return (left & BVH_TRI_LEAF_BIT) != 0u && left != BVH_INSTANCE_LEAF;
}

/** Push the farther child first so the nearer one is visited next. Skip a child whose entry is past `tLimit`. */
fn bvh_push_ordered(
    stack: ptr<function, array<u32, 64>>,
    sp: ptr<function, u32>,
    left: u32,
    right: u32,
    ro: vec3<f32>,
    rd: vec3<f32>,
    tLimit: f32,
    nodeCount: u32,
) {
    var pushL = false;
    var pushR = false;
    var tL = 0.0;
    var tR = 0.0;
    if (left < nodeCount) {
        let n = pathTracerBvhNodes[left];
        let iv = aabb_ray_interval(ro, rd, n.bmin, n.bmax);
        if (aabb_interval_hit(iv, tLimit)) {
            pushL = true;
            tL = iv.x;
        }
    }
    if (right < nodeCount) {
        let n = pathTracerBvhNodes[right];
        let iv = aabb_ray_interval(ro, rd, n.bmin, n.bmax);
        if (aabb_interval_hit(iv, tLimit)) {
            pushR = true;
            tR = iv.x;
        }
    }
    if (pushL && pushR) {
        let near = select(right, left, tL <= tR);
        let far = select(left, right, tL <= tR);
        if (*sp < 63u) {
            (*stack)[*sp] = far;
            *sp = *sp + 1u;
            (*stack)[*sp] = near;
            *sp = *sp + 1u;
        } else if (*sp < 64u) {
            (*stack)[*sp] = near;
            *sp = *sp + 1u;
        }
    } else if (pushL && *sp < 64u) {
        (*stack)[*sp] = left;
        *sp = *sp + 1u;
    } else if (pushR && *sp < 64u) {
        (*stack)[*sp] = right;
        *sp = *sp + 1u;
    }
}

/** Any hit along [minT, maxT] (shadow / short-range AO). Uses same BVH as closest-hit. */
fn trace_any_hit_bvh(
    ro: vec3<f32>,
    rd: vec3<f32>,
    count: u32,
    root: u32,
    nodeCount: u32,
    minT: f32,
    maxT: f32,
) -> bool {
    var stack: array<u32, 64>;
    var sp = 1u;
    stack[0] = root;
    loop {
        if (sp == 0u) { break; }
        sp -= 1u;
        let ni = stack[sp];
        if (ni >= nodeCount) { continue; }
        let node = pathTracerBvhNodes[ni];
        let iv = aabb_ray_interval(ro, rd, node.bmin, node.bmax);
        let tEnter = max(iv.x, minT);
        let tExit = min(iv.y, maxT);
        if (tEnter > tExit) { continue; }
        if (bvh_is_tri_leaf(node.left)) {
            let ntris = node.left & 0x7fffffffu;
            let base = node.right;
            for (var k = 0u; k < ntris; k++) {
                let ti = base + k;
                if (ti >= count) { break; }
                let pos = get_triangle_positions(ti);
                let hb = ray_triangle_hit_bary(ro, rd, pos[0], pos[1], pos[2]);
                if (hb.x > minT && hb.x < maxT) { return true; }
            }
        } else if (node.left != BVH_INSTANCE_LEAF) {
            bvh_push_ordered(&stack, &sp, node.left, node.right, ro, rd, maxT, nodeCount);
        }
    }
    return false;
}

/** Closest hit closer than `tMax` (parametric t; preserved by the TLAS object-space transform). */
fn trace_closest_bvh(ro: vec3<f32>, rd: vec3<f32>, count: u32, root: u32, nodeCount: u32, tMax: f32) -> vec4<f32> {
    var hitDist = tMax;
    var hitBu = 0.0;
    var hitBv = 0.0;
    var hitTri = 0u;
    var stack: array<u32, 64>;
    var sp = 0u;
    stack[0] = root;
    sp = 1u;
    loop {
        if (sp == 0u) { break; }
        sp -= 1u;
        let ni = stack[sp];
        if (ni >= nodeCount) { continue; }
        let node = pathTracerBvhNodes[ni];
        let iv = aabb_ray_interval(ro, rd, node.bmin, node.bmax);
        if (!aabb_interval_hit(iv, hitDist)) { continue; }
        if (bvh_is_tri_leaf(node.left)) {
            let ntris = node.left & 0x7fffffffu;
            let base = node.right;
            for (var k = 0u; k < ntris; k++) {
                let ti = base + k;
                if (ti >= count) { break; }
                let pos = get_triangle_positions(ti);
                let hb = ray_triangle_hit_bary(ro, rd, pos[0], pos[1], pos[2]);
                if (hb.x > 0.0 && hb.x < hitDist) {
                    hitDist = hb.x;
                    hitBu = hb.y;
                    hitBv = hb.z;
                    hitTri = ti;
                }
            }
        } else if (node.left != BVH_INSTANCE_LEAF) {
            bvh_push_ordered(&stack, &sp, node.left, node.right, ro, rd, hitDist, nodeCount);
        }
    }
    if (hitDist >= tMax) { return vec4<f32>(-1.0, 0.0, 0.0, 0.0); }
    return vec4<f32>(hitDist, hitBu, hitBv, f32(hitTri));
}

fn transform_dir_mat4(m: mat4x4<f32>, d: vec3<f32>) -> vec3<f32> {
    return (m * vec4<f32>(d, 0.0)).xyz;
}

fn transform_pos_mat4(m: mat4x4<f32>, p: vec3<f32>) -> vec3<f32> {
    return (m * vec4<f32>(p, 1.0)).xyz;
}

/** Normal: (M^{-1})^T * n with M = worldFromObject → transpose(objectFromWorld_3x3) * n. */
fn transform_normal_object_to_world(objectFromWorld: mat4x4<f32>, n: vec3<f32>) -> vec3<f32> {
    let m = mat3x3<f32>(
        objectFromWorld[0].xyz,
        objectFromWorld[1].xyz,
        objectFromWorld[2].xyz
    );
    return normalize(transpose(m) * n);
}

fn get_instance_count() -> u32 { return pathTracerParams[14]; }

/** Closest hit through TLAS → BLAS (object-space triangles). Sets {@link hit_instance_index}. */
fn trace_closest_tlas(ro: vec3<f32>, rd: vec3<f32>, tlasRoot: u32, nodeCount: u32, instanceCount: u32) -> vec4<f32> {
    var hitDist = 1e10;
    var hitBu = 0.0;
    var hitBv = 0.0;
    var hitTri = 0u;
    var hitInst = 0u;
    var stack: array<u32, 64>;
    var sp = 1u;
    stack[0] = tlasRoot;
    loop {
        if (sp == 0u) { break; }
        sp -= 1u;
        let ni = stack[sp];
        if (ni >= nodeCount) { continue; }
        let node = pathTracerBvhNodes[ni];
        let iv = aabb_ray_interval(ro, rd, node.bmin, node.bmax);
        if (!aabb_interval_hit(iv, hitDist)) { continue; }
        if (node.left == BVH_INSTANCE_LEAF) {
            let ii = node.right;
            if (ii >= instanceCount) { continue; }
            let inst = pathTracerInstances[ii];
            let ro_o = transform_pos_mat4(inst.objectFromWorld, ro);
            let rd_o = transform_dir_mat4(inst.objectFromWorld, rd);
            let local = trace_closest_bvh(ro_o, rd_o, inst.triBase + inst.triCount, inst.blasRoot, nodeCount, hitDist);
            // Restrict leaf triangles to this instance range inside BLAS by rejecting out-of-range in loop below.
            // trace_closest_bvh already uses absolute tri indices (packed with triBase).
            if (local.x > 0.0 && local.x < hitDist) {
                let ti = u32(local.w);
                if (ti >= inst.triBase && ti < inst.triBase + inst.triCount) {
                    hitDist = local.x;
                    hitBu = local.y;
                    hitBv = local.z;
                    hitTri = ti;
                    hitInst = ii;
                }
            }
        } else if ((node.left & BVH_TRI_LEAF_BIT) == 0u) {
            bvh_push_ordered(&stack, &sp, node.left, node.right, ro, rd, hitDist, nodeCount);
        }
    }
    if (hitDist >= 1e9) { return vec4<f32>(-1.0, 0.0, 0.0, 0.0); }
    hit_instance_index = hitInst;
    return vec4<f32>(hitDist, hitBu, hitBv, f32(hitTri));
}

fn trace_any_hit_tlas(
    ro: vec3<f32>,
    rd: vec3<f32>,
    tlasRoot: u32,
    nodeCount: u32,
    instanceCount: u32,
    minT: f32,
    maxT: f32,
) -> bool {
    var stack: array<u32, 64>;
    var sp = 1u;
    stack[0] = tlasRoot;
    loop {
        if (sp == 0u) { break; }
        sp -= 1u;
        let ni = stack[sp];
        if (ni >= nodeCount) { continue; }
        let node = pathTracerBvhNodes[ni];
        let iv = aabb_ray_interval(ro, rd, node.bmin, node.bmax);
        let tEnter = max(iv.x, minT);
        let tExit = min(iv.y, maxT);
        if (tEnter > tExit) { continue; }
        if (node.left == BVH_INSTANCE_LEAF) {
            let ii = node.right;
            if (ii >= instanceCount) { continue; }
            let inst = pathTracerInstances[ii];
            let ro_o = transform_pos_mat4(inst.objectFromWorld, ro);
            let rd_o = transform_dir_mat4(inst.objectFromWorld, rd);
            if (trace_any_hit_bvh(ro_o, rd_o, inst.triBase + inst.triCount, inst.blasRoot, nodeCount, minT, maxT)) {
                return true;
            }
        } else if ((node.left & BVH_TRI_LEAF_BIT) == 0u) {
            bvh_push_ordered(&stack, &sp, node.left, node.right, ro, rd, maxT, nodeCount);
        }
    }
    return false;
}

fn trace_shadow_ray_linear(origin: vec3<f32>, L: vec3<f32>, count: u32) -> bool {
    let minT = 0.001;
    let maxT = 1e20;
    for (var i = 0u; i < count; i++) {
        let pos = get_triangle_positions(i);
        let hit = ray_triangle_hit_bary(origin, L, pos[0], pos[1], pos[2]);
        if (hit.x > minT && hit.x < maxT) { return true; }
    }
    return false;
}

fn trace_shadow_ray_smart(
    origin: vec3<f32>,
    L: vec3<f32>,
    count: u32,
    use_bvh: bool,
    root: u32,
    nodeCount: u32,
) -> bool {
    let minT = 0.001;
    let maxT = 1e20;
    let use_tlas = (pathTracerParams[9] & FLAG_USE_TLAS) != 0u;
    let instanceCount = get_instance_count();
    if (use_tlas && use_bvh && nodeCount > 0u && instanceCount > 0u) {
        return trace_any_hit_tlas(origin, L, root, nodeCount, instanceCount, minT, maxT);
    }
    if (use_bvh && nodeCount > 0u) {
        return trace_any_hit_bvh(origin, L, count, root, nodeCount, minT, maxT);
    }
    return trace_shadow_ray_linear(origin, L, count);
}

fn trace_occluded_linear(origin: vec3<f32>, rd: vec3<f32>, count: u32, maxT: f32) -> bool {
    let minT = 0.001;
    for (var i = 0u; i < count; i++) {
        let pos = get_triangle_positions(i);
        let hit = ray_triangle_hit_bary(origin, rd, pos[0], pos[1], pos[2]);
        if (hit.x > minT && hit.x < maxT) { return true; }
    }
    return false;
}

fn trace_occluded_smart(
    origin: vec3<f32>,
    rd: vec3<f32>,
    count: u32,
    maxT: f32,
    use_bvh: bool,
    root: u32,
    nodeCount: u32,
) -> bool {
    let minT = 0.001;
    let use_tlas = (pathTracerParams[9] & FLAG_USE_TLAS) != 0u;
    let instanceCount = get_instance_count();
    if (use_tlas && use_bvh && nodeCount > 0u && instanceCount > 0u) {
        return trace_any_hit_tlas(origin, rd, root, nodeCount, instanceCount, minT, maxT);
    }
    if (use_bvh && nodeCount > 0u) {
        return trace_any_hit_bvh(origin, rd, count, root, nodeCount, minT, maxT);
    }
    return trace_occluded_linear(origin, rd, count, maxT);
}

fn sample_ao(
    hitPos: vec3<f32>,
    N: vec3<f32>,
    count: u32,
    pixel: vec2<u32>,
    frameIdx: u32,
    use_bvh: bool,
    root: u32,
    nodeCount: u32,
) -> f32 {
    var blocked = 0u;
    for (var i = 0u; i < AO_RAYS; i++) {
        let dir = cosine_sample_hemisphere(N, pixel, i + 100u, frameIdx);
        let origin = hitPos + N * surface_bias(length(hitPos));
        if (trace_occluded_smart(origin, dir, count, AO_RADIUS, use_bvh, root, nodeCount)) {
            blocked += 1u;
        }
    }
    return f32(blocked) / f32(AO_RAYS);
}

fn sky_color(rd: vec3<f32>) -> vec3<f32> {
    let t = clamp(0.5 * (rd.y + 1.0), 0.0, 1.0);
    let horizon = vec3<f32>(1.0, 1.0, 1.0);
    let zenith  = vec3<f32>(0.5, 0.7, 1.0);
    return mix(horizon, zenith, t);
}

fn fresnel_schlick_f90(cos_theta: f32, F0: vec3<f32>, F90: vec3<f32>) -> vec3<f32> {
    let ct = clamp(cos_theta, 0.0, 1.0);
    let x = 1.0 - ct;
    let x2 = x * x;
    return F0 + (F90 - F0) * (x2 * x2 * x);
}

fn fresnel_schlick(cos_theta: f32, F0: vec3<f32>) -> vec3<f32> {
    return fresnel_schlick_f90(cos_theta, F0, vec3<f32>(1.0));
}

fn distribution_ggx(N: vec3<f32>, H: vec3<f32>, roughness: f32) -> f32 {
    let a = max(roughness * roughness, 1e-4);
    let a2 = a * a;
    let NdotH = max(dot(N, H), 0.0);
    let NdotH2 = NdotH * NdotH;
    let denom = NdotH2 * (a2 - 1.0) + 1.0;
    return a2 / max(PI * denom * denom, 1e-8);
}

/** Smith GGX Lambda for a direction at cosine `c` to the normal (`alpha = roughness^2`). */
fn smith_lambda(c: f32, alpha: f32) -> f32 {
    let c2 = max(c * c, 1e-8);
    return 0.5 * (-1.0 + sqrt(1.0 + alpha * alpha * (1.0 - c2) / c2));
}

/** Height-correlated Smith GGX visibility `V = G2 / (4 * NdotV * NdotL)` (glTF 2.0 Appendix B). */
fn v_ggx_correlated(NdotV: f32, NdotL: f32, roughness: f32) -> f32 {
    let a = max(roughness * roughness, 1e-4);
    let a2 = a * a;
    let nv = max(NdotV, 1e-4);
    let nl = max(NdotL, 1e-4);
    let ggxV = nl * sqrt(max(nv * nv * (1.0 - a2) + a2, 1e-12));
    let ggxL = nv * sqrt(max(nl * nl * (1.0 - a2) + a2, 1e-12));
    return 0.5 / max(ggxV + ggxL, 1e-7);
}

/**
 * Branchless polynomial fit of GGX directional albedo `(A, B)` in Smith invariant
 * `s = alpha / sqrt(mu^2 * (1 - alpha^2) + alpha^2)` (`E_ss = A + B`, zero indexed arrays).
 */
fn ggx_directional_albedo_ab(mu_in: f32, roughness: f32) -> vec2<f32> {
    let mu = clamp(mu_in, 1e-4, 1.0);
    let r = clamp(roughness, 0.04, 1.0);
    let a = r * r;
    let a2 = a * a;
    let s = clamp(a / sqrt(max(mu * mu * (1.0 - a2) + a2, 1e-12)), 0.0, 1.0);
    let u = 1.0 - mu;
    let u2 = u * u;
    let u5 = u2 * u2 * u;

    let c0 = vec4<f32>(0.999989, 1.005677, -0.025842, -3.570116);
    let c1 = vec4<f32>(3.09551, 9.754476, -34.380259, 46.519363);
    let c2 = vec4<f32>(-22.256908, -90.460179, 254.081928, -310.742994);
    let c3 = vec4<f32>(61.500877, 297.278493, -763.505543, 899.498127);
    let c4 = vec4<f32>(-78.338995, -424.946542, 1056.082534, -1211.012474);
    let c5 = vec4<f32>(37.989601, 221.300527, -536.229118, 602.219426);

    let poly = ((((c5 * s + c4) * s + c3) * s + c2) * s + c1) * s + c0;
    let basis = vec4<f32>(1.0, u5, r, r * u);
    let eTotal = clamp(dot(poly, basis), 0.0, 1.0);

    let d0 = vec4<f32>(0.000157, 1.005324, 0.00405, -3.681534);
    let d1 = vec4<f32>(0.104835, 9.811011, 2.252853, 50.613063);
    let d2 = vec4<f32>(-0.989515, -91.28044, -20.114424, -345.019184);
    let d3 = vec4<f32>(3.249154, 300.28901, 65.432828, 1005.107222);
    let d4 = vec4<f32>(-4.504815, -429.224114, -93.130616, -1356.110443);
    let d5 = vec4<f32>(2.299402, 223.431631, 47.925596, 674.888751);

    let polyB = ((((d5 * s + d4) * s + d3) * s + d2) * s + d1) * s + d0;
    let bTerm = clamp(dot(polyB, basis), 0.0, eTotal);
    return vec2<f32>(max(0.0, eTotal - bTerm), bTerm);
}

fn geometry_schlick_ggx(NdotX: f32, roughness: f32) -> f32 {
    let a = max(roughness * roughness, 1e-4);
    let nx = max(NdotX, 1e-4);
    return 1.0 / (1.0 + smith_lambda(nx, a));
}

fn geometry_smith(N: vec3<f32>, V: vec3<f32>, L: vec3<f32>, roughness: f32) -> f32 {
    let NdotV = max(dot(N, V), 1e-4);
    let NdotL = max(dot(N, L), 1e-4);
    let a = max(roughness * roughness, 1e-4);
    return 1.0 / (1.0 + smith_lambda(NdotV, a) + smith_lambda(NdotL, a));
}

fn ggx_reflection_pdf(N: vec3<f32>, V: vec3<f32>, L: vec3<f32>, roughness: f32) -> f32 {
    if (dot(N, L) <= 0.0) { return 0.0; }
    let NdotV = max(dot(N, V), 1e-4);
    let hRaw = V + L;
    let hLen = length(hRaw);
    if (hLen < 1e-6) { return 0.0; }
    let H = hRaw / hLen;
    let r = max(roughness, 0.04);
    let D = distribution_ggx(N, H, r);
    let g1V = 1.0 / (1.0 + smith_lambda(NdotV, r * r));
    return (D * g1V) / max(4.0 * NdotV, 1e-6);
}

fn bsdf_mixture_pdf(N: vec3<f32>, V: vec3<f32>, L: vec3<f32>, roughness: f32, specProb: f32) -> f32 {
    let cosine = max(dot(N, L), 0.0) / PI;
    return specProb * ggx_reflection_pdf(N, V, L, roughness) + (1.0 - specProb) * cosine;
}

fn layered_bsdf_mixture_pdf(
    N: vec3<f32>,
    V: vec3<f32>,
    L: vec3<f32>,
    roughness: f32,
    clearcoatRoughness: f32,
    pClearcoat: f32,
    pSpec: f32,
    pDiff: f32,
) -> f32 {
    let NdotL = dot(N, L);
    if (NdotL <= 0.0) { return 0.0; }
    var pdf = pDiff * (NdotL / PI);
    if (pSpec > 0.0) {
        pdf += pSpec * ggx_reflection_pdf(N, V, L, roughness);
    }
    if (pClearcoat > 0.0) {
        pdf += pClearcoat * ggx_reflection_pdf(N, V, L, clearcoatRoughness);
    }
    return pdf;
}

fn compute_bsdf_lobe_probs(
    NdotV: f32,
    F0: vec3<f32>,
    baseColor: vec3<f32>,
    metallic: f32,
    clearcoat: f32,
    enableReflection: bool,
) -> vec3<f32> {
    if (!enableReflection) {
        return vec3<f32>(0.0, 0.0, 1.0);
    }
    let cc = clamp(clearcoat, 0.0, 1.0);
    let fccNv = 0.04 + 0.96 * pow(1.0 - clamp(NdotV, 0.0, 1.0), 5.0);
    var pClearcoat = 0.0;
    if (cc > 1e-4) {
        pClearcoat = clamp(cc * (0.25 + 0.75 * fccNv), 0.05, 0.5);
    }
    let rem = 1.0 - pClearcoat;
    let m = clamp(metallic, 0.0, 1.0);
    if (m >= 0.999) {
        return vec3<f32>(pClearcoat, rem, 0.0);
    }
    let fNv = fresnel_schlick(NdotV, F0);
    let specW = max(dot(fNv, vec3<f32>(0.2126, 0.7152, 0.0722)), 0.04);
    let diffW = (1.0 - m) * max(dot(baseColor, vec3<f32>(0.2126, 0.7152, 0.0722)), 0.02);
    let pSpecGivenBase = clamp(specW / max(specW + diffW, 1e-6), 0.08, 0.95);
    let pSpec = rem * pSpecGivenBase;
    return vec3<f32>(pClearcoat, pSpec, max(0.0, rem - pSpec));
}

/** Layered Khronos PBR BSDF * cos(theta_L): V_GGX correlated + F90 + Turquin multi-scattering + Clearcoat. */
fn layered_opaque_f_cos(
    N: vec3<f32>,
    V: vec3<f32>,
    L: vec3<f32>,
    F0: vec3<f32>,
    F90: vec3<f32>,
    baseColor: vec3<f32>,
    metallic: f32,
    roughness: f32,
    clearcoat: f32,
    clearcoatRoughness: f32,
) -> vec3<f32> {
    let NdotL = dot(N, L);
    let NdotV = max(dot(N, V), 1e-4);
    if (NdotL <= 0.0) { return vec3<f32>(0.0); }
    let hRaw = L + V;
    let hLen = length(hRaw);
    if (hLen < 1e-6) { return vec3<f32>(0.0); }
    let H = hRaw / hLen;
    let VdotH = clamp(dot(V, H), 0.0, 1.0);
    let r = clamp(roughness, 0.04, 1.0);
    let m = clamp(metallic, 0.0, 1.0);

    let D = distribution_ggx(N, H, r);
    let Vg = v_ggx_correlated(NdotV, NdotL, r);
    let F = fresnel_schlick_f90(VdotH, F0, F90);

    let ab = ggx_directional_albedo_ab(NdotV, r);
    let eMs = 1.0 - clamp(ab.x + ab.y, 0.0, 1.0);
    let fAvg = F0 + (F90 - F0) * (1.0 / 21.0);
    let msScale = vec3<f32>(1.0) / max(vec3<f32>(1.0) - fAvg * eMs, vec3<f32>(1e-4));

    let fSpec = D * Vg * F * msScale;
    let maxF = max(F.x, max(F.y, F.z));
    let kD = (1.0 - maxF) * (1.0 - m);
    let baseFCos = (fSpec + baseColor * (kD / PI)) * NdotL;

    let cc = clamp(clearcoat, 0.0, 1.0);
    if (cc <= 1e-5) {
        return baseFCos;
    }
    let rcc = clamp(clearcoatRoughness, 0.04, 1.0);
    let Dcc = distribution_ggx(N, H, rcc);
    let Vcc = v_ggx_correlated(NdotV, NdotL, rcc);
    let fccVh = 0.04 + 0.96 * pow(1.0 - VdotH, 5.0);
    let fccNv = 0.04 + 0.96 * pow(1.0 - clamp(NdotV, 0.0, 1.0), 5.0);
    let fccNl = 0.04 + 0.96 * pow(1.0 - clamp(NdotL, 0.0, 1.0), 5.0);
    let baseAtten = (1.0 - cc * fccNv) * (1.0 - cc * fccNl);
    return baseFCos * baseAtten + vec3<f32>(cc * Dcc * Vcc * fccVh * NdotL);
}

/** f·cos for the single-layer opaque lobe (F90 = 1, no clearcoat). */
fn opaque_f_cos(
    N: vec3<f32>,
    V: vec3<f32>,
    L: vec3<f32>,
    F0: vec3<f32>,
    baseColor: vec3<f32>,
    metallic: f32,
    roughness: f32,
) -> vec3<f32> {
    return layered_opaque_f_cos(
        N, V, L, F0, vec3<f32>(1.0), baseColor, metallic, roughness, 0.0, 0.04
    );
}

/** KHR_materials_ior + KHR_materials_specular dielectric F0. */
fn dielectric_f0_specular_ext(mat: PathTracerMaterial) -> vec3<f32> {
    let ior = max(mat.transmission.z, 1.0);
    let r = (ior - 1.0) / (ior + 1.0);
    let f0 = min(vec3<f32>(r * r) * mat.specular.yzw, vec3<f32>(1.0));
    return f0 * clamp(mat.specular.x, 0.0, 1.0);
}

/** KHR_materials_specular grazing F90 = mix(specularFactor, 1.0, metallic). */
fn pbr_f90(mat: PathTracerMaterial, metallic: f32) -> vec3<f32> {
    return mix(vec3<f32>(clamp(mat.specular.x, 0.0, 1.0)), vec3<f32>(1.0), clamp(metallic, 0.0, 1.0));
}

fn pbr_f0(baseColor: vec3<f32>, metallic: f32, dielectric_f0: vec3<f32>) -> vec3<f32> {
    return mix(dielectric_f0, baseColor, metallic);
}

fn material_transmission_opacity(mat: PathTracerMaterial) -> vec2<f32> {
    return mat.transmission.xy;
}

// --- Dielectric BSDF helpers (mirrored in src/pathTracerDielectric.ts) ---

const SPECTRAL_MIN_NM = 400.0;
const SPECTRAL_MAX_NM = 700.0;
/** Shadow rays cross at most this many transmissive surfaces before giving up (opaque). */
const SHADOW_MAX_TRANSMISSIVE_HITS = 8u;
const SCENE_FLAG_HAS_TRANSMISSION = 1u;

/** Exact unpolarized Fresnel reflectance; `eta = n_incident / n_transmitted`. 1 on total internal reflection. */
fn fresnel_dielectric(cosI: f32, eta: f32) -> f32 {
    let c = clamp(cosI, 0.0, 1.0);
    let sin2T = eta * eta * (1.0 - c * c);
    if (sin2T >= 1.0) { return 1.0; }
    let cosT = sqrt(1.0 - sin2T);
    let rs = (eta * c - cosT) / (eta * c + cosT);
    let rp = (c - eta * cosT) / (c + eta * cosT);
    return 0.5 * (rs * rs + rp * rp);
}

/** KHR volume: transmittance over `dist`; `attDist` 0 = no absorption. */
fn beer_lambert(attColor: vec3<f32>, attDist: f32, dist: f32) -> vec3<f32> {
    if (attDist <= 0.0) { return vec3<f32>(1.0); }
    let sigma = -log(max(attColor, vec3<f32>(1e-4))) / attDist;
    return exp(-sigma * dist);
}

/** Henyey–Greenstein phase sample around `forward` (`g` ∈ (−1,1)). */
fn sample_henyey_greenstein(forward: vec3<f32>, g: f32, u: vec2<f32>) -> vec3<f32> {
    let axis = normalize(forward);
    let gg = clamp(g, -0.999, 0.999);
    var cosTheta: f32;
    if (abs(gg) < 1e-3) {
        cosTheta = 1.0 - 2.0 * u.x;
    } else {
        let sqr = (1.0 - gg * gg) / (1.0 - gg + 2.0 * gg * u.x);
        cosTheta = (1.0 + gg * gg - sqr * sqr) / (2.0 * gg);
    }
    cosTheta = clamp(cosTheta, -1.0, 1.0);
    let sinTheta = sqrt(max(0.0, 1.0 - cosTheta * cosTheta));
    let phi = 2.0 * PI * u.y;
    let basis = build_orthonormal_basis(axis);
    return normalize(
        basis[0] * (sinTheta * cos(phi)) + basis[1] * (sinTheta * sin(phi)) + axis * cosTheta
    );
}

/**
 * OpenPBR transmission_scatter single-event: probability 1−e^(−σ_s · dist),
 * then HG deflection + spectral scatter albedo. No-op when σ_s≈0.
 */
fn openpbr_volume_scatter_event(
    dir: vec3<f32>,
    scatterRgb: vec3<f32>,
    scatterG: f32,
    dist: f32,
    u: vec2<f32>,
) -> vec4<f32> {
    let sigmaS = max(scatterRgb.x, max(scatterRgb.y, scatterRgb.z));
    if (sigmaS <= 1e-4 || dist <= 1e-6) {
        return vec4<f32>(dir, 0.0);
    }
    let pSc = 1.0 - exp(-sigmaS * dist);
    if (u.x > pSc) {
        return vec4<f32>(dir, 0.0);
    }
    let albedo = clamp(scatterRgb / sigmaS, vec3<f32>(0.0), vec3<f32>(1.0));
    let newDir = sample_henyey_greenstein(dir, scatterG, vec2<f32>(u.y, fract(u.x * 17.0)));
    // Pack albedo luminance into w as a marker; RGB applied by caller via xyz... use separate return.
    // w=1 means scattered; caller multiplies throughput by albedo.
    return vec4<f32>(newDir, 1.0);
}

fn openpbr_volume_scatter_albedo(scatterRgb: vec3<f32>) -> vec3<f32> {
    let sigmaS = max(scatterRgb.x, max(scatterRgb.y, scatterRgb.z));
    if (sigmaS <= 1e-4) { return vec3<f32>(1.0); }
    return clamp(scatterRgb / sigmaS, vec3<f32>(0.0), vec3<f32>(1.0));
}

/** Cauchy IOR at `lambdaNm` from n_d (587.6 nm) and KHR dispersion (`20 / Abbe`). */
fn dispersive_ior(nd: f32, dispersion: f32, lambdaNm: f32) -> f32 {
    if (dispersion <= 0.0) { return nd; }
    let dn = (nd - 1.0) * dispersion / 20.0;
    let b = dn / (1.0 / (0.4861 * 0.4861) - 1.0 / (0.6563 * 0.6563));
    let l = lambdaNm * 0.001;
    return nd + b * (1.0 / (l * l) - 1.0 / (0.5876 * 0.5876));
}

/** RGB weight of a hero wavelength sampled uniformly in [SPECTRAL_MIN_NM, SPECTRAL_MAX_NM]; averages to white. */
fn spectral_rgb_weight(lambdaNm: f32) -> vec3<f32> {
    let b = clamp((550.0 - lambdaNm) / 100.0, 0.0, 1.0);
    let r = clamp((lambdaNm - 550.0) / 100.0, 0.0, 1.0);
    return 3.0 * vec3<f32>(r, 1.0 - b - r, b);
}

fn material_is_dielectric(mat: PathTracerMaterial, metallic: f32) -> bool {
    return mat.transmission.x > 0.001 && metallic < 0.5;
}

fn build_orthonormal_basis(N: vec3<f32>) -> mat3x3<f32> {
    var T: vec3<f32>;
    if (abs(N.y) < 0.999) {
        T = normalize(cross(N, vec3<f32>(0.0, 1.0, 0.0)));
    } else {
        T = normalize(cross(N, vec3<f32>(1.0, 0.0, 0.0)));
    }
    let B = cross(N, T);
    return mat3x3<f32>(T, B, N);
}

fn sample_ggx_H_tangent(roughness: f32, r: vec2<f32>) -> vec3<f32> {
    let a = roughness * roughness;
    let phi = 2.0 * PI * r.x;
    let cosTheta = sqrt((1.0 - r.y) / (1.0 + (a * a - 1.0) * r.y));
    let sinTheta = sqrt(max(0.0, 1.0 - cosTheta * cosTheta));
    return vec3<f32>(cos(phi) * sinTheta, sin(phi) * sinTheta, cosTheta);
}

/** Visible-normal GGX microfacet half-vector in world space (Heitz 2018). */
fn sample_vndf_half_vector(N: vec3<f32>, V: vec3<f32>, roughness: f32, r: vec2<f32>) -> vec3<f32> {
    let alpha = max(roughness * roughness, 1e-4);
    let basis = build_orthonormal_basis(N);
    let Vt = vec3<f32>(dot(basis[0], V), dot(basis[1], V), max(dot(basis[2], V), 1e-4));
    let Vh = normalize(vec3<f32>(alpha * Vt.x, alpha * Vt.y, Vt.z));
    let lensq = Vh.x * Vh.x + Vh.y * Vh.y;
    let T1 = select(
        vec3<f32>(1.0, 0.0, 0.0),
        vec3<f32>(-Vh.y, Vh.x, 0.0) / sqrt(lensq),
        lensq > 1e-7
    );
    let T2 = cross(Vh, T1);
    let rad = sqrt(clamp(r.x, 0.0, 1.0));
    let phi = 2.0 * PI * r.y;
    let t1 = rad * cos(phi);
    var t2 = rad * sin(phi);
    let s = 0.5 * (1.0 + Vh.z);
    t2 = (1.0 - s) * sqrt(max(0.0, 1.0 - t1 * t1)) + s * t2;
    let nhz = sqrt(max(0.0, 1.0 - t1 * t1 - t2 * t2));
    let Nh = t1 * T1 + t2 * T2 + nhz * Vh;
    return normalize(basis * vec3<f32>(alpha * Nh.x, alpha * Nh.y, max(Nh.z, 1e-6)));
}

/**
 * Visible-normal GGX reflection (Heitz 2018).
 * xyz = L, w = sample weight G2(V,L) / G1(V), without Fresnel.
 */
fn sample_vndf_reflect(N: vec3<f32>, V: vec3<f32>, roughness: f32, pixel: vec2<u32>, seed: u32) -> vec4<f32> {
    let alpha = max(roughness * roughness, 1e-4);
    if (roughness * roughness < 1e-3) {
        let Lm = normalize(reflect(-V, N));
        return vec4<f32>(Lm, select(0.0, 1.0, dot(Lm, N) > 0.0));
    }
    let H = sample_vndf_half_vector(N, V, roughness, rand2(pixel, seed));
    let L = normalize(reflect(-V, H));
    let NdotL = dot(L, N);
    if (NdotL <= 0.0) {
        return vec4<f32>(L, 0.0);
    }
    let lambdaV = smith_lambda(max(dot(N, V), 1e-4), alpha);
    let lambdaL = smith_lambda(NdotL, alpha);
    return vec4<f32>(L, (1.0 + lambdaV) / (1.0 + lambdaV + lambdaL));
}

fn sample_reflect_ggx(N: vec3<f32>, V: vec3<f32>, roughness: f32, pixel: vec2<u32>, seed: u32) -> vec3<f32> {
    return sample_vndf_reflect(N, V, roughness, pixel, seed).xyz;
}

/**
 * Anisotropic VNDF half-vector (Heitz 2018) in the OpenPBR tangent frame (T,B,N).
 * `at`/`ab` are GGX alphas (αx, αy), not perceptual roughness.
 */
fn sample_vndf_half_vector_aniso(
    N: vec3<f32>,
    V: vec3<f32>,
    T: vec3<f32>,
    B: vec3<f32>,
    at: f32,
    ab: f32,
    r: vec2<f32>,
) -> vec3<f32> {
    let ax = max(at, 1e-4);
    let ay = max(ab, 1e-4);
    let Ve = normalize(vec3<f32>(
        ax * dot(V, T),
        ay * dot(V, B),
        max(dot(V, N), 1e-4)
    ));
    let lensq = Ve.x * Ve.x + Ve.y * Ve.y;
    let T1 = select(
        vec3<f32>(1.0, 0.0, 0.0),
        vec3<f32>(-Ve.y, Ve.x, 0.0) / sqrt(lensq),
        lensq > 1e-7
    );
    let T2 = cross(Ve, T1);
    let rad = sqrt(clamp(r.x, 0.0, 1.0));
    let phi = 2.0 * PI * r.y;
    let t1 = rad * cos(phi);
    var t2 = rad * sin(phi);
    let s = 0.5 * (1.0 + Ve.z);
    t2 = (1.0 - s) * sqrt(max(0.0, 1.0 - t1 * t1)) + s * t2;
    let nhz = sqrt(max(0.0, 1.0 - t1 * t1 - t2 * t2));
    let Nh = t1 * T1 + t2 * T2 + nhz * Ve;
    let Ht = normalize(vec3<f32>(ax * Nh.x, ay * Nh.y, max(Nh.z, 1e-6)));
    return normalize(Ht.x * T + Ht.y * B + Ht.z * N);
}

fn sample_vndf_reflect_aniso(
    N: vec3<f32>,
    V: vec3<f32>,
    T: vec3<f32>,
    B: vec3<f32>,
    at: f32,
    ab: f32,
    pixel: vec2<u32>,
    seed: u32,
) -> vec3<f32> {
    if (at < 1e-3 && ab < 1e-3) {
        return normalize(reflect(-V, N));
    }
    let H = sample_vndf_half_vector_aniso(N, V, T, B, at, ab, rand2(pixel, seed));
    return normalize(reflect(-V, H));
}

fn ggx_reflection_pdf_aniso(
    N: vec3<f32>,
    V: vec3<f32>,
    L: vec3<f32>,
    T: vec3<f32>,
    B: vec3<f32>,
    at: f32,
    ab: f32,
) -> f32 {
    if (dot(N, L) <= 0.0) { return 0.0; }
    let NdotV = max(dot(N, V), 1e-4);
    let NdotL = max(dot(N, L), 1e-4);
    let hRaw = V + L;
    let hLen = length(hRaw);
    if (hLen < 1e-6) { return 0.0; }
    let H = hRaw / hLen;
    let D = distribution_ggx_aniso(N, H, T, B, at, ab);
    // G1(V) ≈ 1 / (1 + ΛV); approximate Λ via anisotropic lengths.
    let TdotV = dot(T, V);
    let BdotV = dot(B, V);
    let lenV = length(vec3<f32>(at * TdotV, ab * BdotV, NdotV));
    let lambdaV = 0.5 * (-1.0 + lenV / max(NdotV, 1e-4));
    let g1V = 1.0 / (1.0 + max(lambdaV, 0.0));
    return (D * g1V) / max(4.0 * NdotV, 1e-6);
}

/** Mixture PDF with optional OpenPBR specular anisotropy. */
fn openpbr_bsdf_mixture_pdf(
    mat: PathTracerMaterial,
    N: vec3<f32>,
    V: vec3<f32>,
    L: vec3<f32>,
    roughness: f32,
    clearcoatRoughness: f32,
    pClearcoat: f32,
    pSpec: f32,
    pDiff: f32,
) -> f32 {
    let NdotL = dot(N, L);
    if (NdotL <= 0.0) { return 0.0; }
    var pdf = pDiff * (NdotL / PI);
    let aniso = clamp(mat.openpbrBase.z, 0.0, 1.0);
    if (pSpec > 0.0) {
        if (aniso > 1e-4) {
            let axy = openpbr_alpha_xy(max(roughness, 0.04), aniso);
            let frame = openpbr_tangent_frame(N, mat.openpbrBase.w);
            pdf += pSpec * ggx_reflection_pdf_aniso(N, V, L, frame[0], frame[1], axy.x, axy.y);
        } else {
            pdf += pSpec * ggx_reflection_pdf(N, V, L, roughness);
        }
    }
    if (pClearcoat > 0.0) {
        pdf += pClearcoat * ggx_reflection_pdf(N, V, L, clearcoatRoughness);
    }
    return pdf;
}

/** Sample OpenPBR base specular (aniso VNDF when needed). */
fn openpbr_sample_specular(
    mat: PathTracerMaterial,
    N: vec3<f32>,
    V: vec3<f32>,
    roughness: f32,
    pixel: vec2<u32>,
    seed: u32,
) -> vec3<f32> {
    let aniso = clamp(mat.openpbrBase.z, 0.0, 1.0);
    if (aniso > 1e-4) {
        let axy = openpbr_alpha_xy(max(roughness, 0.04), aniso);
        let frame = openpbr_tangent_frame(N, mat.openpbrBase.w);
        return sample_vndf_reflect_aniso(N, V, frame[0], frame[1], axy.x, axy.y, pixel, seed);
    }
    return sample_reflect_ggx(N, V, roughness, pixel, seed);
}

struct AreaLightSample {
    dir: vec3<f32>,
    radiance: vec3<f32>,
    lightT: f32,
    valid: u32,
}

/**
 * Monte-Carlo NEE sample on a single-sided Rect or Disk Area Light (`lightType == 3u`).
 * Radiometric convention matches LTC (`pbr_master_node.wgsl`): `color * intensity` is emitted
 * radiance `Le`, `dirAndIntensity.xyz` is the outward normal, `tangentAndShape.w > 0.5` = disk.
 */
fn sample_area_light(rawLight: LightData, hitPos: vec3<f32>, u: vec2<f32>) -> AreaLightSample {
    var out: AreaLightSample;
    out.valid = 0u;
    let nRaw = rawLight.dirAndIntensity.xyz;
    let nLen = length(nRaw);
    if (nLen < 1e-6) { return out; }
    let normal = nRaw / nLen;
    var tangent = rawLight.tangentAndShape.xyz;
    tangent = tangent - normal * dot(tangent, normal);
    let tLen = length(tangent);
    if (tLen < 1e-5) {
        tangent = build_orthonormal_basis(normal)[0];
    } else {
        tangent = tangent / tLen;
    }
    let bitangent = normalize(cross(normal, tangent));
    let width = max(rawLight.params.x, 1e-4);
    let height = max(rawLight.params.y, 1e-4);
    let isDisk = rawLight.tangentAndShape.w > 0.5;

    var lx = 0.0;
    var ly = 0.0;
    var area = 0.0;
    if (isDisk) {
        let rad = sqrt(clamp(u.x, 0.0, 1.0));
        let phi = 2.0 * PI * u.y;
        lx = 0.5 * width * rad * cos(phi);
        ly = 0.5 * height * rad * sin(phi);
        area = PI * 0.25 * width * height;
    } else {
        lx = (u.x - 0.5) * width;
        ly = (u.y - 0.5) * height;
        area = width * height;
    }
    let samplePos = rawLight.positionAndRange.xyz + tangent * lx + bitangent * ly;
    let toSample = samplePos - hitPos;
    let d2 = dot(toSample, toSample);
    if (d2 < 1e-8) { return out; }
    let dist = sqrt(d2);
    let L = toSample / dist;
    let cosLight = dot(normal, -L);
    if (cosLight <= 1e-5) { return out; }

    var rangeAtt = 1.0;
    let range = rawLight.positionAndRange.w;
    if (range > 0.0) {
        let ratio = dist / range;
        rangeAtt = max(min(1.0 - ratio * ratio * ratio * ratio, 1.0), 0.0);
    }
    if (rangeAtt <= 0.0) { return out; }

    let solidAngle = min(area * cosLight / d2, 2.0 * PI);
    out.dir = L;
    out.radiance = rawLight.colorAndType.rgb * rawLight.dirAndIntensity.w * rangeAtt * solidAngle;
    out.lightT = max(dist - 0.004, 1e-4);
    out.valid = 1u;
    return out;
}

fn trace_closest_scene(
    ro: vec3<f32>,
    rd: vec3<f32>,
    count: u32,
    useBvh: bool,
    useTlas: bool,
    root: u32,
    nodeCount: u32,
) -> vec4<f32> {
    if (useTlas) { return trace_closest_tlas(ro, rd, root, nodeCount, get_instance_count()); }
    if (useBvh) { return trace_closest_bvh(ro, rd, count, root, nodeCount, 1e10); }
    return trace_closest_linear(ro, rd, count);
}

/** Interpolated vertex normal in world space (reads {@link hit_instance_index} after a TLAS hit). */
fn triangle_world_normal(tri: u32, bu: f32, bv: f32, useTlas: bool) -> vec3<f32> {
    let norms = get_triangle_normals(tri);
    let bw = 1.0 - bu - bv;
    let n = normalize(norms[0] * bw + norms[1] * bu + norms[2] * bv);
    if (useTlas) {
        return transform_normal_object_to_world(pathTracerInstances[hit_instance_index].objectFromWorld, n);
    }
    return n;
}

struct EmissiveSample {
    pos: vec3<f32>,
    n: vec3<f32>,
    Le: vec3<f32>,
    pdf_w: f32,
    valid: u32,
}

fn emissive_luminance(c: vec3<f32>) -> f32 {
    return dot(c, vec3<f32>(0.2126, 0.7152, 0.0722));
}

/** Area pdf of a catalog triangle: π Y(Le) / Φ. Independent of the triangle area. */
fn emissive_area_pdf(factor: vec3<f32>) -> f32 {
    let y = emissive_luminance(factor);
    let phi = pathTracerEmissive.total_power;
    if (y <= 0.0 || phi <= 0.0) { return 0.0; }
    return PI * y / phi;
}

fn mis_balance_power(a: f32, b: f32) -> f32 {
    let a2 = a * a;
    let b2 = b * b;
    return a2 / max(a2 + b2, 1e-12);
}

fn triangle_point_world(tri: u32, b0: f32, b1: f32, b2: f32, inst: u32) -> vec3<f32> {
    let p = get_triangle_positions(tri);
    let local = p[0] * b0 + p[1] * b1 + p[2] * b2;
    if (inst == 0xFFFFFFFFu) { return local; }
    return transform_pos_mat4(pathTracerInstances[inst].worldFromObject, local);
}

fn triangle_geo_normal_world(tri: u32, inst: u32) -> vec3<f32> {
    let p = get_triangle_positions(tri);
    let c = cross(p[1] - p[0], p[2] - p[0]);
    let len = length(c);
    var n = vec3<f32>(0.0, 1.0, 0.0);
    if (len > 1e-8) { n = c / len; }
    let vnorms = get_triangle_normals(tri);
    if (dot(n, vnorms[0] + vnorms[1] + vnorms[2]) < 0.0) { n = -n; }
    if (inst == 0xFFFFFFFFu) { return n; }
    return transform_normal_object_to_world(pathTracerInstances[inst].objectFromWorld, n);
}

fn find_emissive_entry(u: f32) -> u32 {
    let n = pathTracerEmissive.count;
    var lo = 0u;
    var hi = n;
    loop {
        if (lo >= hi) { break; }
        let mid = (lo + hi) >> 1u;
        if (pathTracerEmissive.entries[mid].cdf < u) {
            lo = mid + 1u;
        } else {
            hi = mid;
        }
    }
    return min(lo, n - 1u);
}

/** Solid-angle pdf of one-sided triangle `tri` seen from `receiver`, matching `sample_emissive`. */
fn emissive_solid_pdf(tri: u32, n: vec3<f32>, receiver: vec3<f32>, pos: vec3<f32>) -> f32 {
    let pA = emissive_area_pdf(get_triangle_emissive(tri));
    if (pA <= 0.0) { return 0.0; }
    let toP = receiver - pos;
    let d2 = dot(toP, toP);
    let dist = sqrt(d2);
    if (dist < 1e-4) { return 0.0; }
    let cosL = dot(n, toP / dist);
    if (cosL <= 1e-4) { return 0.0; }
    return pA * d2 / cosL;
}

/**
 * One catalog sample. `u.x` walks the power CDF, `u.y`/`u.z` pick a point on the triangle.
 * Back-facing lights are invalid.
 */
fn sample_emissive(u: vec3<f32>, P: vec3<f32>) -> EmissiveSample {
    var s: EmissiveSample;
    s.valid = 0u;
    let n = pathTracerEmissive.count;
    if (n == 0u || pathTracerEmissive.total_power <= 0.0) { return s; }
    let entry = pathTracerEmissive.entries[find_emissive_entry(clamp(u.x, 0.0, 0.999999))];
    let su = sqrt(clamp(u.y, 0.0, 1.0));
    let uz = clamp(u.z, 0.0, 1.0);
    let b0 = 1.0 - su;
    let b1 = su * (1.0 - uz);
    let b2 = su * uz;
    let pos = triangle_point_world(entry.tri, b0, b1, b2, entry.inst);
    let nrm = triangle_geo_normal_world(entry.tri, entry.inst);
    let toP = P - pos;
    let d2 = dot(toP, toP);
    let dist = sqrt(d2);
    if (dist < 1e-4) { return s; }
    let cosL = dot(nrm, toP / dist);
    if (cosL <= 1e-4) { return s; }
    let factor = get_triangle_emissive(entry.tri);
    let pA = emissive_area_pdf(factor);
    if (pA <= 0.0) { return s; }
    let hitMat = pathTracerMaterials[get_triangle_material_index(entry.tri)];
    let Le = eval_surface_emissive(
        material_tex_slot(hitMat),
        b1,
        b2,
        get_triangle_uvs(entry.tri),
        get_triangle_uvs1(entry.tri),
        factor
    ) * emissive_bounce_scale();
    s.pos = pos;
    s.n = nrm;
    s.Le = Le;
    s.pdf_w = pA * d2 / cosL;
    s.valid = 1u;
    return s;
}

/**
 * Light reaching `origin` along `L` through dielectrics: base-color tint, Fresnel on entry and
 * Beer–Lambert inside (tinted shadows, no caustics). Any opaque blocker returns 0.
 */
fn shadow_transmittance(
    origin: vec3<f32>,
    L: vec3<f32>,
    count: u32,
    useBvh: bool,
    useTlas: bool,
    root: u32,
    nodeCount: u32,
    sceneFlags: u32,
    tMax: f32,
) -> vec3<f32> {
    if (tMax <= 1e-4) { return vec3<f32>(0.0); }
    let blocked = trace_shadow_ray_smart(origin, L, count, useBvh, root, nodeCount);
    if (!blocked) { return vec3<f32>(1.0); }
    // Infinite lights with no transmission: the any-hit test is enough.
    if ((sceneFlags & SCENE_FLAG_HAS_TRANSMISSION) == 0u && tMax > 1e8) { return vec3<f32>(0.0); }
    var T = vec3<f32>(1.0);
    var ro = origin;
    var traveled = 0.0;
    for (var k = 0u; k < SHADOW_MAX_TRANSMISSIVE_HITS; k++) {
        let h = trace_closest_scene(ro, L, count, useBvh, useTlas, root, nodeCount);
        if (h.x <= 0.0 || h.x >= 1e9) { return T; }
        if (traveled + h.x >= tMax) { return T; }
        let tri = u32(h.w);
        let mat = pathTracerMaterials[get_triangle_material_index(tri)];
        if (!material_is_dielectric(mat, get_triangle_metallic(tri))) { return vec3<f32>(0.0); }
        let cosL = dot(triangle_world_normal(tri, h.y, h.z, useTlas), L);
        if (cosL > 0.0) {
            T *= beer_lambert(mat.attenuation.xyz, mat.attenuation.w, h.x);
        } else {
            T *= 1.0 - fresnel_dielectric(-cosL, 1.0 / max(mat.transmission.z, 1.0));
        }
        // Closed dielectric meshes cross entry + exit interfaces: sqrt per interface yields `baseColor * transmission` once.
        T *= sqrt(max(get_triangle_base_color(tri) * mat.transmission.x, vec3<f32>(0.0)));
        if (max(T.x, max(T.y, T.z)) < 1e-3) { return vec3<f32>(0.0); }
        let shadowStep = surface_bias(max(h.x, length(ro)));
        traveled += h.x + shadowStep;
        ro = ro + L * (h.x + shadowStep);
    }
    return vec3<f32>(0.0);
}

/** BRDF next-event estimate of one emissive triangle, power-heuristic against the layered BSDF. */
fn emissive_nee_layered(
    P: vec3<f32>,
    N: vec3<f32>,
    V: vec3<f32>,
    F0: vec3<f32>,
    F90: vec3<f32>,
    baseColor: vec3<f32>,
    metallic: f32,
    roughness: f32,
    clearcoat: f32,
    clearcoatRoughness: f32,
    lobeProbs: vec3<f32>,
    u: vec3<f32>,
    shadowOrigin: vec3<f32>,
    count: u32,
    useBvh: bool,
    useTlas: bool,
    root: u32,
    nodeCount: u32,
    sceneFlags: u32,
    shadowsOn: bool,
) -> vec3<f32> {
    let samp = sample_emissive(u, P);
    if (samp.valid == 0u || samp.pdf_w <= 0.0) { return vec3<f32>(0.0); }
    let toL = samp.pos - P;
    let dist = length(toL);
    if (dist < 1e-4) { return vec3<f32>(0.0); }
    let L = toL / dist;
    if (dot(N, L) <= 0.0) { return vec3<f32>(0.0); }
    let r = max(roughness, 0.04);
    let rcc = max(clearcoatRoughness, 0.04);
    let pdfB = layered_bsdf_mixture_pdf(N, V, L, r, rcc, lobeProbs.x, lobeProbs.y, lobeProbs.z);
    let w = mis_balance_power(samp.pdf_w, pdfB);
    var vis = vec3<f32>(1.0);
    if (shadowsOn) {
        vis = shadow_transmittance(
            shadowOrigin, L, count, useBvh, useTlas, root, nodeCount, sceneFlags, dist * (1.0 - 1e-3)
        );
    }
    return layered_opaque_f_cos(N, V, L, F0, F90, baseColor, metallic, r, clearcoat, rcc)
        * samp.Le * vis * w / samp.pdf_w;
}

/** Single-layer convenience wrapper used by hybrid indirect vertices. */
fn emissive_nee(
    P: vec3<f32>,
    N: vec3<f32>,
    V: vec3<f32>,
    F0: vec3<f32>,
    baseColor: vec3<f32>,
    metallic: f32,
    roughness: f32,
    specProb: f32,
    u: vec3<f32>,
    shadowOrigin: vec3<f32>,
    count: u32,
    useBvh: bool,
    useTlas: bool,
    root: u32,
    nodeCount: u32,
    sceneFlags: u32,
    shadowsOn: bool,
) -> vec3<f32> {
    return emissive_nee_layered(
        P, N, V, F0, vec3<f32>(1.0), baseColor, metallic, roughness, 0.0, 0.04,
        vec3<f32>(0.0, specProb, max(0.0, 1.0 - specProb)),
        u, shadowOrigin, count, useBvh, useTlas, root, nodeCount, sceneFlags, shadowsOn
    );
}

const BACKPLATE = 80u;
const BSDF_SHADOW_CATCHER = 2u;
const BSDF_UNLIT = 3u;
const BSDF_OPENPBR = 4u;

/** Schlick power at the F82 sample angle (cosθ = 1/7). */
const OPENPBR_F82_SCHLICK = 0.509788576; // (6/7)^5

/** Convert OpenPBR (F0, F82) to a Schlick F90 that matches F82 at cosθ=1/7. */
fn openpbr_schlick_f90_from_f82(f0: vec3<f32>, f82: vec3<f32>) -> vec3<f32> {
    return f0 + (f82 - f0) / OPENPBR_F82_SCHLICK;
}

fn openpbr_dielectric_f0_scalar(ior: f32) -> f32 {
    let eta = max(ior, 1e-4);
    let t = (eta - 1.0) / (eta + 1.0);
    return t * t;
}

/**
 * OpenPBR αx/αy from roughness + anisotropy (aspect = √(1 − 0.9 a)).
 * a=0 → (r², r²). Used by the native Light Tracer path (not the Khronos remap).
 */
fn openpbr_alpha_xy(roughness: f32, anisotropy: f32) -> vec2<f32> {
    let r = clamp(roughness, 0.0, 1.0);
    let a = clamp(anisotropy, 0.0, 1.0);
    let alpha = max(r * r, 1e-4);
    let aspect = sqrt(max(1.0 - 0.9 * a, 1e-4));
    return vec2<f32>(alpha / aspect, alpha * aspect);
}

/** Tangent frame for OpenPBR anisotropy: orthonormal basis rotated around N. */
fn openpbr_tangent_frame(N: vec3<f32>, tangentRotation: f32) -> mat3x3<f32> {
    let basis = build_orthonormal_basis(N);
    let ang = tangentRotation * 2.0 * PI;
    let c = cos(ang);
    let s = sin(ang);
    let T = normalize(c * basis[0] + s * basis[1]);
    let B = cross(N, T);
    return mat3x3<f32>(T, B, N);
}

fn distribution_ggx_aniso(
    N: vec3<f32>,
    H: vec3<f32>,
    T: vec3<f32>,
    B: vec3<f32>,
    at: f32,
    ab: f32,
) -> f32 {
    let NdotH = max(dot(N, H), 0.0);
    let TdotH = dot(T, H);
    let BdotH = dot(B, H);
    let a2 = at * ab;
    let dx = ab * TdotH;
    let dy = at * BdotH;
    let dz = a2 * NdotH;
    let d2 = dx * dx + dy * dy + dz * dz;
    let b2 = a2 / max(d2, 1e-12);
    return a2 * b2 * b2 / PI;
}

fn v_ggx_correlated_aniso(
    at: f32,
    ab: f32,
    T: vec3<f32>,
    B: vec3<f32>,
    N: vec3<f32>,
    V: vec3<f32>,
    L: vec3<f32>,
    NdotV: f32,
    NdotL: f32,
) -> f32 {
    let TdotV = dot(T, V);
    let BdotV = dot(B, V);
    let TdotL = dot(T, L);
    let BdotL = dot(B, L);
    let lenV = length(vec3<f32>(at * TdotV, ab * BdotV, NdotV));
    let lenL = length(vec3<f32>(at * TdotL, ab * BdotL, NdotL));
    return 0.5 / max(NdotL * lenV + NdotV * lenL, 1e-5);
}

/**
 * Thin-film preview (Belcour/Barla-inspired): modulate base F0 with 1st-order
 * Airy interference for RGB wavelengths. Full spectral OPD tables remain optional.
 */
fn openpbr_thin_film_modulate_f0(
    baseF0: vec3<f32>,
    filmWeight: f32,
    thicknessNm: f32,
    filmIor: f32,
    cosTheta: f32,
) -> vec3<f32> {
    let w = clamp(filmWeight, 0.0, 1.0);
    if (w <= 1e-4 || thicknessNm <= 1e-3) { return baseF0; }
    let eta = max(filmIor, 1.0);
    let ct = clamp(cosTheta, 0.0, 1.0);
    let sin2t = (1.0 / (eta * eta)) * (1.0 - ct * ct);
    if (sin2t >= 1.0) {
        return mix(baseF0, vec3<f32>(1.0), w);
    }
    let cosT = sqrt(max(1.0 - sin2t, 0.0));
    let R0 = openpbr_dielectric_f0_scalar(eta);
    let R12 = R0 + (1.0 - R0) * pow(1.0 - ct, 5.0);
    let T121 = 1.0 - R12;
    let opd = 2.0 * eta * thicknessNm * cosT;
    let lambda = vec3<f32>(650.0, 550.0, 450.0);
    // Optical phase for path difference (Belcour/Barla OPD in nm).
    let phi = (2.0 * PI * opd) / lambda;
    let R23 = clamp(baseF0, vec3<f32>(1e-5), vec3<f32>(0.9999));
    let R123 = clamp(vec3<f32>(R12) * R23, vec3<f32>(1e-5), vec3<f32>(0.9999));
    let r123 = sqrt(R123);
    let Rs = (T121 * T121) * R23 / max(vec3<f32>(1.0) - R123, vec3<f32>(1e-4));
    // Airy series m=1,2 (cos terms) — Belcour preview without XYZ sensitivity tables.
    var I = vec3<f32>(R12) + Rs;
    var Cm = Rs - T121;
    Cm = Cm * r123;
    I = I + Cm * (2.0 * cos(phi));
    Cm = Cm * r123;
    I = I + Cm * (2.0 * cos(2.0 * phi));
    return mix(baseF0, clamp(I, vec3<f32>(0.0), vec3<f32>(1.5)), w);
}

/** Charlie-like fuzz (Zeltner) lobe used above the coat — soft retro-reflection. */
fn openpbr_fuzz_f_cos(
    N: vec3<f32>,
    V: vec3<f32>,
    L: vec3<f32>,
    fuzzWeight: f32,
    fuzzColor: vec3<f32>,
    fuzzRoughness: f32,
) -> vec3<f32> {
    let w = clamp(fuzzWeight, 0.0, 1.0);
    if (w <= 1e-5) { return vec3<f32>(0.0); }
    let NdotL = max(dot(N, L), 0.0);
    let NdotV = max(dot(N, V), 1e-4);
    if (NdotL <= 0.0) { return vec3<f32>(0.0); }
    let r = clamp(fuzzRoughness, 0.02, 1.0);
    // Soft inv-Ndot lobe (Charlie-inspired) — energy scaled by weight × color.
    let inv = pow(max(1.0 - NdotL, 0.0), mix(0.5, 4.0, r));
    return fuzzColor * (w * inv * NdotV * NdotL / PI);
}

/**
 * OpenPBR opaque stack on top of the Khronos layered lobe:
 * F82 metal tint, coat F0 from coat_ior + darkening, fuzz above coat,
 * Oren-Nayar-ish diffuse via base_diffuse_roughness, SSS albedo mix (preview).
 */
fn openpbr_layered_f_cos(
    mat: PathTracerMaterial,
    N: vec3<f32>,
    V: vec3<f32>,
    L: vec3<f32>,
    F0: vec3<f32>,
    F90: vec3<f32>,
    baseColor: vec3<f32>,
    metallic: f32,
    roughness: f32,
    clearcoat: f32,
    clearcoatRoughness: f32,
) -> vec3<f32> {
    let NdotL = dot(N, L);
    let NdotV = max(dot(N, V), 1e-4);
    if (NdotL <= 0.0) { return vec3<f32>(0.0); }

    let hRaw = L + V;
    let hLen = length(hRaw);
    if (hLen < 1e-6) { return vec3<f32>(0.0); }
    let H = hRaw / hLen;
    let VdotH = clamp(dot(V, H), 0.0, 1.0);
    let r = clamp(roughness, 0.04, 1.0);
    let m = clamp(metallic, 0.0, 1.0);

    // Thin-film modulates the interface F0 (pearl / soap bubble).
    var F0eff = F0;
    let filmW = mat.openpbrCoatExt.w;
    if (filmW > 1e-4) {
        F0eff = openpbr_thin_film_modulate_f0(
            F0, filmW, mat.openpbrThinFilmFuzz.x, mat.openpbrThinFilmFuzz.y, VdotH
        );
    }

    let aniso = clamp(mat.openpbrBase.z, 0.0, 1.0);
    var D: f32;
    var Vg: f32;
    if (aniso > 1e-4) {
        let axy = openpbr_alpha_xy(r, aniso);
        let frame = openpbr_tangent_frame(N, mat.openpbrBase.w);
        D = distribution_ggx_aniso(N, H, frame[0], frame[1], axy.x, axy.y);
        Vg = v_ggx_correlated_aniso(axy.x, axy.y, frame[0], frame[1], N, V, L, NdotV, NdotL);
    } else {
        D = distribution_ggx(N, H, r);
        Vg = v_ggx_correlated(NdotV, NdotL, r);
    }
    let F = fresnel_schlick_f90(VdotH, F0eff, F90);

    let ab = ggx_directional_albedo_ab(NdotV, r);
    let eMs = 1.0 - clamp(ab.x + ab.y, 0.0, 1.0);
    let fAvg = F0eff + (F90 - F0eff) * (1.0 / 21.0);
    let msScale = vec3<f32>(1.0) / max(vec3<f32>(1.0) - fAvg * eMs, vec3<f32>(1e-4));
    let fSpec = D * Vg * F * msScale;
    let maxF = max(F.x, max(F.y, F.z));
    let kD = (1.0 - maxF) * (1.0 - m);

    // EON preview: base_diffuse_roughness softens the Lambert cosine (full EON tables later).
    let diffRough = clamp(mat.openpbrBase.y, 0.0, 1.0);
    var diffAlbedo = baseColor;
    let sssW = clamp(mat.openpbrFuzzColor.w, 0.0, 1.0);
    if (sssW > 1e-4) {
        // Preview SSS: pull diffuse toward subsurface_color (random-walk later).
        diffAlbedo = mix(diffAlbedo, mat.openpbrSubsurface.xyz, sssW * 0.55);
    }
    let nlDiff = mix(NdotL, pow(NdotL, 1.0 + diffRough), diffRough);
    let diffTerm = diffAlbedo * (kD / PI) * nlDiff;
    var baseFCos = fSpec * NdotL + diffTerm;

    let cc = clamp(clearcoat, 0.0, 1.0);
    if (cc > 1e-5) {
        let coatIor = max(mat.openpbrCoat.w, 1.0);
        let coatF0 = openpbr_dielectric_f0_scalar(coatIor);
        let rcc = clamp(clearcoatRoughness, 0.04, 1.0);
        let Dcc = distribution_ggx(N, H, rcc);
        let Vcc = v_ggx_correlated(NdotV, NdotL, rcc);
        let fccVh = coatF0 + (1.0 - coatF0) * pow(1.0 - VdotH, 5.0);
        let fccNv = coatF0 + (1.0 - coatF0) * pow(1.0 - clamp(NdotV, 0.0, 1.0), 5.0);
        let fccNl = coatF0 + (1.0 - coatF0) * pow(1.0 - clamp(NdotL, 0.0, 1.0), 5.0);
        let darken = clamp(mat.openpbrCoatExt.x, 0.0, 1.0);
        let coatTint = mix(vec3<f32>(1.0), mat.openpbrCoat.xyz, cc * darken);
        let baseAtten = (1.0 - cc * fccNv) * (1.0 - cc * fccNl);
        baseFCos = baseFCos * baseAtten * coatTint + vec3<f32>(cc * Dcc * Vcc * fccVh * NdotL);
    }

    // Fuzz sits above the coat (OpenPBR stack order).
    let fuzzW = mat.openpbrThinFilmFuzz.z;
    let fuzzR = mat.openpbrThinFilmFuzz.w;
    baseFCos += openpbr_fuzz_f_cos(N, V, L, fuzzW, mat.openpbrFuzzColor.xyz, fuzzR);
    return baseFCos;
}

/** Opaque f·cos dispatcher: OpenPBR stack vs Khronos layered. */
fn shade_opaque_f_cos(
    mat: PathTracerMaterial,
    bsdfKind: u32,
    N: vec3<f32>,
    V: vec3<f32>,
    L: vec3<f32>,
    F0: vec3<f32>,
    F90: vec3<f32>,
    baseColor: vec3<f32>,
    metallic: f32,
    roughness: f32,
    clearcoat: f32,
    clearcoatRoughness: f32,
) -> vec3<f32> {
    if (bsdfKind == BSDF_OPENPBR) {
        return openpbr_layered_f_cos(
            mat, N, V, L, F0, F90, baseColor, metallic, roughness, clearcoat, clearcoatRoughness
        );
    }
    return layered_opaque_f_cos(
        N, V, L, F0, F90, baseColor, metallic, roughness, clearcoat, clearcoatRoughness
    );
}

/** Adjust metal F90 for OpenPBR F82-tint (specular.yzw). */
fn openpbr_adjust_f90(mat: PathTracerMaterial, metallic: f32, F0: vec3<f32>, F90: vec3<f32>) -> vec3<f32> {
    if (metallic < 0.5) { return F90; }
    return openpbr_schlick_f90_from_f82(F0, clamp(mat.specular.yzw, vec3<f32>(0.0), vec3<f32>(1.0)));
}

fn backplate_enabled() -> bool {
    return pathTracerEnv[BACKPLATE] > 0.5;
}

/** Screen gradient. Stretching 0.5 is linear (exponent 1), matching pathTracerBackplate.ts. */
fn backplate_color(uv: vec2<f32>) -> vec3<f32> {
    let b = BACKPLATE;
    let startC = vec3<f32>(pathTracerEnv[b + 1u], pathTracerEnv[b + 2u], pathTracerEnv[b + 3u]);
    let finalC = vec3<f32>(pathTracerEnv[b + 4u], pathTracerEnv[b + 5u], pathTracerEnv[b + 6u]);
    let startP = vec2<f32>(pathTracerEnv[b + 7u], pathTracerEnv[b + 8u]);
    let finalP = vec2<f32>(pathTracerEnv[b + 9u], pathTracerEnv[b + 10u]);
    let delta = finalP - startP;
    let len2 = dot(delta, delta);
    var t = 0.0;
    if (len2 > 1e-12) {
        t = clamp(dot(uv - startP, delta) / len2, 0.0, 1.0);
        let expn = clamp(pathTracerEnv[b + 11u], 0.025, 4.0) * 2.0;
        t = pow(t, expn);
    }
    return mix(startC, finalC, t);
}

fn shadow_catcher_factor(occ: vec3<f32>, unocc: vec3<f32>, cutoff: f32) -> f32 {
    let lu = dot(unocc, vec3<f32>(0.2126, 0.7152, 0.0722));
    if (lu <= 1e-6) { return 1.0; }
    let lo = dot(occ, vec3<f32>(0.2126, 0.7152, 0.0722));
    let ratio = clamp(lo / lu, 0.0, 1.0);
    let c = clamp(cutoff, 0.0, 1.0);
    return mix(ratio, 1.0, c);
}

struct CatcherIrradiance {
    occ: vec3<f32>,
    unocc: vec3<f32>,
}

/** Occluded and unoccluded irradiance (N·L · Li). The ratio is the shadow. */
fn catcher_irradiance(
    hitPos: vec3<f32>,
    N: vec3<f32>,
    envLayer: u32,
    pixel: vec2<u32>,
    frameIdx: u32,
    count: u32,
    useBvh: bool,
    useTlas: bool,
    root: u32,
    nodeCount: u32,
    sceneFlags: u32,
    shadowsOn: bool,
    sunAngular: f32,
    softSun: bool,
) -> CatcherIrradiance {
    var occ = vec3<f32>(0.0);
    var unocc = vec3<f32>(0.0);
    let origin = hitPos + N * surface_bias(length(hitPos));
    let lightCount = min(sceneLights.lightCount, min(64u, arrayLength(&sceneLights.lights)));
    for (var li = 0u; li < lightCount; li++) {
        let rawLight = sceneLights.lights[li];
        let lightType = u32(rawLight.colorAndType.w + 0.1);
        var L = vec3<f32>(0.0, 1.0, 0.0);
        var radiance = rawLight.colorAndType.rgb * rawLight.dirAndIntensity.w;
        var lightT = 1e10;
        if (lightType == 3u) {
            let areaSamp = sample_area_light(rawLight, hitPos, rand2(pixel, frameIdx * 431u + li * 17u + 3u));
            if (areaSamp.valid == 0u) { continue; }
            L = areaSamp.dir;
            radiance = areaSamp.radiance;
            lightT = areaSamp.lightT;
        } else if (lightType == 0u) {
            L = normalize(-rawLight.dirAndIntensity.xyz);
            if (softSun && sunAngular > 0.0) {
                L = sample_cone_around(L, sunAngular, pixel, frameIdx * 401u + li);
            }
        } else {
            let offset = rawLight.positionAndRange.xyz - hitPos;
            let dist = length(offset);
            if (dist < 1e-4) { continue; }
            L = offset / dist;
            let range = rawLight.positionAndRange.w;
            var att = 1.0 / (dist * dist);
            if (range > 0.0) {
                let ratio = dist / range;
                att *= max(min(1.0 - ratio * ratio * ratio * ratio, 1.0), 0.0);
            }
            if (lightType == 2u) {
                let actualCos = dot(normalize(rawLight.dirAndIntensity.xyz), -L);
                if (actualCos <= rawLight.params.y) { continue; }
                if (actualCos < rawLight.params.x) {
                    let ang = (actualCos - rawLight.params.y) / max(rawLight.params.x - rawLight.params.y, 1e-4);
                    att *= ang * ang;
                }
            }
            radiance *= att;
            lightT = dist - 0.004;
        }
        let ndotl = max(dot(N, L), 0.0);
        if (ndotl <= 0.0) { continue; }
        let geo = radiance * ndotl;
        unocc += geo;
        if (shadowsOn) {
            occ += geo * shadow_transmittance(origin, L, count, useBvh, useTlas, root, nodeCount, sceneFlags, lightT);
        } else {
            occ += geo;
        }
    }
    if (envLayer < env_layer_count()) {
        for (var s = 0u; s < 2u; s++) {
            let r = rand2(pixel, frameIdx * 809u + s * 17u + 3u);
            let samp = sample_env(envLayer, r.x, r.y);
            let ndotl = max(dot(N, samp.dir), 0.0);
            if (samp.pdf > 1e-6 && ndotl > 0.0) {
                let w = env_equirect(envLayer, samp.dir) * ndotl / samp.pdf;
                unocc += w;
                if (shadowsOn) {
                    occ += w * shadow_transmittance(origin, samp.dir, count, useBvh, useTlas, root, nodeCount, sceneFlags, 1e10);
                } else {
                    occ += w;
                }
            }
        }
    }
    var out: CatcherIrradiance;
    out.occ = occ;
    out.unocc = unocc;
    return out;
}
