/**
 * Copies the current path-trace tile into full-resolution composites: denoised beauty, raw noisy,
 * normal/depth guide, first-hit albedo, and object id.
 *
 * Phase 3 keep-last: when clearComposite==0 and progressiveMode!=0, skip pixels with spp≈0 so the
 * previous composite remains until the new view has coverage (hole-fill / Bayer round).
 * Phase 5: tileInfo[12] AOV debug redirects beauty composite to albedo/normal/depth/objectId.
 */

@group(0) @binding(0) var<storage, read> pathTracerTileInfo: array<u32>;
@group(0) @binding(1) var denoisedTile: texture_2d<f32>;
@group(0) @binding(2) var noisyTile: texture_2d<f32>;
@group(0) @binding(3) var guideTile: texture_2d<f32>;
@group(0) @binding(4) var albedoTile: texture_2d<f32>;
@group(0) @binding(5) var pathTraceComposite: texture_storage_2d<rgba16float, write>;
@group(0) @binding(6) var pathTraceNoisyComposite: texture_storage_2d<rgba16float, write>;
@group(0) @binding(7) var pathTraceGuideComposite: texture_storage_2d<rgba16float, write>;
@group(0) @binding(8) var pathTraceAlbedoComposite: texture_storage_2d<rgba16float, write>;
@group(0) @binding(9) var objectIdTile: texture_2d<f32>;
@group(0) @binding(10) var pathTraceObjectIdComposite: texture_storage_2d<rgba16float, write>;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let tileW = pathTracerTileInfo[4];
    let tileH = pathTracerTileInfo[5];
    if (gid.x >= tileW || gid.y >= tileH) {
        return;
    }
    let originX = pathTracerTileInfo[0];
    let originY = pathTracerTileInfo[1];
    let pTile = vec2<i32>(i32(gid.x), i32(gid.y));
    let pOut = vec2<i32>(i32(originX) + i32(gid.x), i32(originY) + i32(gid.y));

    let den = textureLoad(denoisedTile, pTile, 0);
    let clearComposite = pathTracerTileInfo[6];
    let progressive = pathTracerTileInfo[11];
    let holdUntilCoverage = pathTracerTileInfo[7];
    let freezeBeauty = pathTracerTileInfo[13];
    if (holdUntilCoverage != 0u) {
        return;
    }
    // Untraced Bayer texels carry a < 0 (-1.0); traced transparent sky has a == 0.0 and must still composite.
    if (progressive != 0u && den.a < 0.0) {
        return;
    }

    let noisy = textureLoad(noisyTile, pTile, 0);
    let noisyOut = select(noisy, den, noisy.a < 0.0);
    let guide = textureLoad(guideTile, pTile, 0);
    let alb = textureLoad(albedoTile, pTile, 0);
    let obj = textureLoad(objectIdTile, pTile, 0);

    textureStore(pathTraceNoisyComposite, pOut, noisyOut);
    textureStore(pathTraceGuideComposite, pOut, guide);
    textureStore(pathTraceAlbedoComposite, pOut, alb);
    // a=0: no new hit this frame — keep the composite id (path trace has no prev id binding).
    if (obj.a >= 0.5) {
        textureStore(pathTraceObjectIdComposite, pOut, obj);
    }

    // Phase 7: keep OIDN writeback in beauty until the next camera/scene reset.
    if (freezeBeauty != 0u) {
        return;
    }

    let aovMode = pathTracerTileInfo[12];
    var beauty = den;
    if (aovMode == 1u) {
        beauty = vec4<f32>(alb.rgb, 1.0);
    } else if (aovMode == 2u) {
        beauty = vec4<f32>(guide.rgb, 1.0);
    } else if (aovMode == 3u) {
        beauty = vec4<f32>(vec3<f32>(guide.a), 1.0);
    } else if (aovMode == 4u) {
        if (obj.a < 0.5) {
            return;
        }
        // Hash triangle id into a stable false-color.
        let id = obj.r;
        let h = fract(sin(id * 12.9898) * 43758.5453);
        let h2 = fract(sin(id * 78.233) * 43758.5453);
        let h3 = fract(sin(id * 45.164) * 43758.5453);
        beauty = vec4<f32>(h, h2, h3, select(0.0, 1.0, obj.a >= 0.5));
    }
    textureStore(pathTraceComposite, pOut, beauty);
}
