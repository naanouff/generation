/**
 * @file occlusion-cull.compute.wgsl
 * @project w3dts
 * @author Cyril TARRIET
 * @date 2026-01-16
 * @description GPU occlusion culling compute shader.
 * Tests bounding volumes against frustum and Hi-Z pyramid to determine visibility.
 */

struct BoundingVolume {
    center: vec3<f32>,
    radius: f32,
    aabbMin: vec3<f32>,
    _padding0: f32,
};

struct FrustumPlane {
    normal: vec3<f32>,
    distance: f32,
};

struct CullingParams {
    viewProjectionMatrix: mat4x4<f32>,
    viewMatrix: mat4x4<f32>,
    projectionMatrix: mat4x4<f32>,
    cameraPosition: vec3<f32>,
    objectCount: u32,
    hizWidth: u32,
    hizHeight: u32,
    hizLevels: u32,
    nearPlane: f32,
    frustumPlanes: array<FrustumPlane, 6>,
};

struct IndirectDrawArgs {
    indexCount: u32,
    instanceCount: u32,
    firstIndex: u32,
    baseVertex: i32,
    firstInstance: u32,
};

@group(0) @binding(0) var<storage, read> boundingVolumes: array<BoundingVolume>;
@group(0) @binding(1) var<uniform> params: CullingParams;
@group(0) @binding(2) var hizTexture: texture_2d<f32>;

@group(1) @binding(0) var<storage, read_write> visibilityBuffer: array<u32>;
@group(1) @binding(1) var<storage, read_write> indirectArgs: array<IndirectDrawArgs>;

fn sphereOutsidePlane(center: vec3<f32>, radius: f32, plane: FrustumPlane) -> bool {
    let distance = dot(plane.normal, center) + plane.distance;
    return distance < -radius;
}

fn frustumCull(center: vec3<f32>, radius: f32) -> bool {
    for (var i = 0u; i < 6u; i++) {
        if (sphereOutsidePlane(center, radius, params.frustumPlanes[i])) {
            return false;
        }
    }
    return true;
}

/**
 * Projects a bounding sphere to screen UV using view-space focal lengths P[0][0] / P[1][1].
 * Returns vec4(minU, minV, maxU, maxV) in [0, 1].
 */
fn projectBoundingSphere(center: vec3<f32>, radius: f32) -> vec4<f32> {
    let viewPos = params.viewMatrix * vec4<f32>(center, 1.0);
    let zDist = max(-viewPos.z, params.nearPlane);

    // Column-major: projection[0][0] = index 0, projection[1][1] = index 5.
    let p00 = params.projectionMatrix[0][0];
    let p11 = params.projectionMatrix[1][1];
    let radiusNdcX = (radius * abs(p00)) / zDist;
    let radiusNdcY = (radius * abs(p11)) / zDist;

    let clipPos = params.viewProjectionMatrix * vec4<f32>(center, 1.0);
    let w = max(abs(clipPos.w), 1e-5);
    let ndc = clipPos.xyz / w;

    let centerUV = vec2<f32>(ndc.x * 0.5 + 0.5, -ndc.y * 0.5 + 0.5);
    let radiusUV = vec2<f32>(radiusNdcX * 0.5, radiusNdcY * 0.5);

    let minUV = clamp(centerUV - radiusUV, vec2<f32>(0.0), vec2<f32>(1.0));
    let maxUV = clamp(centerUV + radiusUV, vec2<f32>(0.0), vec2<f32>(1.0));
    return vec4<f32>(minUV.x, minUV.y, maxUV.x, maxUV.y);
}

fn selectHiZMipLevel(screenRect: vec4<f32>) -> u32 {
    let rectWidth = (screenRect.z - screenRect.x) * f32(params.hizWidth);
    let rectHeight = (screenRect.w - screenRect.y) * f32(params.hizHeight);
    let maxDim = max(max(rectWidth, rectHeight), 1.0);
    // ceil(log2) so the rect covers at most ~1–2 texels at the chosen mip.
    let mipLevel = u32(ceil(log2(maxDim)));
    return min(mipLevel, params.hizLevels - 1u);
}

fn hizOcclusionTest(center: vec3<f32>, radius: f32, depth: f32) -> bool {
    let screenRect = projectBoundingSphere(center, radius);
    let mipLevel = selectHiZMipLevel(screenRect);

    let dims = textureDimensions(hizTexture, mipLevel);
    let maxW = f32(dims.x) - 1.0;
    let maxH = f32(dims.y) - 1.0;
    let corners = array<vec2<f32>, 4>(
        vec2<f32>(screenRect.x, screenRect.y),
        vec2<f32>(screenRect.z, screenRect.y),
        vec2<f32>(screenRect.x, screenRect.w),
        vec2<f32>(screenRect.z, screenRect.w),
    );

    var hizDepth = 0.0;
    var sawInitialized = false;

    for (var c = 0u; c < 4u; c++) {
        let uv = corners[c];
        let fx = clamp(uv.x * f32(dims.x), 0.0, maxW);
        let fy = clamp(uv.y * f32(dims.y), 0.0, maxH);
        let coord = vec2<i32>(i32(fx), i32(fy));
        let sampleDepth = textureLoad(hizTexture, coord, i32(mipLevel)).r;
        if (sampleDepth >= 0.0001) {
            sawInitialized = true;
            hizDepth = max(hizDepth, sampleDepth);
        }
    }

    if (!sawInitialized) {
        return true;
    }

    return depth <= hizDepth;
}

/**
 * Depth of the sphere point closest to the camera, in the same [0,1] space as SceneDepth
 * (clip.z / clip.w for the active projection — no OpenGL remapping).
 */
fn computeNearPointDepth(center: vec3<f32>, radius: f32) -> f32 {
    let viewPos = params.viewMatrix * vec4<f32>(center, 1.0);
    // Camera looks down -Z: move toward the camera by +radius along Z (less negative).
    let nearView = vec4<f32>(viewPos.x, viewPos.y, viewPos.z + radius, 1.0);
    let clipPos = params.projectionMatrix * nearView;
    let w = max(abs(clipPos.w), 1e-5);
    return clipPos.z / w;
}

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) globalId: vec3<u32>) {
    let objectIndex = globalId.x;

    if (objectIndex >= params.objectCount) {
        return;
    }

    let bounds = boundingVolumes[objectIndex];

    if (!frustumCull(bounds.center, bounds.radius)) {
        visibilityBuffer[objectIndex] = 0u;
        return;
    }

    let viewPos = params.viewMatrix * vec4<f32>(bounds.center, 1.0);
    let zView = -viewPos.z;
    // Sphere intersects / engulfs the near plane — never cull as occluded.
    if (zView - bounds.radius <= params.nearPlane) {
        visibilityBuffer[objectIndex] = 1u;
        return;
    }

    let depth = computeNearPointDepth(bounds.center, bounds.radius);

    if (!hizOcclusionTest(bounds.center, bounds.radius, depth)) {
        visibilityBuffer[objectIndex] = 0u;
        return;
    }

    visibilityBuffer[objectIndex] = 1u;
}
