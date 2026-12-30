// =============================================================================
// === PBR MASTER NODE (Khronos glTF 2.0 Conformance: Core + Multi-Scatter + KHR) ===
// =============================================================================
// Optional KHR blocks are delimited by `// [[PBR_STRIP:s:khr_*]]` … `// [[PBR_STRIP:e:khr_*]]`;
// `stripPbrMasterWgslForKhrExtensions` strips unused paths per material `pbrKhrExtensionFlags`.

// --- 1. Inputs, Vertex Color, ORM & Occlusion ---

let vertex_color_sample = {{vertex_color}};
let albedo_sample = {{albedo}} * vertex_color_sample;
let albedo = albedo_sample.rgb;
let opacity_factor = {{opacity_factor}};
let alpha = albedo_sample.a * opacity_factor;

// ORM & separate occlusionTexture (glTF allows distinct UV sets and distinct textures).
let roughness_factor = {{roughness_factor}};
let metallic_factor = {{metallic_factor}};
let uv_orm_mr = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfOrmMrOs, material.uvTfOrmMrRs);
let uv_orm_ao = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfOrmAoOs, material.uvTfOrmAoRs);
// Tison: textures of effects a material does not use are not read. Their result was multiplied by zero.
var orm_mr_gb = vec2<f32>(1.0, 1.0);
if (material.ormHasMrTex > 0.5) {
    orm_mr_gb = textureSample(metallicRoughnessTexture, textureSampler, uv_orm_mr).gb;
}
// [[PBR_STRIP:s:khr_separate_occlusion]]
let orm_ao_raw = textureSample(occlusionTexture, textureSampler, uv_orm_ao).r;
// [[PBR_STRIP:e:khr_separate_occlusion]]
let ao = clamp(1.0 + material.occlusionStrength * (orm_ao_raw - 1.0), 0.0, 1.0);
let roughnessIbl = clamp(orm_mr_gb.x * roughness_factor, 0.0, 1.0);
// 0.04 floor applies exclusively to direct GGX to prevent sub-pixel specular aliasing on point/dir lights.
let roughness = max(roughnessIbl, 0.04);
let metallic = clamp(orm_mr_gb.y * metallic_factor, 0.0, 1.0);

let emission_sample = {{emission}};
let emission = max(emission_sample.rgb, vec3<f32>(0.0));


// --- 2. Anisotropy (KHR_materials_anisotropy) ---

let anisotropyStrengthUniformRaw = {{anisotropy}};
let showAnisoTextureDebug = {{debug_aniso_tex}} > 0.5;
let anisotropyStrength = clamp(anisotropyStrengthUniformRaw, 0.0, 1.0);
let anisotropyRotation = {{anisotropy_rotation}};

let uv_aniso = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfAnisoOs, material.uvTfAnisoRs);
let anisoTex = textureSample(anisotropyTexture, textureSampler, uv_aniso);
let anisoDirectionTex = anisoTex.rg * 2.0 - 1.0;
let anisoDirLen = length(anisoDirectionTex);
let anisotropy = anisotropyStrength * anisoTex.b * smoothstep(0.0, 0.15, anisoDirLen);


// --- 3. World Vectors & Surface Normal ---

let V = viewDirToCamera(frame.projectionMatrix, frame.viewMatrix, frame.cameraPosition, input.world_position);
var N = normalize({{normal}});
// Skyward foliage normals must stay skyward on both faces; flipping them lights the blade as if it faced the ground.
if (!is_front && N.y <= 0.35) {
    N = -N;
}
let NdotV = max(dot(N, V), 0.001);


// --- 4. Anisotropic TBN Basis (Gram-Schmidt aligned to Normal Map) ---

var T_interp = input.world_tangent / max(length(input.world_tangent), 1e-8);
var B_interp = input.world_bitangent / max(length(input.world_bitangent), 1e-8);

let t_rej = T_interp - dot(T_interp, N) * N;
let t_rej_len = length(t_rej);
var T = select(T_interp, t_rej / t_rej_len, t_rej_len > 1e-5);
let handedness = select(-1.0, 1.0, dot(cross(N, T), B_interp) >= 0.0);
let b_raw = cross(N, T);
let b_len = length(b_raw);
var B = select(B_interp, (b_raw / max(b_len, 1e-5)) * handedness, b_len > 1e-5);

if (anisotropy != 0.0) {
    let cosRot = cos(anisotropyRotation);
    let sinRot = sin(anisotropyRotation);
    let rotMat = mat2x2<f32>(vec2(cosRot, sinRot), vec2(-sinRot, cosRot));
    let dirParams = select(vec2<f32>(1.0, 0.0), anisoDirectionTex / max(anisoDirLen, 1e-5), anisoDirLen > 1e-5);
    let finalDir = rotMat * dirParams;
    let rotT = T * finalDir.x + B * finalDir.y;
    let rotB = B * finalDir.x - T * finalDir.y;
    T = normalize(rotT);
    B = normalize(rotB);
}

let alphaRoughness = roughness * roughness;
let aniMix = clamp(anisotropy, 0.0, 1.0);
let at = max(mix(alphaRoughness, 1.0, aniMix * aniMix), 1e-4);
let ab = max(alphaRoughness, 1e-4);


// --- 5. Material Layers & Direct Lighting (Clustered Multi-Light + Area LTC) ---

var totalDirectDiffuse = vec3<f32>(0.0);
var totalDirectSpecular = vec3<f32>(0.0);
var totalTransmittedDirect = vec3<f32>(0.0);
var minShadowFactor: f32 = 1.0;

let hybridAovDims = textureDimensions(hybridShadowAov);
let hybridUv = (input.clip_position.xy / max(vec2<f32>(hybridAovDims), vec2<f32>(1.0)))
    * vec2<f32>(hybridIblParams.uvScaleX, hybridIblParams.uvScaleY);
let hybridMaxPx = vec2<i32>(max(hybridAovDims, vec2<u32>(1u))) - vec2<i32>(1);
let hybridPx = clamp(vec2<i32>(hybridUv * vec2<f32>(hybridAovDims)), vec2<i32>(0), hybridMaxPx);
var hybridShadowTex = vec4<f32>(0.0);
var hybridReflTex = vec4<f32>(0.0);
var hybridGiTex = vec4<f32>(0.0);
var hybridLightVisTex = vec4<f32>(0.0);
if (hybridIblParams.enabled > 0.5) {
    hybridShadowTex = textureLoad(hybridShadowAov, hybridPx, 0);
    hybridReflTex = textureLoad(hybridReflAov, hybridPx, 0);
    hybridGiTex = textureLoad(hybridGiAov, hybridPx, 0);
    hybridLightVisTex = textureLoad(hybridLightVisAov, hybridPx, 0);
}
let hybridCamDist = length(frame.cameraPosition - input.world_position);
let hybridDepthOk = hybridIblParams.enabled > 0.5
    && hybridShadowTex.g > 0.0
    && abs(hybridShadowTex.g - hybridCamDist) <= hybridIblParams.depthTolerance * max(hybridCamDist, 1.0);
let hybridSppFull = max(hybridIblParams.sppFull, 1.0);
let hybridShadowConf = select(0.0, clamp(hybridShadowTex.a / hybridSppFull, 0.0, 1.0), hybridDepthOk);
let hybridRoughMax = max(hybridIblParams.reflRoughnessMax, 1e-4);
let hybridReflConf = select(0.0, clamp(hybridReflTex.a / hybridSppFull, 0.0, 1.0), hybridDepthOk);
let hybridReflGate = (1.0 - smoothstep(0.6 * hybridRoughMax, hybridRoughMax, roughnessIbl)) * hybridReflConf;

let uv_transmission = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfTransmissionOs, material.uvTfTransmissionRs);
let trans_tex_r = textureSample(transmissionTexture, textureSampler, uv_transmission).r;
let transmissionAmt = clamp({{transmissionFactor}} * trans_tex_r, 0.0, 1.0);

let ior_safe = max({{ior}}, 1.0);
let f0_dielectric = pow((ior_safe - 1.0) / (ior_safe + 1.0), 2.0);
let uv_spec = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfSpecOs, material.uvTfSpecRs);
let spec_tex_a = textureSample(specularTexture, textureSampler, uv_spec).a;
let spec_col_tex = textureSample(specularColorTexture, textureSampler, uv_spec).rgb;
let specularFactorExt = material.specularFactor * spec_tex_a;
let specularColorExt = material.specularColorFactor * spec_col_tex;
// Khronos: dielectric F0 = min(iorF0 * specularColor, 1) * specularFactor ; F90 = specularFactor.
let f0_dielectric_scaled = min(vec3<f32>(f0_dielectric) * specularColorExt, vec3<f32>(1.0)) * specularFactorExt;
let F0_base = mix(f0_dielectric_scaled, albedo, metallic);
let F90 = mix(vec3<f32>(specularFactorExt), vec3<f32>(1.0), metallic);

// [[PBR_STRIP:s:khr_diffuse_transmission]]
let uv_dt = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfDiffTransOs, material.uvTfDiffTransRs);
let dt_tex_a = textureSample(diffuseTransmissionTexture, textureSampler, uv_dt).a;
let dt_col_tex = textureSample(diffuseTransmissionColorTexture, textureSampler, uv_dt).rgb;
let dtAmt = clamp(material.diffuseTransmissionFactor * dt_tex_a, 0.0, 1.0) * (1.0 - metallic);
let dtColor = material.diffuseTransmissionColorFactor * dt_col_tex;
// [[PBR_STRIP:e:khr_diffuse_transmission]]

// [[PBR_STRIP:s:khr_iridescence]]
let uv_irid = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfIridescenceOs, material.uvTfIridescenceRs);
let uv_irid_thick = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfIridThickOs, material.uvTfIridThickRs);
let irid_tex_r = textureSample(iridescenceTexture, textureSampler, uv_irid).r;
let irid_thick_g = textureSample(iridescenceThicknessTexture, textureSampler, uv_irid_thick).g;
let iridAmtRaw = clamp(material.iridescenceFactor * irid_tex_r, 0.0, 1.0);
let thickNm = mix(material.iridescenceThicknessMinimum, material.iridescenceThicknessMaximum, irid_thick_g);
let iridAmt = select(0.0, iridAmtRaw, thickNm > 1e-3);
let F_irid_ibl = evalIridescence(1.0, material.iridescenceIor, NdotV, thickNm, F0_base);
let F0 = mix(F0_base, F_irid_ibl, iridAmt);
let F0_ibl = F0;
let F90_ibl = mix(F90, vec3<f32>(1.0), iridAmt);
// [[PBR_STRIP:e:khr_iridescence]]

// [[PBR_STRIP:s:khr_clearcoat]]
let uv_clearcoat = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfClearcoatOs, material.uvTfClearcoatRs);
let uv_ccRough = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfCcRoughOs, material.uvTfCcRoughRs);
let uv_ccNorm = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfCcNormOs, material.uvTfCcNormRs);
let clearcoatTex = textureSample(clearcoatTexture, textureSampler, uv_clearcoat).r;
let clearcoatRoughTex = textureSample(clearcoatRoughnessTexture, textureSampler, uv_ccRough).g;
let clearcoatAmt = clamp(material.clearcoatFactor * clearcoatTex, 0.0, 1.0);
let clearcoatRoughnessIbl = clamp(material.clearcoatRoughnessFactor * clearcoatRoughTex, 0.0, 1.0);
let clearcoatRoughness = max(clearcoatRoughnessIbl, 0.04);
let Nc = normal_map_world(clearcoatNormalTexture, textureSampler, uv_ccNorm, material.clearcoatNormalScale, input.world_normal, input.world_tangent, input.world_bitangent);
let NcdotV = max(dot(Nc, V), 0.001);
// [[PBR_STRIP:e:khr_clearcoat]]

// [[PBR_STRIP:s:khr_sheen]]
let uv_sheenCol = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfSheenColOs, material.uvTfSheenColRs);
let uv_sheenRough = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfSheenRoughOs, material.uvTfSheenRoughRs);
let sheenColTex = textureSample(sheenColorTexture, textureSampler, uv_sheenCol).rgb;
let sheenRoughTex = textureSample(sheenRoughnessTexture, textureSampler, uv_sheenRough).a;
let sheenColor = material.sheenColorFactor * sheenColTex;
let sheenRoughness = clamp(material.sheenRoughnessFactor * sheenRoughTex, 0.07, 1.0);
// [[PBR_STRIP:e:khr_sheen]]

let maxSheenColor = max(sheenColor.r, max(sheenColor.g, sheenColor.b));
var sheenLutV = 0.0;
if (maxSheenColor > 0.0) {
    sheenLutV = textureSampleLevel(brdfLUT, iblSampler, vec2(NdotV, sheenRoughness), 0.0).b;
}
let albedoSheenScalingV = clamp(1.0 - maxSheenColor * sheenLutV, 0.0, 1.0);

let transRoughIbl = applyIorToRoughness(roughnessIbl, ior_safe);
let transRoughDirect = max(transRoughIbl, 0.04);

let clTilesX = max(lightClusters[0u], 1u);
let clTilesY = max(lightClusters[1u], 1u);
let clTileSize = max(lightClusters[2u], 1u);
let clMaxPer = lightClusters[3u];
let clPx = vec2<u32>(input.clip_position.xy);
let clTx = min(clPx.x / clTileSize, clTilesX - 1u);
let clTy = min(clPx.y / clTileSize, clTilesY - 1u);
let clTile = clTy * clTilesX + clTx;
let clBase = 4u + clTile * (1u + clMaxPer);
let clCount = lightClusters[clBase];
for (var clSlot: u32 = 0u; clSlot < clCount; clSlot = clSlot + 1u) {
    let i = lightClusters[clBase + 1u + clSlot];
    let rawLight = sceneLights.lights[i];

    let position = rawLight.positionAndRange.xyz;
    let range = rawLight.positionAndRange.w;
    let direction = rawLight.dirAndIntensity.xyz;
    let intensity = rawLight.dirAndIntensity.w;
    let color = rawLight.colorAndType.rgb;
    let lightType = u32(rawLight.colorAndType.w + 0.1);
    let innerConeCos = rawLight.params.x;
    let outerConeCos = rawLight.params.y;

    if (lightType == 3u) {
        let tangent = rawLight.tangentAndShape.xyz;
        let halfW = tangent * (innerConeCos * 0.5);
        let halfH = cross(tangent, direction) * (outerConeCos * 0.5);
        var poly: array<vec3<f32>, 8>;
        for (var z: i32 = 0; z < 8; z = z + 1) {
            poly[z] = vec3<f32>(0.0);
        }
        var polyCount: i32 = 4;
        if (rawLight.tangentAndShape.w > 0.5) {
            polyCount = 8;
            for (var k: i32 = 0; k < 8; k = k + 1) {
                let ang = -0.78539816339 - f32(k) * 0.78539816339;
                poly[k] = position + halfW * cos(ang) + halfH * sin(ang);
            }
        } else {
            poly[0] = position + halfW - halfH;
            poly[1] = position - halfW - halfH;
            poly[2] = position - halfW + halfH;
            poly[3] = position + halfW + halfH;
        }
        let uvLtc = ltcUv(N, V, roughness);
        let t1 = ltcSample(ltcMat, uvLtc);
        let t2 = ltcSample(ltcAmp, uvLtc);
        let mInv = mat3x3<f32>(
            vec3<f32>(t1.x, 0.0, t1.y),
            vec3<f32>(0.0, 1.0, 0.0),
            vec3<f32>(t1.z, 0.0, t1.w)
        );
        let identityLtc = mat3x3<f32>(
            vec3<f32>(1.0, 0.0, 0.0),
            vec3<f32>(0.0, 1.0, 0.0),
            vec3<f32>(0.0, 0.0, 1.0)
        );
        let diffuseFf = ltcEvaluate(N, V, input.world_position, identityLtc, poly, polyCount);
        let specFf = ltcEvaluate(N, V, input.world_position, mInv, poly, polyCount);
        let fresnelLtc = F0_ibl * t2.x + F90_ibl * t2.y;
        let areaRadiance = color * intensity;
        totalDirectDiffuse += albedo * (1.0 - metallic) * areaRadiance * diffuseFf;
        totalDirectSpecular += areaRadiance * fresnelLtc * specFf;
        continue;
    }

    var dirToLight: vec3<f32>;
    var attenuation: f32 = 1.0;

    if (lightType == 0u) {
        dirToLight = normalize(-direction);
        attenuation = 1.0;
    } else if (lightType == 1u) {
        let offset = position - input.world_position;
        let dist = length(offset);
        dirToLight = normalize(offset);
        attenuation = getPointLightAttenuation(dist, range);
    } else if (lightType == 2u) {
        let offset = position - input.world_position;
        let dist = length(offset);
        dirToLight = normalize(offset);
        let distAttn = getPointLightAttenuation(dist, range);
        let coneAttn = getSpotLightAttenuation(dirToLight, direction, innerConeCos, outerConeCos);
        attenuation = distAttn * coneAttn;
    } else {
        dirToLight = vec3<f32>(0.0, 1.0, 0.0);
        attenuation = 0.0;
    }

    if (attenuation > 0.0001) {
        let NdotL = max(dot(N, dirToLight), 0.0);

        if (NdotL > 0.0) {
            let H_loop = normalize(V + dirToLight);
            let NdotH = max(dot(N, H_loop), 0.0);
            let VdotH = max(dot(V, H_loop), 0.0);

            var D: f32;
            var Vis: f32;

            if (anisotropy != 0.0) {
                D = D_GGX_Anisotropic(NdotH, H_loop, T, B, at, ab);
                Vis = V_SmithGGXCorrelated_Anisotropic(at, ab, dot(T, V), dot(B, V), dot(T, dirToLight), dot(B, dirToLight), NdotV, NdotL);
            } else {
                D = DistributionGGX(N, H_loop, roughness);
                Vis = V_GGX(NdotL, NdotV, roughness);
            }

            let F_base = fresnelSchlickF90(VdotH, F0_base, F90);
            var F = F_base;
            if (iridAmt > 0.0) {
                let F_irid_dir = evalIridescence(1.0, material.iridescenceIor, VdotH, thickNm, F0_base);
                F = mix(F_base, F_irid_dir, iridAmt);
            }

            let kD = max(vec3<f32>(0.0), vec3<f32>(1.0) - F) * (1.0 - metallic);
            let baseSpecLobe = (D * Vis * F) * NdotL;

            // Clearcoat direct lobe & energy-conserving substrate attenuation (KHR_materials_clearcoat)
            let NcdotL = max(dot(Nc, dirToLight), 0.0);
            var clearcoatSpec = vec3<f32>(0.0);
            var ccBaseAtten = vec3<f32>(1.0);
            if (clearcoatAmt > 0.0) {
                let Fcc_dir = fresnelSchlick(VdotH, vec3<f32>(0.04));
                ccBaseAtten = vec3<f32>(1.0) - clearcoatAmt * Fcc_dir;
                if (NcdotL > 0.0) {
                    let Dcc = DistributionGGX(Nc, H_loop, clearcoatRoughness);
                    let Vcc = V_GGX(NcdotL, NcdotV, clearcoatRoughness);
                    clearcoatSpec = (Dcc * Vcc * Fcc_dir) * clearcoatAmt * NcdotL;
                }
            }

            // Charlie microfiber sheen direct lobe & substrate scaling (KHR_materials_sheen)
            var sheenSpec = vec3<f32>(0.0);
            var sheenScale: f32 = 1.0;
            if (maxSheenColor > 0.0) {
                let D_sh = D_Charlie(sheenRoughness, NdotH);
                let V_sh = V_Ashikhmin(NdotL, NdotV);
                sheenSpec = sheenColor * D_sh * V_sh * NdotL;
                let sheenLutL = textureSampleLevel(brdfLUT, iblSampler, vec2(NdotL, sheenRoughness), 0.0).b;
                sheenScale = min(albedoSheenScalingV, clamp(1.0 - maxSheenColor * sheenLutL, 0.0, 1.0));
            }

            let radiance = color * intensity * attenuation;

            var shadow: f32 = 1.0;
            if (rawLight.params.z > -0.5) {
                let shadowIdx = i32(rawLight.params.z + 0.1);
                shadow = fetchShadow(lightType, shadowIdx, input.world_position, N, NdotL, position);
                if (lightType == 0u && shadowIdx == 0) {
                    shadow = mix(shadow, hybridShadowTex.r, hybridShadowConf);
                }
                if (lightType == 1u || lightType == 2u) {
                    var hybridSlot = 0;
                    var hybridSlotOk = true;
                    for (var hybridJ = 0u; hybridJ < i; hybridJ = hybridJ + 1u) {
                        let hybridEarlier = sceneLights.lights[hybridJ];
                        let hybridEarlierType = u32(hybridEarlier.colorAndType.w + 0.1);
                        if ((hybridEarlierType == 1u || hybridEarlierType == 2u) && hybridEarlier.params.z > -0.5) {
                            hybridSlot = hybridSlot + 1;
                        }
                    }
                    if (rawLight.params.z <= -0.5 || hybridSlot > 2) { hybridSlotOk = false; }
                    if (hybridSlotOk) {
                        shadow = mix(shadow, hybridLightVisTex[hybridSlot], hybridShadowConf);
                    }
                }
                minShadowFactor = min(minShadowFactor, shadow);
            }

            let diffuseTerm = (kD * albedo / PI) * radiance * NdotL * shadow * (1.0 - dtAmt) * sheenScale * ccBaseAtten;
            let specularTerm = ((baseSpecLobe * sheenScale + sheenSpec) * ccBaseAtten + clearcoatSpec) * radiance * shadow;
            totalDirectDiffuse += diffuseTerm;
            totalDirectSpecular += specularTerm;
        }

        if (dtAmt > 1e-5) {
            let NdotL_back = max(dot(-N, dirToLight), 0.0);
            if (NdotL_back > 0.0) {
                let radianceBack = color * intensity * attenuation;
                totalDirectDiffuse += ((1.0 - metallic) * dtColor / PI) * radianceBack * NdotL_back * dtAmt * albedoSheenScalingV;
            }
        }

        if (transmissionAmt > 1e-5) {
            let radianceT = color * intensity * attenuation;
            let l_mirror = normalize(dirToLight + 2.0 * N * dot(-dirToLight, N));
            let n_dot_lm = max(dot(N, l_mirror), 0.001);
            let h_t = normalize(V + l_mirror);
            let F_t = fresnelSchlickF90(max(dot(V, h_t), 0.0), F0_base, F90);
            let D_t = DistributionGGX(N, h_t, transRoughDirect);
            let V_t = V_GGX(n_dot_lm, NdotV, transRoughDirect);
            let transSpec = min(D_t * V_t, 16.0) * max(vec3<f32>(0.0), vec3<f32>(1.0) - F_t);
            totalTransmittedDirect += albedo * transSpec * n_dot_lm * radianceT * transmissionAmt * (1.0 - metallic);
            let wrap = saturate(dot(-N, dirToLight) * 0.5 + 0.5);
            let paper = transRoughIbl * transRoughIbl;
            let glow = min(radianceT, vec3<f32>(6.0));
            totalTransmittedDirect += (albedo / PI) * glow * wrap * wrap * transmissionAmt * paper * 0.25 * (1.0 - metallic);
        }
    }
}


// --- 6. IBL (Split-Sum + Turquin Multi-Scattering + Layered Extensions) ---

let brdfSample = textureSampleLevel(brdfLUT, iblSampler, vec2(NdotV, roughnessIbl), 0.0).rgb;
let FssEss = F0_ibl * brdfSample.x + F90_ibl * brdfSample.y;
let Ess = clamp(brdfSample.x + brdfSample.y, 0.0, 1.0);
let Ems = 1.0 - Ess;
let Favg = F0_ibl + (F90_ibl - F0_ibl) * (1.0 / 21.0);
let FmsEms = (FssEss * Favg * Ems) / max(vec3<f32>(1.0) - Favg * Ems, vec3<f32>(1e-5));
let kD_IBL = max(vec3<f32>(0.0), vec3<f32>(1.0) - FssEss - FmsEms) * (1.0 - metallic);

var irradiance = textureSample(irradianceMap, iblSampler, N).rgb;
let hybridGiFull = max(hybridIblParams.giSppFull, 1.0);
let hybridGiConf = select(
    0.0,
    clamp(hybridGiTex.a / hybridGiFull, 0.0, 1.0),
    hybridDepthOk && hybridIblParams.giEnabled > 0.5
);
irradiance = mix(irradiance, hybridGiTex.rgb, hybridGiConf);
let hybridAo = select(1.0, hybridLightVisTex.a, hybridDepthOk);
irradiance *= mix(1.0, hybridAo, 1.0 - hybridGiConf);

var lmFactor: f32 = 0.0;
// Baked SH volume weight: keeps reflection-probe irradiance from overriding probe-lit statics.
var shFactor: f32 = 0.0;
var lightmapSample = vec3<f32>(0.0);
var lmAtlasRes: f32 = 2048.0;
var bakedAo: f32 = ao;
let instanceHasLightmap = input.world_scale < 0.0;
// [[PBR_LIGHTMAP]]
let lmStrength = max(lightmapParams.strength, 0.0);
let hasBakedLightmap = instanceHasLightmap && lmStrength > 0.001;
lmFactor = select(0.0, saturate(lmStrength), hasBakedLightmap);
let lmBoost = select(1.0, max(lmStrength, 1.0), hasBakedLightmap);
lmAtlasRes = max(lightmapParams.atlasSize, 64.0);
lightmapSample = textureSampleLevel(lightmapAtlas, iblSampler, input.uv1.zw, 0.0).rgb * lmBoost;
if (hasBakedLightmap) {
    bakedAo = textureSampleLevel(lightmapAoAtlas, iblSampler, input.uv1.zw, 0.0).r;
}
if (hasBakedLightmap) {
    irradiance = mix(irradiance, lightmapSample, lmFactor);
} else if (!instanceHasLightmap && shProbeVolume.boundsMin.w > 0.5 && lmStrength > 0.001) {
    let shBoost = max(lmStrength, 1.0);
    let shIrradiance = evalShProbeVolume(input.world_position, N) * shBoost;
    shFactor = saturate(lmStrength);
    irradiance = mix(irradiance, shIrradiance, shFactor);
}
// [[/PBR_LIGHTMAP]]

var irradianceBack = vec3<f32>(0.0);
if (dtAmt > 0.0 || transmissionAmt > 0.0) {
    irradianceBack = textureSampleLevel(irradianceMap, iblSampler, -N, 0.0).rgb;
}
var diffuseIBL = irradiance * albedo * (1.0 - dtAmt);
let diffuseIBL_dt = irradianceBack * dtColor * dtAmt;
let transmittedDiffuse = irradianceBack * albedo;

// Screen-space refraction (KHR_materials_transmission + KHR_materials_dispersion + KHR_materials_volume)
let opaqueSize = vec2<f32>(textureDimensions(sceneOpaqueColor));
let uv_s = input.clip_position.xy / max(opaqueSize, vec2<f32>(1.0));
var dtBehind = vec3<f32>(0.0);
if (dtAmt > 0.0) {
    dtBehind = textureSampleLevel(sceneOpaqueColor, sceneOpaqueSampler, uv_s, 0.0).rgb * dtColor;
}
let pos_v = (frame.viewMatrix * vec4<f32>(input.world_position, 1.0)).xyz;
let I_view = normalize(pos_v);
let N_view = normalize((frame.viewMatrix * vec4<f32>(N, 0.0)).xyz);
let eta = 1.0 / max(ior_safe, 1.0);
let T_view = refract(I_view, N_view, eta);
// Tison: only what the ripples bend moves the picture. The engine also slid it as a whole, then hid three
// quarters of the result under the straight picture. The shift is in metres, so it shrinks with distance.
let N_calm = normalize((frame.viewMatrix * vec4<f32>(normalize(input.world_normal), 0.0)).xyz);
let T_calm = refract(I_view, faceForward(N_calm, I_view, N_calm), eta);
let ssrScale = transmissionAmt * material.thicknessFactor * 0.5 / max(length(pos_v), 0.5);
let T_ok = dot(T_view, T_view) > 1e-8;
let parallax = (T_view.xy - T_calm.xy) * ssrScale * vec2<f32>(frame.projectionMatrix[0][0], -frame.projectionMatrix[1][1]);
let uv_r_raw = uv_s + parallax;
let ssrUvLo = vec2<f32>(0.02);
let ssrUvHi = vec2<f32>(0.98);
let ssrInBounds = all(uv_r_raw > ssrUvLo) && all(uv_r_raw < ssrUvHi);
let uv_r = select(uv_s, uv_r_raw, T_ok && ssrInBounds);

// [[PBR_STRIP:s:khr_dispersion]]
let halfSpread = (ior_safe - 1.0) * 0.025 * material.dispersionFactor;
let ior_r = max(ior_safe - halfSpread, 1.0);
let ior_b = ior_safe + halfSpread;
let T_r = refract(I_view, N_view, 1.0 / max(ior_r, 1.0));
let T_b = refract(I_view, N_view, 1.0 / max(ior_b, 1.0));
let chromaBoost = 1.0 + 6.0 * saturate(material.dispersionFactor / 5.0);
let chromaScale = max(ssrScale, 0.07 * transmissionAmt * saturate(material.dispersionFactor / 5.0));
let uv_disp_r_raw = uv_s + mix(T_view.xy, T_r.xy, chromaBoost) * chromaScale;
let uv_disp_b_raw = uv_s + mix(T_view.xy, T_b.xy, chromaBoost) * chromaScale;
let ok_disp_r = dot(T_r, T_r) > 1e-8 && all(uv_disp_r_raw > ssrUvLo) && all(uv_disp_r_raw < ssrUvHi);
let ok_disp_b = dot(T_b, T_b) > 1e-8 && all(uv_disp_b_raw > ssrUvLo) && all(uv_disp_b_raw < ssrUvHi);
let uv_disp_r = select(uv_r, uv_disp_r_raw, ok_disp_r);
let uv_disp_b = select(uv_r, uv_disp_b_raw, ok_disp_b);
let bgParallax = min(
    vec3<f32>(
        textureSampleLevel(sceneOpaqueColor, sceneOpaqueSampler, uv_disp_r, 0.0).r,
        textureSampleLevel(sceneOpaqueColor, sceneOpaqueSampler, uv_r, 0.0).g,
        textureSampleLevel(sceneOpaqueColor, sceneOpaqueSampler, uv_disp_b, 0.0).b
    ),
    vec3<f32>(8.0)
);
// [[PBR_STRIP:e:khr_dispersion]]

let refractedBg = bgParallax;
let glassTint = albedo;
// Transmission blur scales by `applyIorToRoughness` so `ior = 1.0` stays completely sharp at any roughness.
let ssrAmt = clamp(transmissionAmt, 0.0, 1.0) * pow(1.0 - transRoughIbl, 4.0);
let transmittedEnv = mix(transmittedDiffuse, refractedBg * glassTint, ssrAmt);

// [[PBR_STRIP:s:khr_volume]]
let uv_thickness = w3dts_uv_transform_from_packed(input.uv, input.uv1.xy, material.uvTfThicknessOs, material.uvTfThicknessRs);
let thickTex = textureSample(thicknessTexture, textureSampler, uv_thickness).g;
let thicknessMesh = max(material.thicknessFactor * thickTex, 0.0);
let thicknessWorld = thicknessMesh * max(abs(input.world_scale), 1e-5);
let attDist = material.attenuationDistance;
let attDistSafe = select(1e6, attDist, attDist > 1e-5);
let absorptionCoeff = -log(max(material.attenuationColor, vec3<f32>(1e-5))) / attDistSafe;
let volumeTransmittance = exp(-absorptionCoeff * thicknessWorld);
let transmittedEnvVol = transmittedEnv * volumeTransmittance;
// [[PBR_STRIP:e:khr_volume]]

var R_vec: vec3<f32>;
if (anisotropy != 0.0) {
    var bentNormal = N;
    let bent_c0 = cross(B, V);
    let bent_c0_len = length(bent_c0);
    let bent_c1 = cross(bent_c0, B);
    let bent_c1_len = length(bent_c1);
    if (bent_c0_len > 1e-5 && bent_c1_len > 1e-5) {
        bentNormal = bent_c1 / bent_c1_len;
    }
    let term = 1.0 - anisotropy * (1.0 - roughnessIbl);
    let a_mix = term * term * term * term;
    bentNormal = normalize(mix(bentNormal, N, a_mix));
    R_vec = reflect(-V, bentNormal);
} else {
    R_vec = reflect(-V, N);
}

let maxPrefilterLod = f32(max(textureNumLevels(prefilterMap), 1u) - 1u);
var prefilteredColor = textureSampleLevel(prefilterMap, iblSampler, R_vec, roughnessIbl * maxPrefilterLod).rgb;

// [[PBR_PROBE_BLEND]]
let maxProbeLod = f32(max(textureNumLevels(probePrefilter), 1u) - 1u);
var probeIrradianceSum = vec3<f32>(0.0);
var probeSpecularSum = vec3<f32>(0.0);
var probeWeightSum = 0.0;
for (var pi: u32 = 0u; pi < min(reflectionProbes.count, 4u); pi = pi + 1u) {
    let pr = reflectionProbes.probes[pi];
    let pw = reflectionProbeWeight(input.world_position, pr.centerRadius.xyz, pr.centerRadius.w, pr.boxHalf.xyz, pr.boxHalf.w);
    let useBox = pr.boxHalf.x > 1e-3;
    let dirN = select(N, boxParallaxDir(N, input.world_position, pr.centerRadius.xyz, pr.boxHalf.xyz), useBox);
    let dirR = select(R_vec, boxParallaxDir(R_vec, input.world_position, pr.centerRadius.xyz, pr.boxHalf.xyz), useBox);
    probeIrradianceSum += textureSampleLevel(probeIrradiance, iblSampler, dirN, i32(pi), 0.0).rgb * pw;
    probeSpecularSum += textureSampleLevel(probePrefilter, iblSampler, dirR, i32(pi), roughnessIbl * maxProbeLod).rgb * pw;
    probeWeightSum += pw;
}
if (probeWeightSum > 1e-4) {
    let blend = saturate(probeWeightSum);
    let probeIrrBlend = blend * saturate(1.0 - max(lmFactor, shFactor));
    irradiance = mix(irradiance, probeIrradianceSum / probeWeightSum, probeIrrBlend);
    prefilteredColor = mix(prefilteredColor, probeSpecularSum / probeWeightSum, blend);
    diffuseIBL = irradiance * albedo * (1.0 - dtAmt);
}
prefilteredColor = mix(prefilteredColor, hybridReflTex.rgb, hybridReflGate);
let hybridSpecOcc = clamp(pow(NdotV + hybridAo, exp2(-16.0 * roughnessIbl - 1.0)) - 1.0 + hybridAo, 0.0, 1.0);
prefilteredColor *= mix(hybridSpecOcc, 1.0, hybridReflGate);
// [[/PBR_PROBE_BLEND]]

// Lagarde specular occlusion from material AO (equals 1.0 when ao == 1.0, so White Furnace stays exact).
let matSpecOcc = clamp(pow(NdotV + ao, exp2(-16.0 * roughnessIbl - 1.0)) - 1.0 + ao, 0.0, 1.0);
let specularIBL = prefilteredColor * FssEss * matSpecOcc;
let multiScatterIBL = irradiance * FmsEms * ao;

// Clearcoat IBL (KHR_materials_clearcoat: F0 = 0.04, F90 = 1.0, attenuates base substrate)
let R_cc = reflect(-V, Nc);
let hybridClearcoatGate = (1.0 - smoothstep(0.6 * hybridRoughMax, hybridRoughMax, clearcoatRoughnessIbl)) * hybridReflConf;
var prefilteredClearcoat = vec3<f32>(0.0);
var brdfCc = vec2<f32>(0.0);
if (clearcoatAmt > 0.0) {
    prefilteredClearcoat = mix(
        textureSampleLevel(prefilterMap, iblSampler, R_cc, clearcoatRoughnessIbl * maxPrefilterLod).rgb,
        hybridReflTex.rgb,
        hybridClearcoatGate
    );
    brdfCc = textureSampleLevel(brdfLUT, iblSampler, vec2(NcdotV, clearcoatRoughnessIbl), 0.0).rg;
}
let Fcc_ibl = vec3<f32>(0.04) * brdfCc.x + vec3<f32>(1.0) * brdfCc.y;
let ccSpecOcc = clamp(pow(NcdotV + ao, exp2(-16.0 * clearcoatRoughnessIbl - 1.0)) - 1.0 + ao, 0.0, 1.0);
let clearcoatIBL = prefilteredClearcoat * clearcoatAmt * Fcc_ibl * ccSpecOcc;
let clearcoatBaseAttenIbl = vec3<f32>(1.0) - clearcoatAmt * Fcc_ibl;

// Charlie microfiber sheen IBL (KHR_materials_sheen)
var prefilteredSheen = vec3<f32>(0.0);
if (maxSheenColor > 0.0) {
    prefilteredSheen = textureSampleLevel(prefilterMap, iblSampler, R_vec, sheenRoughness * maxPrefilterLod).rgb;
}
let sheenIBL = prefilteredSheen * sheenColor * sheenLutV * ao;

// Energy-conserving coupling of diffuse, transmission (un-occluded by material AO), specular, sheen, and clearcoat
let diffuseIBL_surf = kD_IBL * (diffuseIBL + diffuseIBL_dt) * (1.0 - transmissionAmt) * ao;
let nonReflectedTransWeight = max(vec3<f32>(0.0), vec3<f32>(1.0) - FssEss - FmsEms) * (1.0 - metallic);
let transmittedIBL =
    transmittedEnvVol * nonReflectedTransWeight * transmissionAmt +
    dtBehind * kD_IBL * dtAmt * (1.0 - transmissionAmt);

let baseSubstrateIBL =
    diffuseIBL_surf +
    transmittedIBL +
    (specularIBL + multiScatterIBL) * frame.ambientLightIntensity;

let ambient =
    (baseSubstrateIBL * albedoSheenScalingV + sheenIBL * frame.ambientLightIntensity) * clearcoatBaseAttenIbl +
    clearcoatIBL * frame.ambientLightIntensity;

let directDiffuseScale = saturate(1.0 - lmFactor);
let directSpecLmScale = mix(1.0, 1.0 - smoothstep(0.55, 0.85, roughnessIbl), lmFactor);
var Lo =
    totalDirectDiffuse * directDiffuseScale * (1.0 - transmissionAmt) +
    totalDirectSpecular * directSpecLmScale +
    totalTransmittedDirect * clearcoatBaseAttenIbl;


// --- 7. Ambient Fallback (scenes without IBL) & Final Output ---

// A dark lightmap texel is still baked ambient; the flat fallback would light it brighter than the bake.
let ibl_active = length(irradiance) > 0.01 || lmFactor > 0.001;
let flat_ambient = select(
    sceneLights.ambientColor.rgb * albedo * (1.0 - metallic) * 0.12 * frame.ambientLightIntensity * ao,
    vec3<f32>(0.0),
    ibl_active
);

var final_color = Lo + ambient + flat_ambient + emission;
if (ALPHA_MODE == 2u) {
    if (alpha < material.alphaCutoff) {
        discard;
    }
}

let Fnv_glass = fresnelSchlickF90(NdotV, F0_ibl, F90_ibl);
let fresnelMean = (Fnv_glass.x + Fnv_glass.y + Fnv_glass.z) / 3.0;
let edgeGlassAlpha = clamp(fresnelMean * 0.52 + 0.07, 0.06, 0.95);
let glassAlpha = mix(edgeGlassAlpha, 1.0, transmissionAmt);
var final_alpha = mix(alpha, glassAlpha, transmissionAmt);
// Tison: blending let the straight picture show through the bent one. The surface lays its own background, bent too.
if (transmissionAmt > 0.0 && ALPHA_MODE != 2u) {
    final_color = mix(bgParallax, final_color, final_alpha);
    final_alpha = 1.0;
}
if (ALPHA_MODE == 2u) {
    final_alpha = 1.0;
}

var shadow_factor_out = roughnessIbl;

if (showAnisoTextureDebug) {
    final_color = anisoTex.rgb;
    final_alpha = 1.0;
}

let hybridDebug = hybridIblParams.debugView;
if (hybridDebug > 0.5 && hybridIblParams.enabled > 0.5) {
    if (hybridDebug < 1.5) {
        final_color = hybridReflTex.rgb / (vec3<f32>(1.0) + hybridReflTex.rgb);
    } else if (hybridDebug < 2.5) {
        final_color = vec3<f32>(hybridShadowTex.r);
    } else if (hybridDebug < 3.5) {
        final_color = vec3<f32>(hybridShadowConf);
    } else if (hybridDebug < 4.5) {
        let hybridDepthRejected = hybridIblParams.enabled > 0.5 && hybridShadowTex.g > 0.0 && !hybridDepthOk;
        let hybridDepthMiss = hybridShadowTex.g <= 0.0;
        final_color = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0), hybridDepthMiss);
        final_color = select(final_color, vec3<f32>(1.0, 0.0, 0.0), hybridDepthRejected);
    } else if (hybridDebug < 5.5) {
        final_color = hybridGiTex.rgb / (vec3<f32>(1.0) + hybridGiTex.rgb);
    } else if (hybridDebug < 6.5) {
        final_color = hybridLightVisTex.rgb;
    } else if (hybridDebug < 7.5) {
        final_color = vec3<f32>(hybridLightVisTex.a);
    } else if (hybridDebug < 8.5) {
        let hybridGNorm = textureLoad(hybridGNormal, hybridPx, 0);
        final_color = vec3<f32>(hybridGNorm.z);
    } else {
        final_color = textureLoad(hybridGAlbedo, hybridPx, 0).rgb;
    }
    final_alpha = 1.0;
}

if (frame.debugViewMode >= 1u && frame.debugViewMode <= 9u) {
    let dvm = frame.debugViewMode;
    if (dvm == 1u) {
        final_color = albedo;
    } else if (dvm == 2u) {
        final_color = N * 0.5 + 0.5;
    } else if (dvm == 3u) {
        final_color = vec3<f32>(roughnessIbl);
    } else if (dvm == 4u) {
        final_color = vec3<f32>(metallic);
    } else if (dvm == 5u) {
        final_color = vec3<f32>(bakedAo);
    } else if (dvm == 6u) {
        final_color = select(
            vec3<f32>(0.03),
            lightmapSample / (vec3<f32>(1.0) + lightmapSample),
            instanceHasLightmap && lmFactor > 0.001
        );
    } else if (dvm == 7u) {
        let cell = floor(input.uv1.zw * lmAtlasRes);
        let checker = fract((cell.x + cell.y) * 0.5) * 2.0;
        let uvTint = vec3<f32>(fract(input.uv1.zw.x), fract(input.uv1.zw.y), 0.25);
        let densityPattern = mix(uvTint * 0.45, uvTint, checker);
        final_color = select(vec3<f32>(0.08, 0.02, 0.02), densityPattern, instanceHasLightmap);
    } else if (dvm == 8u) {
        let irradMapped = irradiance / (vec3<f32>(1.0) + irradiance);
        final_color = irradMapped;
    } else if (dvm == 9u) {
        final_color = select(vec3<f32>(0.18, 0.18, 0.2), vec3<f32>(0.15, 0.85, 0.35), instanceHasLightmap);
    }
    final_alpha = 1.0;
}
