/**
 * Path trace compute: PBR metallic-roughness (GGX), albedo / ORM / normal / emissive (11 texture slots; WebGPU sampled limit).
 * Optional: BVH acceleration, cubemap IBL (renderer environment), soft sun, GGX reflection sampling,
 * normal map scale (glTF), first-hit guide buffer for denoising.
 *
 * Thin transmission: stochastic ray continuation through the surface (approximation; no BTDF).
 * Bind group 0: FrameUniforms + LightBuffer (same layout as raster; binding 1 unused here). Bind group 1: scene + textures + BVH + env.
 */

struct FrameUniforms {
    projectionMatrix: mat4x4<f32>,
    viewMatrix: mat4x4<f32>,
    inverseViewProjectionMatrix: mat4x4<f32>,
    cameraPosition: vec3<f32>,
    lightMatrix: mat4x4<f32>,
    lightDirection: vec3<f32>,
    lightColor: vec3<f32>,
    ambientLightIntensity: f32,
    debugViewMode: u32,
    totalTime: f32,
    _padding1: f32,
    cascadeSplits: vec4<f32>,
}

/** Same layout as `sceneLights` @ binding(1) on frame bind group (see structs.wgsl / PipelineLayoutFactory.frameLayout). Required so the compute pipeline matches that layout when using `useFrameUniforms`. */
struct LightData {
    positionAndRange: vec4<f32>,
    dirAndIntensity: vec4<f32>,
    colorAndType: vec4<f32>,
    params: vec4<f32>,
    tangentAndShape: vec4<f32>,
}

struct LightBuffer {
    ambientColor: vec4<f32>,
    lightCount: u32,
    _pad1: u32,
    _pad2: u32,
    _pad3: u32,
    lights: array<LightData>,
}

struct BvhNode {
    bmin: vec3<f32>,
    left: u32,
    bmax: vec3<f32>,
    right: u32,
}

/** Phase 1b: one transformable mesh reference (144 bytes = array stride, must match CPU PATH_TRACER_INSTANCE_BYTES). */
struct PathTracerInstance {
    worldFromObject: mat4x4<f32>,
    objectFromWorld: mat4x4<f32>,
    triBase: u32,
    triCount: u32,
    blasRoot: u32,
    _pad: u32,
}

/** One material record (208 bytes, must match CPU PATH_TRACER_MATERIAL_FLOATS / PATH_TRACER_MATERIAL_FIELD). */
struct PathTracerMaterial {
    /** x texSlot (255 = none), y bsdfKind, z envSlot, w alpha (0 opaque, >0 mask cutoff, <0 blend) */
    header: vec4<f32>,
    /** x specularFactor, yzw specularColor (OpenPBR: specular_weight + specular_color / F82) */
    specular: vec4<f32>,
    /** x transmission, y opacity, z ior, w dispersion */
    transmission: vec4<f32>,
    /** xyz attenuationColor, w attenuationDistance (0 = none) */
    attenuation: vec4<f32>,
    /** x clearcoat, y clearcoatRoughness, z catcherReflect, w shadowCatcherCutoff */
    extra: vec4<f32>,
    /** OpenPBR: x base_weight, y base_diffuse_roughness, z specular_roughness_anisotropy, w tangent_rotation */
    openpbrBase: vec4<f32>,
    /** OpenPBR: xyz coat_color, w coat_ior */
    openpbrCoat: vec4<f32>,
    /** OpenPBR: x coat_darkening, y coat_roughness_anisotropy, z thin_walled, w thin_film_weight */
    openpbrCoatExt: vec4<f32>,
    /** OpenPBR: x thin_film_thickness_nm, y thin_film_ior, z fuzz_weight, w fuzz_roughness */
    openpbrThinFilmFuzz: vec4<f32>,
    /** OpenPBR: xyz fuzz_color, w subsurface_weight */
    openpbrFuzzColor: vec4<f32>,
    /** OpenPBR: xyz subsurface_color, w subsurface_radius */
    openpbrSubsurface: vec4<f32>,
    /** OpenPBR: xyz subsurface_radius_scale, w subsurface_scatter_anisotropy */
    openpbrSubsurfaceExt: vec4<f32>,
    /** OpenPBR: xyz transmission_scatter, w transmission_scatter_anisotropy */
    openpbrTransScatter: vec4<f32>,
}

@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(1) var<storage, read> sceneLights: LightBuffer;

@group(1) @binding(1) var<storage, read> triangles: array<f32>;
@group(1) @binding(2) var<storage, read> pathTracerParams: array<u32>;
@group(1) @binding(3) var pathTraceOutput: texture_storage_2d<rgba32float, write>;
@group(1) @binding(4) var pathTraceAccumRead: texture_2d<f32>;
@group(1) @binding(5) var pathTraceAccumWrite: texture_storage_2d<rgba32float, write>;
@group(1) @binding(6) var<storage, read> pathTracerEnv: array<f32>;
@group(1) @binding(7) var<storage, read> pathTracerTexSlotFlags: array<u32>;

/** One layer per textured material. Bindings 12–51 are unused (storage stays at 52+). */
@group(1) @binding(8) var tAlbedo: texture_2d_array<f32>;
@group(1) @binding(9) var tOrm: texture_2d_array<f32>;
@group(1) @binding(10) var tNormal: texture_2d_array<f32>;
@group(1) @binding(11) var tEmissive: texture_2d_array<f32>;

@group(1) @binding(52) var<storage, read> pathTracerMatFactors: array<f32, 256>;
@group(1) @binding(53) var<storage, read> pathTracerInstances: array<PathTracerInstance>;
@group(1) @binding(54) var<storage, read> pathTracerBvhNodes: array<BvhNode>;
@group(1) @binding(56) var pathTracerSampler: sampler;
@group(1) @binding(57) var<storage, read> pathTracerTileInfo: array<u32>;
@group(1) @binding(58) var envCubemap: texture_cube<f32>;
@group(1) @binding(59) var pathTraceGuide: texture_storage_2d<rgba16float, write>;
@group(1) @binding(60) var pathTraceAlbedo: texture_storage_2d<rgba16float, write>;
@group(1) @binding(61) var<storage, read> pathTracerMaterials: array<PathTracerMaterial>;
@group(1) @binding(63) var pathTraceObjectId: texture_storage_2d<rgba16float, write>;
/**
 * Previous-frame full-res AOVs (composites) for progressive averaging. Object id has no "prev"
 * binding: a=0 in pathTraceObjectId means TileComposite keeps the composite value.
 */
@group(1) @binding(64) var pathTraceAlbedoPrev: texture_2d<f32>;
@group(1) @binding(65) var pathTraceGuidePrev: texture_2d<f32>;
struct EmissiveEntry {
    tri: u32,
    inst: u32,
    cdf: f32,
    area: f32,
}
struct EmissiveCatalog {
    count: u32,
    total_power: f32,
    _pad0: u32,
    _pad1: u32,
    entries: array<EmissiveEntry>,
}
@group(1) @binding(74) var<storage, read> pathTracerEmissive: EmissiveCatalog;

const FLOATS_PER_TRIANGLE = 57u;
const MAX_MAT_TEX_SLOTS = 256u;
/** Same value as PATH_TRACER_TEX_FLAG_ORM_UV1 (texture slot flags buffer). */
const TEX_FLAG_ORM_UV1 = 32u;
/** Same value as PATH_TRACER_TEX_FLAG_EMISSIVE_UV1 (texture slot flags buffer). */
const TEX_FLAG_EMISSIVE_UV1 = 64u;
/** Phase 3: pipeline override — Interactive uses 2, Refining/Converged use 4. */
override MAX_BOUNCES: u32 = 4u;
/** Phase 3: cheaper Interactive path (no AO / soft sun / ORM+emissive tex / mirror loops). */
override PREVIEW_MODE: bool = false;
const PI = 3.14159265359;
const AO_RAYS = 8u;
const AO_RADIUS = 0.8;
const AO_STRENGTH = 0.5;
const MAT_SLOT_NONE = 65535u;
/** Triangle leaf: high bit set, low bits = triangle count (1–4). `right` = first triangle. */
const BVH_TRI_LEAF_BIT = 0x80000000u;
/** TLAS leaf: `right` = instance index. Tested before the triangle-leaf bit (0xfffffffe has that bit set). */
const BVH_INSTANCE_LEAF = 0xfffffffeu;
const FLAG_USE_BVH = 1u;
const FLAG_ENV_CUBEMAP = 2u;
const FLAG_SOFT_SUN = 4u;
const FLAG_GUIDED_DENOISE = 8u;
const FLAG_SOFT_SUN_EXTRA = 16u;
const FLAG_GGX_REFLECTION = 32u;
/** Primary miss: no sky/HDRI; accumulate straight-alpha coverage in .a (RGB premultiplied). */
const FLAG_TRANSPARENT_BG = 64u;
/** Phase 1b two-level traversal (TLAS + BLAS). */
const FLAG_USE_TLAS = 128u;
/** Studio override: shade KHR_materials_unlit as matte diffuse instead of constant baseColor. */
const FLAG_UNLIT_AS_DIFFUSE = 256u;

/** Set by two-level closest-hit; used to transform object-space shading attributes. */
var<private> hit_instance_index: u32 = 0u;
/** Total per-path radiance cap after AO; per-bounce clamps do not limit their sum. */
const FIREFLY_MAX_SAMPLE_LUMINANCE = 64.0;
/** Running-average ceiling (catches numerical spikes; keeps composite/denoise stable). */
const FIREFLY_MAX_ACCUM_LUMINANCE = 56.0;

/** Traversal, BSDF and environment helpers. Bindings above stay in this file. */
#include "path_trace_common.wgsl"

/**
 * In transparent-background mode (`FLAG_TRANSPARENT_BG`), `pathTraceAccumWrite.a` (`rgba32float`)
 * packs both per-pixel integer sample count (`spp >= 1`) and premultiplied coverage (`[0, 1]`)
 * as `f32(spp) + 0.5 * clamp(coverage, 0.0, 1.0)`. Cleared state (`0.0`) decodes to `spp == 0u`.
 * `pathTraceOutput.a` continues to store pure coverage in `[0, 1]` (or `-1.0` for untraced Bayer holes).
 */
fn pack_transparent_accum_a(spp: u32, coverage: f32) -> f32 {
    return f32(spp) + 0.5 * clamp(coverage, 0.0, 1.0);
}

fn unpack_transparent_accum_spp(rawA: f32) -> u32 {
    if (rawA < 1.0) {
        return 0u;
    }
    return u32(floor(rawA));
}

fn unpack_transparent_accum_coverage(rawA: f32) -> f32 {
    if (rawA < 1.0) {
        return 0.0;
    }
    return clamp((rawA - floor(rawA)) * 2.0, 0.0, 1.0);
}

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let tileW = pathTracerTileInfo[4];
    let tileH = pathTracerTileInfo[5];
    let bufDims = textureDimensions(pathTraceOutput);

    let progressiveMode = pathTracerTileInfo[11];
    let spatialStride = max(pathTracerTileInfo[8], 1u);
    let spatialOx = pathTracerTileInfo[9];
    let spatialOy = pathTracerTileInfo[10];

    // Progressive: the dispatch covers only the Bayer sublattice, so gid maps to
    // pixel gid*stride+offset. Tile mode dispatches the full buffer; gid is the pixel.
    let emissiveHold = select(0u, 1u, pathTracerEmissive.count == 0xFFFFFFFFu);
    let px = select(gid.x, gid.x * spatialStride + spatialOx, progressiveMode != 0u) + emissiveHold;
    let py = select(gid.y, gid.y * spatialStride + spatialOy, progressiveMode != 0u);

    // Tile mode: threads outside the active tile clear the rest of the full-frame buffer.
    if (progressiveMode == 0u && (gid.x >= tileW || gid.y >= tileH)) {
        if (gid.x < bufDims.x && gid.y < bufDims.y) {
            let outside = vec2<i32>(i32(gid.x), i32(gid.y));
            textureStore(pathTraceOutput, outside, vec4<f32>(0.0));
            textureStore(pathTraceAccumWrite, outside, vec4<f32>(0.0));
            textureStore(pathTraceGuide, outside, vec4<f32>(0.0));
            textureStore(pathTraceAlbedo, outside, vec4<f32>(0.0));
            textureStore(pathTraceObjectId, outside, vec4<f32>(0.0));
        }
        return;
    }
    if (px >= tileW || py >= tileH) {
        return;
    }

    let p = vec2<i32>(i32(px), i32(py));
    let globalPixel = vec2<u32>(pathTracerTileInfo[0] + px, pathTracerTileInfo[1] + py);
    let fullSize = vec2<f32>(f32(pathTracerTileInfo[2]), f32(pathTracerTileInfo[3]));

    let resetAccum = pathTracerParams[0];
    let shadowsOn  = pathTracerParams[1];
    let rawFrameIdx = pathTracerParams[2];
    let maxSamples = pathTracerParams[3];
    let maxMirrorBounces = pathTracerParams[4];
    let enableGI = pathTracerParams[5];
    let enableAORaw = pathTracerParams[6];
    let enableReflection = pathTracerParams[7];
    let traceThisFrame = pathTracerParams[8];
    var featureFlags = pathTracerParams[9];
    let bvhNodeCount = pathTracerParams[10];
    let bvhRoot = pathTracerParams[11];
    let envIblIntensityRaw = bitcast<f32>(pathTracerParams[13]);
    // Backward-safe: if params[13] is absent / zero-initialized, keep legacy behavior (1.0).
    let envIblIntensity = max(select(envIblIntensityRaw, 1.0, pathTracerParams[13] == 0u), 0.0);

    // Preview: drop AO, soft sun, and mirror bounce budget (albedo textures stay).
    let enableAO = select(enableAORaw, 0u, PREVIEW_MODE);
    let maxMirrorBouncesEff = select(maxMirrorBounces, 0u, PREVIEW_MODE);
    if (PREVIEW_MODE) {
        featureFlags = featureFlags & ~(FLAG_SOFT_SUN | FLAG_SOFT_SUN_EXTRA);
    }
    let transparentBg = (featureFlags & FLAG_TRANSPARENT_BG) != 0u;

    // Untraced progressive pixels are not dispatched. Tile mode may skip a whole frame.
    if (traceThisFrame == 0u) {
        if (resetAccum != 0u) {
            if (progressiveMode != 0u) {
                // Progressive: a < 0 marks an untraced Bayer hole (distinct from transparent sky a == 0).
                textureStore(pathTraceOutput, p, vec4<f32>(0.0, 0.0, 0.0, -1.0));
                textureStore(pathTraceAccumWrite, p, vec4<f32>(0.0));
            } else if (transparentBg) {
                textureStore(pathTraceOutput, p, vec4<f32>(0.0));
                textureStore(pathTraceAccumWrite, p, vec4<f32>(0.0));
            } else {
                textureStore(pathTraceOutput, p, vec4<f32>(0.1, 0.1, 0.15, 1.0));
                textureStore(pathTraceAccumWrite, p, vec4<f32>(0.1, 0.1, 0.15, 1.0));
            }
            textureStore(pathTraceGuide, p, vec4<f32>(0.0));
            textureStore(pathTraceAlbedo, p, vec4<f32>(0.0));
            textureStore(pathTraceObjectId, p, vec4<f32>(0.0));
        } else {
            let prev = textureLoad(pathTraceAccumRead, p, 0);
            var prevOut = prev;
            if (transparentBg) {
                if (prev.a < 1.0) {
                    prevOut = select(vec4<f32>(0.0), vec4<f32>(0.0, 0.0, 0.0, -1.0), progressiveMode != 0u);
                } else {
                    prevOut = vec4<f32>(prev.rgb, unpack_transparent_accum_coverage(prev.a));
                }
            } else if (progressiveMode != 0u && prev.a < 0.5) {
                prevOut = vec4<f32>(0.0, 0.0, 0.0, -1.0);
            }
            textureStore(pathTraceOutput, p, prevOut);
            textureStore(pathTraceAccumWrite, p, prev);
            let pG = vec2<i32>(i32(globalPixel.x), i32(globalPixel.y));
            textureStore(pathTraceAlbedo, p, textureLoad(pathTraceAlbedoPrev, pG, 0));
            textureStore(pathTraceGuide, p, textureLoad(pathTraceGuidePrev, pG, 0));
            textureStore(pathTraceObjectId, p, vec4<f32>(0.0));
        }
        return;
    }

    let count = get_triangle_count();
    if (count == 0u) {
        if (transparentBg) {
            textureStore(pathTraceOutput, p, vec4<f32>(0.0));
            textureStore(pathTraceAccumWrite, p, vec4<f32>(0.0, 0.0, 0.0, pack_transparent_accum_a(1u, 0.0)));
        } else {
            textureStore(pathTraceOutput, p, vec4<f32>(0.1, 0.1, 0.15, 1.0));
            textureStore(pathTraceAccumWrite, p, vec4<f32>(0.1, 0.1, 0.15, 1.0));
        }
        textureStore(pathTraceGuide, p, vec4<f32>(0.0));
        textureStore(pathTraceAlbedo, p, vec4<f32>(0.0));
        textureStore(pathTraceObjectId, p, vec4<f32>(0.0));
        return;
    }

    let prevPix = textureLoad(pathTraceAccumRead, p, 0);
    var prevSpp = 0u;
    var sampleCount = 1u;
    var prev = vec3<f32>(0.0);
    var prevA = 0.0;
    if (transparentBg) {
        if (resetAccum == 0u) {
            prevSpp = unpack_transparent_accum_spp(prevPix.a);
        }
        sampleCount = prevSpp + 1u;
        if (prevSpp > 0u) {
            prev = prevPix.rgb;
            prevA = unpack_transparent_accum_coverage(prevPix.a);
        }
    } else if (progressiveMode != 0u) {
        if (resetAccum == 0u) {
            prevSpp = u32(max(prevPix.a, 0.0));
        }
        sampleCount = prevSpp + 1u;
        if (prevSpp > 0u) {
            prev = prevPix.rgb;
        }
    } else {
        sampleCount = select(1u, rawFrameIdx, resetAccum == 0u);
        if (sampleCount > 1u && resetAccum == 0u) {
            prev = prevPix.rgb;
        }
    }

    if (maxSamples > 0u && sampleCount > maxSamples) {
        let cappedSpp = max(min(prevSpp, maxSamples), 1u);
        let convergedOutA = select(
            select(1.0, f32(cappedSpp), progressiveMode != 0u),
            prevA,
            transparentBg
        );
        let convergedAccumA = select(
            convergedOutA,
            pack_transparent_accum_a(cappedSpp, prevA),
            transparentBg
        );
        textureStore(pathTraceAccumWrite, p, vec4<f32>(prev, convergedAccumA));
        textureStore(pathTraceOutput, p, vec4<f32>(prev, convergedOutA));
        let pConv = vec2<i32>(i32(globalPixel.x), i32(globalPixel.y));
        textureStore(pathTraceAlbedo, p, textureLoad(pathTraceAlbedoPrev, pConv, 0));
        textureStore(pathTraceGuide, p, textureLoad(pathTraceGuidePrev, pConv, 0));
        textureStore(pathTraceObjectId, p, vec4<f32>(0.0));
        return;
    }

    // Walk consecutive R2 low-discrepancy indices 1..maxSamples per pixel in progressive mode.
    let frameIdx = select(rawFrameIdx, sampleCount, progressiveMode != 0u);

    let useBvh = ((featureFlags & FLAG_USE_BVH) != 0u) && (bvhNodeCount > 0u);
    let useTlas = ((featureFlags & FLAG_USE_TLAS) != 0u) && useBvh && (get_instance_count() > 0u);

    let jitter = rand2(globalPixel, frameIdx) - 0.5;
    let uvPix = (vec2<f32>(globalPixel) + 0.5 + jitter) / fullSize;
    let ndc = vec4<f32>(uvPix.x * 2.0 - 1.0, 1.0 - uvPix.y * 2.0, 0.0, 1.0);
    let worldPos = frame.inverseViewProjectionMatrix * ndc;
    let worldPos3 = worldPos.xyz / worldPos.w;

    var currentRo = frame.cameraPosition;
    var currentRd = normalize(worldPos3 - currentRo);

    let sunAngularRadius = max(bitcast<f32>(pathTracerParams[19]), 0.0);

    var color = vec3<f32>(0.0);
    var throughput = vec3<f32>(1.0);
    var firstHitAo = 0.0;
    var mirrorBounces = 0u;
    var sampleAlpha = 1.0;
    var aovAlbedo = vec3<f32>(0.0);
    var aovNormalEnc = vec3<f32>(0.0);
    var aovDepth = 0.0;
    var aovObjectId = 0.0;
    var aovValid = false;

    // Bounce budgets (pathTracerBounceBudget.ts). 0 = buffer from an older build: legacy MAX_BOUNCES.
    let budget = pathTracerParams[16];
    var diffuseLimit = budget & 0xffu;
    var glossyLimit = (budget >> 8u) & 0xffu;
    var opaqueLimit = (budget >> 16u) & 0xffu;
    var totalLimit = min(budget >> 24u, 31u);
    if (budget == 0u) {
        diffuseLimit = MAX_BOUNCES;
        glossyLimit = MAX_BOUNCES;
        opaqueLimit = MAX_BOUNCES;
        totalLimit = MAX_BOUNCES;
    }
    if (PREVIEW_MODE) {
        diffuseLimit = min(diffuseLimit, MAX_BOUNCES);
        glossyLimit = min(glossyLimit, MAX_BOUNCES);
        opaqueLimit = min(opaqueLimit, MAX_BOUNCES);
        totalLimit = min(totalLimit, MAX_BOUNCES + 6u);
    }
    let maxRadianceRaw = bitcast<f32>(pathTracerParams[17]);
    let maxSampleLum = select(
        FIREFLY_MAX_SAMPLE_LUMINANCE,
        maxRadianceRaw,
        pathTracerParams[17] != 0u && maxRadianceRaw > 0.0
    );
    let sceneFlags = pathTracerParams[18];
    var diffuseCount = 0u;
    var glossyCount = 0u;
    /** Hero wavelength (nm) once a dispersive refraction happened; 0 = RGB path. */
    var heroLambda = 0.0;
    /** Environment slot carried by the ray (the surface it last left). */
    var pathEnv = 0u;
    var carryPdf = false;
    var carryN = vec3<f32>(0.0, 1.0, 0.0);
    var carryV = vec3<f32>(0.0, 0.0, 1.0);
    var carryRough = 0.5;
    var carryCcRough = 0.04;
    var carryLobeProbs = vec3<f32>(0.0, 0.0, 1.0);
    var carryBsdfPdf = 0.0;

    for (var bounce = 0u; bounce <= totalLimit; bounce++) {
        let hitPack = trace_closest_scene(currentRo, currentRd, count, useBvh, useTlas, bvhRoot, bvhNodeCount);
        let hitDist = hitPack.x;
        let hitBu = hitPack.y;
        let hitBv = hitPack.z;
        let hitTri = u32(hitPack.w);

        var hitN = vec3<f32>(0.0, 1.0, 0.0);
        var hitTan = vec3<f32>(1.0, 0.0, 0.0);
        var hitBin = vec3<f32>(0.0, 0.0, 1.0);
        if (hitDist > 0.0 && hitDist < 1e9) {
            let norms = get_triangle_normals(hitTri);
            let tangs = get_triangle_tangents(hitTri);
            let bitans = get_triangle_bitangents(hitTri);
            let bw = 1.0 - hitBu - hitBv;
            hitN = normalize(norms[0] * bw + norms[1] * hitBu + norms[2] * hitBv);
            hitTan = tangs[0] * bw + tangs[1] * hitBu + tangs[2] * hitBv;
            hitBin = bitans[0] * bw + bitans[1] * hitBu + bitans[2] * hitBv;
            if (useTlas) {
                let inst = pathTracerInstances[hit_instance_index];
                hitN = transform_normal_object_to_world(inst.objectFromWorld, hitN);
                hitTan = normalize(transform_dir_mat4(inst.worldFromObject, hitTan));
                hitBin = normalize(transform_dir_mat4(inst.worldFromObject, hitBin));
            }
        }

        if (hitDist < 0.0 || hitDist >= 1e9) {
            if (bounce == 0u && (featureFlags & FLAG_TRANSPARENT_BG) != 0u) {
                sampleAlpha = 0.0;
                break;
            }
            if (bounce == 0u && backplate_enabled()) {
                let plate = backplate_color((vec2<f32>(globalPixel) + 0.5) / fullSize);
                color += firefly_clamp_contrib(throughput * plate, 70.0);
                aovAlbedo = plate;
                aovNormalEnc = vec3<f32>(0.5, 1.0, 0.5);
                aovDepth = 1.0;
                aovValid = true;
                break;
            }
            var missLi: vec3<f32>;
            if (pathEnv < env_layer_count()) {
                let rd = normalize(currentRd);
                missLi = env_equirect(pathEnv, rd);
                if (carryPdf) {
                    // Opaque NEE already integrated the softboxes. Weight only the panorama.
                    let pdfB = layered_bsdf_mixture_pdf(
                        carryN, carryV, rd, carryRough, carryCcRough,
                        carryLobeProbs.x, carryLobeProbs.y, carryLobeProbs.z
                    );
                    let pdfE = env_pdf(pathEnv, rd);
                    missLi *= pdfB / max(pdfB + pdfE, 1e-6);
                } else {
                    // Dielectric miss: the ray is the sample. Softboxes are not in the equirect.
                    missLi += softbox_emission(pathEnv, rd);
                }
            } else if ((featureFlags & FLAG_ENV_CUBEMAP) != 0u) {
                let rd = normalize(currentRd);
                missLi = env_sample(rd, envIblIntensity);
                if (carryPdf && !PREVIEW_MODE) {
                    let pdfE = max(dot(carryN, rd), 0.0) / PI;
                    missLi *= mis_balance_power(carryBsdfPdf, pdfE);
                }
            } else {
                missLi = sky_color(currentRd);
            }
            color += firefly_clamp_contrib(throughput * missLi, 70.0);
            break;
        }

        let hitPos = currentRo + currentRd * hitDist;
        let hitMat = pathTracerMaterials[get_triangle_material_index(hitTri)];
        let incomingEnv = pathEnv;
        pathEnv = min(u32(hitMat.header.z + 0.5), 1u);
        if (u32(hitMat.header.y + 0.5) == BSDF_SHADOW_CATCHER && bounce > 0u) {
            pathEnv = incomingEnv;
            currentRo = hitPos + currentRd * 0.01;
            continue;
        }
        let matSlot = material_tex_slot(hitMat);
        let uvs = get_triangle_uvs(hitTri);
        let uvs1 = get_triangle_uvs1(hitTri);
        let cover = surface_coverage(hitMat, matSlot, hitBu, hitBv, uvs);
        if (cover < 1.0) {
            let passR = rand2(globalPixel, frameIdx * 17u + bounce * 13u + 3u).x;
            if (passR > cover) {
                currentRo = hitPos + currentRd * surface_bias(max(hitDist, length(hitPos)));
                continue;
            }
        }
        var N = build_shading_normal(matSlot, hitBu, hitBv, uvs, hitN, hitTan, hitBin);
        if (dot(N, currentRd) > 0.0) { N = -N; }
        let frontFace = dot(hitN, currentRd) < 0.0;
        let met0 = get_triangle_metallic(hitTri);
        let rough0 = get_triangle_roughness(hitTri);
        let baseF = get_triangle_base_color(hitTri);
        let emit0 = get_triangle_emissive(hitTri);

        var metallic: f32;
        var roughness: f32;
        if (PREVIEW_MODE) {
            // Interactive: factor-only MR; albedo + emissive textures remain active.
            metallic = met0;
            roughness = rough0;
        } else {
            let mr = eval_surface_scalar(matSlot, hitBu, hitBv, uvs, uvs1, met0, rough0);
            metallic = mr.x;
            roughness = mr.y;
        }
        let emissive = eval_surface_emissive(matSlot, hitBu, hitBv, uvs, uvs1, emit0);
        var baseColor = eval_surface_albedo(matSlot, hitBu, hitBv, uvs, baseF);
        let bsdfKind = u32(hitMat.header.y + 0.5);
        // OpenPBR: triangle factors are raw; apply base_weight here (maps stay unbaked).
        if (bsdfKind == BSDF_OPENPBR) {
            baseColor *= hitMat.openpbrBase.x;
        }
        if (bsdfKind == BSDF_UNLIT) {
            if ((featureFlags & FLAG_UNLIT_AS_DIFFUSE) == 0u) {
                if (bounce == 0u) {
                    color += throughput * baseColor;
                    if (!aovValid) {
                        aovAlbedo = baseColor;
                        aovNormalEnc = vec3<f32>(0.5, 0.5, 1.0);
                        aovDepth = min(hitDist * 0.02, 1.0);
                        aovObjectId = f32(hitTri + 1u);
                        aovValid = true;
                    }
                } else {
                    color += firefly_clamp_contrib(throughput * baseColor, 70.0);
                }
                break;
            }
            metallic = 0.0;
            roughness = 1.0;
        }

        if (bounce == 0u) {
            color += firefly_clamp_contrib(throughput * emissive, 120.0);
        } else if (frontFace) {
            var emitW = 1.0;
            if (carryRough >= 0.05) {
                let geoN = triangle_geo_normal_world(hitTri, select(0xFFFFFFFFu, hit_instance_index, useTlas));
                let pdfW = emissive_solid_pdf(hitTri, geoN, currentRo, hitPos);
                emitW = mis_balance_power(carryBsdfPdf, pdfW);
            }
            color += firefly_clamp_contrib(throughput * emissive * emitW * emissive_bounce_scale(), 120.0);
        }

        if (bounce == 0u && !aovValid) {
            aovAlbedo = baseColor;
            aovNormalEnc = N * 0.5 + 0.5;
            aovDepth = min(hitDist * 0.02, 1.0);
            aovObjectId = f32(hitTri + 1u);
            aovValid = true;
        }

        if (bounce == 0u && u32(hitMat.header.y + 0.5) == BSDF_SHADOW_CATCHER && backplate_enabled()) {
            let plate = backplate_color((vec2<f32>(globalPixel) + 0.5) / fullSize);
            let irr = catcher_irradiance(
                hitPos, N, pathEnv, globalPixel, frameIdx, count, useBvh, useTlas,
                bvhRoot, bvhNodeCount, sceneFlags, shadowsOn != 0u, sunAngularRadius,
                (featureFlags & FLAG_SOFT_SUN) != 0u
            );
            let factor = shadow_catcher_factor(irr.occ, irr.unocc, hitMat.extra.w);
            var caught = plate * factor;
            let reflectAmt = hitMat.extra.z;
            if (reflectAmt > 0.001) {
                let R = reflect(currentRd, N);
                var refl = sky_color(R);
                if (pathEnv < env_layer_count()) { refl = env_equirect(pathEnv, R); }
                caught += reflectAmt * refl;
            }
            color += firefly_clamp_contrib(throughput * caught, 70.0);
            aovAlbedo = plate;
            aovNormalEnc = N * 0.5 + 0.5;
            aovDepth = min(hitDist * 0.02, 1.0);
            aovValid = true;
            break;
        }

        // Dielectric (KHR transmission / LTR gems): Fresnel-weighted reflect or refract.
        // No NEE here. A later miss reads the linked softboxes (`softbox_emission`).
        let transmission = material_transmission_opacity(hitMat).x;
        let rSel = rand2(globalPixel, frameIdx * 131u + bounce * 9u + 17u);
        if (material_is_dielectric(hitMat, metallic) && rSel.x < transmission) {
            // OpenPBR thin-walled: no volume path / Beer–Lambert (entry≈exit).
            let openPbrThinWalled =
                bsdfKind == BSDF_OPENPBR && hitMat.openpbrCoatExt.z > 0.5;
            var volumeHitDist = hitDist;
            if (!frontFace && !openPbrThinWalled) {
                throughput *= beer_lambert(hitMat.attenuation.xyz, hitMat.attenuation.w, hitDist);
            }
            var ior = max(hitMat.transmission.z, 1.0);
            let dispersion = hitMat.transmission.w;
            if (!PREVIEW_MODE && dispersion > 0.0) {
                if (heroLambda == 0.0) {
                    heroLambda = mix(SPECTRAL_MIN_NM, SPECTRAL_MAX_NM, rSel.y);
                    throughput *= spectral_rgb_weight(heroLambda);
                }
                ior = dispersive_ior(ior, dispersion, heroLambda);
            }
            let eta = select(ior, 1.0 / ior, frontFace);
            let Vd = -currentRd;
            let roughDielectric = roughness > 0.02;
            var H = N;
            if (roughDielectric) {
                H = sample_vndf_half_vector(N, Vd, roughness, rand2(globalPixel, frameIdx * 211u + bounce * 23u + 5u));
                if (dot(Vd, H) <= 0.0) { H = N; }
            }
            let cosI = dot(Vd, H);
            let Fd = fresnel_dielectric(cosI, eta);
            let rF = rand2(globalPixel, frameIdx * 223u + bounce * 29u + 7u);
            var dielDir: vec3<f32>;
            if (rF.x < Fd) {
                dielDir = reflect(currentRd, H);
                if (dot(dielDir, N) <= 0.0) { break; }
                currentRo = hitPos + N * surface_bias(length(hitPos));
            } else {
                dielDir = refract(currentRd, H, eta);
                if (dot(dielDir, N) >= 0.0) { break; }
                currentRo = hitPos - N * surface_bias(length(hitPos));
                // Closed dielectric volumes cross entry + exit interfaces: sqrt per interface yields `baseColor` once.
                throughput *= sqrt(max(baseColor, vec3<f32>(0.0)));
            }
            if (roughDielectric) {
                let aD = max(roughness * roughness, 1e-4);
                let lv = smith_lambda(max(abs(dot(N, Vd)), 1e-4), aD);
                let ll = smith_lambda(max(abs(dot(N, dielDir)), 1e-4), aD);
                throughput *= (1.0 + lv) / (1.0 + lv + ll);
            }
            dielDir = normalize(dielDir);
            // OpenPBR transmission_scatter: single HG event along the chord (honey / ketchup volume).
            if (
                !frontFace &&
                bsdfKind == BSDF_OPENPBR &&
                !openPbrThinWalled &&
                !PREVIEW_MODE
            ) {
                let uSc = rand2(globalPixel, frameIdx * 307u + bounce * 41u + 11u);
                let scEvt = openpbr_volume_scatter_event(
                    dielDir,
                    hitMat.openpbrTransScatter.xyz,
                    hitMat.openpbrTransScatter.w,
                    volumeHitDist,
                    uSc
                );
                if (scEvt.w > 0.5) {
                    dielDir = scEvt.xyz;
                    throughput *= openpbr_volume_scatter_albedo(hitMat.openpbrTransScatter.xyz);
                }
            }
            currentRd = dielDir;
            carryPdf = false;
            continue;
        }

        let safeRough = max(roughness, 0.04);
        let clearcoat = clamp(hitMat.extra.x, 0.0, 1.0);
        let safeCcRough = max(hitMat.extra.y, 0.04);
        let dielectricF0 = dielectric_f0_specular_ext(hitMat);
        let F0 = pbr_f0(baseColor, metallic, dielectricF0);
        var F90 = pbr_f90(hitMat, metallic);
        if (bsdfKind == BSDF_OPENPBR) {
            F90 = openpbr_adjust_f90(hitMat, metallic, F0, F90);
        }
        let V = normalize(-currentRd);

        // GI bounces already darken occluded points. The extra AO rays only stand in when GI is off.
        if (bounce == 0u && enableAO != 0u && enableGI == 0u) {
            firstHitAo = sample_ao(hitPos, N, count, globalPixel, frameIdx, useBvh, bvhRoot, bvhNodeCount);
        }

        let NdotV = max(dot(N, V), 0.001);
        let lobeProbs = compute_bsdf_lobe_probs(
            NdotV, F0, baseColor, metallic, clearcoat, enableReflection != 0u
        );
        let shadowOrigin = hitPos + N * surface_bias(length(hitPos));
        var direct = vec3<f32>(0.0);
        let eu = rand2(globalPixel, frameIdx * 19u + bounce * 23u + 4u);
        let ev = rand2(globalPixel, frameIdx * 19u + bounce * 23u + 5u);
        direct += emissive_nee_layered(
            hitPos, N, V, F0, F90, baseColor, metallic, safeRough, clearcoat, safeCcRough, lobeProbs,
            vec3<f32>(eu.x, eu.y, ev.x), shadowOrigin, count, useBvh, useTlas,
            bvhRoot, bvhNodeCount, sceneFlags, shadowsOn != 0u
        );
        let lightCount = min(sceneLights.lightCount, min(64u, arrayLength(&sceneLights.lights)));
        var sawDirectional = false;
        for (var li = 0u; li < lightCount; li++) {
            let rawLight = sceneLights.lights[li];
            let lightType = u32(rawLight.colorAndType.w + 0.1);
            var L = vec3<f32>(0.0, 1.0, 0.0);
            var lightRadiance = rawLight.colorAndType.rgb * rawLight.dirAndIntensity.w;
            var lightT = 1e10;
            if (lightType == 3u) {
                let areaSamp = sample_area_light(
                    rawLight, hitPos, rand2(globalPixel, frameIdx * 431u + bounce * 17u + li * 13u + 3u)
                );
                if (areaSamp.valid == 0u) { continue; }
                L = areaSamp.dir;
                lightRadiance = areaSamp.radiance;
                lightT = areaSamp.lightT;
            } else if (lightType == 0u) {
                L = normalize(-rawLight.dirAndIntensity.xyz);
                if ((featureFlags & FLAG_SOFT_SUN) != 0u && sunAngularRadius > 0.0) {
                    if (!sawDirectional && (featureFlags & FLAG_SOFT_SUN_EXTRA) != 0u) {
                        let L2 = sample_cone_around(L, sunAngularRadius, globalPixel, frameIdx * 503u + bounce * 11u);
                        L = sample_cone_around(L, sunAngularRadius, globalPixel, frameIdx * 401u + bounce * 7u);
                        let vis0 = shadow_transmittance(shadowOrigin, L, count, useBvh, useTlas, bvhRoot, bvhNodeCount, sceneFlags, lightT);
                        let vis1 = shadow_transmittance(shadowOrigin, L2, count, useBvh, useTlas, bvhRoot, bvhNodeCount, sceneFlags, lightT);
                        let f0 = shade_opaque_f_cos(hitMat, bsdfKind, N, V, L, F0, F90, baseColor, metallic, safeRough, clearcoat, safeCcRough);
                        let f1 = shade_opaque_f_cos(hitMat, bsdfKind, N, V, L2, F0, F90, baseColor, metallic, safeRough, clearcoat, safeCcRough);
                        direct += 0.5 * (f0 * vis0 + f1 * vis1) * lightRadiance;
                        sawDirectional = true;
                        continue;
                    }
                    L = sample_cone_around(L, sunAngularRadius, globalPixel, frameIdx * 401u + bounce * 7u + li);
                }
                sawDirectional = true;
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
                    let outerCos = rawLight.params.y;
                    let innerCos = rawLight.params.x;
                    if (actualCos <= outerCos) { continue; }
                    if (actualCos < innerCos) {
                        let ang = (actualCos - outerCos) / max(innerCos - outerCos, 1e-4);
                        att *= ang * ang;
                    }
                }
                lightRadiance *= att;
                lightT = dist - 0.004;
            }
            let fLit = shade_opaque_f_cos(hitMat, bsdfKind, N, V, L, F0, F90, baseColor, metallic, safeRough, clearcoat, safeCcRough);
            if (shadowsOn != 0u) {
                let vis = shadow_transmittance(shadowOrigin, L, count, useBvh, useTlas, bvhRoot, bvhNodeCount, sceneFlags, lightT);
                direct += fLit * vis * lightRadiance;
            } else {
                direct += fLit * lightRadiance;
            }
        }

        if (!PREVIEW_MODE && pathEnv < env_layer_count()) {
            let envRand = rand2(globalPixel, frameIdx * 307u + bounce * 19u + 9u);
            let envSamp = sample_env(pathEnv, envRand.x, envRand.y);
            if (envSamp.pdf > 1e-6 && dot(N, envSamp.dir) > 0.0) {
                let pdfB = select(
                    layered_bsdf_mixture_pdf(
                        N, V, envSamp.dir, safeRough, safeCcRough, lobeProbs.x, lobeProbs.y, lobeProbs.z
                    ),
                    openpbr_bsdf_mixture_pdf(
                        hitMat, N, V, envSamp.dir, safeRough, safeCcRough, lobeProbs.x, lobeProbs.y, lobeProbs.z
                    ),
                    bsdfKind == BSDF_OPENPBR
                );
                let mis = envSamp.pdf / max(envSamp.pdf + pdfB, 1e-6);
                var envVis = vec3<f32>(1.0);
                if (shadowsOn != 0u) {
                    envVis = shadow_transmittance(shadowOrigin, envSamp.dir, count, useBvh, useTlas, bvhRoot, bvhNodeCount, sceneFlags, 1e10);
                }
                direct += shade_opaque_f_cos(
                    hitMat, bsdfKind, N, V, envSamp.dir, F0, F90, baseColor, metallic, safeRough, clearcoat, safeCcRough
                ) * env_equirect(pathEnv, envSamp.dir) * envVis * mis / envSamp.pdf;
            }
            let softCount = min(u32(pathTracerEnv[3]), 4u);
            for (var si = 0u; si < softCount; si++) {
                let sb = 32u + si * 12u;
                if (pathTracerEnv[sb + 11u] < 0.5) { continue; }
                if (u32(pathTracerEnv[sb + 10u] + 0.5) != pathEnv) { continue; }
                let axis = normalize(vec3<f32>(pathTracerEnv[sb], pathTracerEnv[sb + 1u], pathTracerEnv[sb + 2u]));
                let halfAngle = pathTracerEnv[sb + 7u];
                if (halfAngle <= 0.0) { continue; }
                let Ls = sample_cone_around(axis, halfAngle, globalPixel, frameIdx * 613u + bounce * 5u + si);
                let basisT = select(
                    normalize(cross(axis, vec3<f32>(0.0, 1.0, 0.0))),
                    normalize(cross(axis, vec3<f32>(1.0, 0.0, 0.0))),
                    abs(axis.y) >= 0.999
                );
                let basisB = cross(axis, basisT);
                let phi = atan2(dot(Ls, basisB), dot(Ls, basisT));
                let mask = softbox_weight(dot(Ls, axis), phi, halfAngle, pathTracerEnv[sb + 8u], pathTracerEnv[sb + 9u]);
                if (mask <= 0.0 || dot(N, Ls) <= 0.0) { continue; }
                let omega = 2.0 * PI * (1.0 - cos(halfAngle));
                var softVis = vec3<f32>(1.0);
                if (shadowsOn != 0u) {
                    softVis = shadow_transmittance(shadowOrigin, Ls, count, useBvh, useTlas, bvhRoot, bvhNodeCount, sceneFlags, 1e10);
                }
                let softLi = pathTracerEnv[sb + 3u] * vec3<f32>(pathTracerEnv[sb + 4u], pathTracerEnv[sb + 5u], pathTracerEnv[sb + 6u]) * mask;
                direct += shade_opaque_f_cos(
                    hitMat, bsdfKind, N, V, Ls, F0, F90, baseColor, metallic, safeRough, clearcoat, safeCcRough
                ) * softLi * softVis * omega;
            }
        } else if (env_layer_count() == 0u && (featureFlags & FLAG_ENV_CUBEMAP) != 0u) {
            let envDir = cosine_sample_hemisphere(N, globalPixel, bounce * 31u + 13u, frameIdx);
            let pdfEnv = max(dot(N, envDir), 0.0) / PI;
            if (pdfEnv > 1e-6) {
                let fEnv = shade_opaque_f_cos(
                    hitMat, bsdfKind, N, V, envDir, F0, F90, baseColor, metallic, safeRough, clearcoat, safeCcRough
                );
                if (PREVIEW_MODE) {
                    direct += fEnv * env_sample(envDir, envIblIntensity) / pdfEnv;
                } else {
                    var envVis = vec3<f32>(1.0);
                    if (shadowsOn != 0u) {
                        envVis = shadow_transmittance(shadowOrigin, envDir, count, useBvh, useTlas, bvhRoot, bvhNodeCount, sceneFlags, 1e10);
                    }
                    var mis = 1.0;
                    if (enableGI != 0u) {
                        let pdfB = select(
                            layered_bsdf_mixture_pdf(
                                N, V, envDir, safeRough, safeCcRough, lobeProbs.x, lobeProbs.y, lobeProbs.z
                            ),
                            openpbr_bsdf_mixture_pdf(
                                hitMat, N, V, envDir, safeRough, safeCcRough, lobeProbs.x, lobeProbs.y, lobeProbs.z
                            ),
                            bsdfKind == BSDF_OPENPBR
                        );
                        mis = mis_balance_power(pdfEnv, pdfB);
                    }
                    direct += fEnv * env_sample(envDir, envIblIntensity) * envVis * mis / pdfEnv;
                }
            }
        }
        if (max(direct.x, max(direct.y, direct.z)) > 0.0) {
            color += firefly_clamp_contrib(throughput * direct, 52.0);
        }

        let opaqueCount = diffuseCount + glossyCount;
        if (enableGI == 0u && opaqueCount == 0u) { break; }

        // No roulette on dielectric chains: they `continue` above and never reach this point.
        if (opaqueCount >= 2u) {
            let p = max(max(throughput.x, throughput.y), throughput.z);
            let rr = rand2(globalPixel, frameIdx * 7u + bounce * 13u + 1u);
            if (rr.x > p) { break; }
            throughput /= p;
        }

        let rnd = rand2(globalPixel, frameIdx * 100u + bounce * 17u + 3u);
        var newDir: vec3<f32>;
        if (enableReflection != 0u && rnd.x < lobeProbs.x) {
            if (glossyCount >= glossyLimit || opaqueCount >= opaqueLimit) { break; }
            glossyCount += 1u;
            newDir = sample_vndf_reflect(N, V, safeCcRough, globalPixel, frameIdx + bounce * 29u + 7u).xyz;
            if (safeCcRough < 0.05 && mirrorBounces < maxMirrorBouncesEff) {
                mirrorBounces += 1u;
            }
        } else if (enableReflection != 0u && rnd.x < lobeProbs.x + lobeProbs.y) {
            if (glossyCount >= glossyLimit || opaqueCount >= opaqueLimit) { break; }
            glossyCount += 1u;
            if (bsdfKind == BSDF_OPENPBR) {
                newDir = openpbr_sample_specular(
                    hitMat, N, V, safeRough, globalPixel, frameIdx + bounce * 19u
                );
            } else if ((featureFlags & FLAG_GGX_REFLECTION) != 0u) {
                newDir = sample_reflect_ggx(N, V, safeRough, globalPixel, frameIdx + bounce * 19u);
            } else {
                let R = normalize(reflect(-currentRd, N));
                let cone = safeRough * (PI * 0.5);
                newDir = sample_cone_around(R, cone, globalPixel, frameIdx + bounce * 19u);
            }
            if (safeRough < 0.05 && mirrorBounces < maxMirrorBouncesEff) {
                mirrorBounces += 1u;
            }
        } else {
            if (diffuseCount >= diffuseLimit || opaqueCount >= opaqueLimit) { break; }
            diffuseCount += 1u;
            newDir = cosine_sample_hemisphere(N, globalPixel, bounce, frameIdx);
        }
        let pdfMix = select(
            layered_bsdf_mixture_pdf(
                N, V, newDir, safeRough, safeCcRough, lobeProbs.x, lobeProbs.y, lobeProbs.z
            ),
            openpbr_bsdf_mixture_pdf(
                hitMat, N, V, newDir, safeRough, safeCcRough, lobeProbs.x, lobeProbs.y, lobeProbs.z
            ),
            bsdfKind == BSDF_OPENPBR
        );
        if (dot(N, newDir) <= 0.0 || pdfMix <= 1e-6) { break; }
        let fTotalCos = shade_opaque_f_cos(
            hitMat, bsdfKind, N, V, newDir, F0, F90, baseColor, metallic, safeRough, clearcoat, safeCcRough
        );
        throughput *= min(fTotalCos / pdfMix, vec3<f32>(16.0));
        // OpenPBR SSS single-scatter preview: offset into the volume on diffuse exits.
        var nextOrigin = hitPos + N * surface_bias(length(hitPos));
        if (bsdfKind == BSDF_OPENPBR && rnd.x >= lobeProbs.x + lobeProbs.y) {
            let sssW = clamp(hitMat.openpbrFuzzColor.w, 0.0, 1.0);
            let thinW = hitMat.openpbrCoatExt.z > 0.5;
            if (sssW > 1e-3 && !thinW && !PREVIEW_MODE) {
                let radius = max(hitMat.openpbrSubsurface.w, 1e-3);
                let uSss = rand2(globalPixel, frameIdx * 411u + bounce * 31u + 9u);
                let depth = -log(max(1.0 - uSss.x * sssW, 1e-4)) * radius * 0.35;
                nextOrigin = hitPos - N * min(depth, radius);
                let scale = hitMat.openpbrSubsurfaceExt.xyz;
                let sigma = 1.0 / max(radius * scale, vec3<f32>(1e-3));
                throughput *= mix(
                    vec3<f32>(1.0),
                    hitMat.openpbrSubsurface.xyz * exp(-sigma * depth),
                    sssW
                );
            }
        }
        currentRo = nextOrigin;
        currentRd = newDir;
        carryPdf = true;
        carryN = N;
        carryV = V;
        carryRough = safeRough;
        carryCcRough = safeCcRough;
        carryLobeProbs = lobeProbs;
        carryBsdfPdf = pdfMix;
    }

    if (enableAO != 0u) {
        color *= 1.0 - AO_STRENGTH * firstHitAo;
    }

    color = firefly_clamp_contrib(color, maxSampleLum);

    let invSpp = 1.0 / f32(max(sampleCount, 1u));
    var newAccum = prev + (color - prev) * invSpp;
    newAccum = firefly_clamp_contrib(newAccum, FIREFLY_MAX_ACCUM_LUMINANCE);
    let outSpp = select(sampleCount, min(sampleCount, maxSamples), maxSamples > 0u);
    var outA = 1.0;
    var accumA = 1.0;
    if (transparentBg) {
        outA = clamp(prevA + (sampleAlpha - prevA) * invSpp, 0.0, 1.0);
        accumA = pack_transparent_accum_a(outSpp, outA);
    } else if (progressiveMode != 0u) {
        outA = f32(outSpp);
        accumA = outA;
    }
    textureStore(pathTraceAccumWrite, p, vec4<f32>(newAccum, accumA));
    textureStore(pathTraceOutput, p, vec4<f32>(newAccum, outA));

    // Phase 5: anti-aliased first-hit AOVs (running average via previous composites).
    let pGlobal = vec2<i32>(i32(globalPixel.x), i32(globalPixel.y));
    if (aovValid) {
        var outAlb = vec4<f32>(aovAlbedo, 1.0);
        var outGuide = vec4<f32>(aovNormalEnc, aovDepth);
        // Object id: latest valid hit (ids are not averaged).
        let outObj = vec4<f32>(aovObjectId, 0.0, 0.0, 1.0);
        if (resetAccum == 0u && sampleCount > 1u) {
            let prevAlb = textureLoad(pathTraceAlbedoPrev, pGlobal, 0);
            let prevG = textureLoad(pathTraceGuidePrev, pGlobal, 0);
            let inv = 1.0 / f32(sampleCount);
            outAlb = vec4<f32>(prevAlb.rgb + (aovAlbedo - prevAlb.rgb) * inv, 1.0);
            outGuide = vec4<f32>(
                prevG.rgb + (aovNormalEnc - prevG.rgb) * inv,
                prevG.a + (aovDepth - prevG.a) * inv
            );
        }
        textureStore(pathTraceAlbedo, p, outAlb);
        textureStore(pathTraceGuide, p, outGuide);
        textureStore(pathTraceObjectId, p, outObj);
    } else if (resetAccum != 0u) {
        textureStore(pathTraceAlbedo, p, vec4<f32>(0.0));
        textureStore(pathTraceGuide, p, vec4<f32>(0.0));
        textureStore(pathTraceObjectId, p, vec4<f32>(0.0));
    } else {
        let prevAlb = textureLoad(pathTraceAlbedoPrev, pGlobal, 0);
        let prevG = textureLoad(pathTraceGuidePrev, pGlobal, 0);
        textureStore(pathTraceAlbedo, p, prevAlb);
        textureStore(pathTraceGuide, p, prevG);
        textureStore(pathTraceObjectId, p, vec4<f32>(0.0));
    }
}

