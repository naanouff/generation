/**
 * @file unlit_master_node.wgsl
 * @description Template de logique pour le master node "Unlit".
 * Il gère l'albedo, l'alpha et le masquage (alpha cutout).
 */

// --- Unlit Shading (Généré par UnlitMasterNode) ---

// 1. Gestion de l'Alpha Masking
// 'ALPHA_MODE' est une constante (ex: const ALPHA_MODE: u32 = 2u;) définie par le ShaderGraphCompiler.
// 2u correspond à 'MASK'.
if (ALPHA_MODE == 2u) {
    // {{alpha_cutoff}} provient d'une propriété du graphe (ex: material.alphaCutoff)
    if ({{alpha}} < {{alpha_cutoff}}) {
        discard;
    }
}

// 2. Assignation finale
// Le 'main_shader.wgsl' s'attend à ce que 'final_color' et 'final_alpha' soient définis.
var final_color = {{albedo}};
var final_alpha = {{alpha}};
var shadow_factor_out = 1.0;

if (frame.debugViewMode >= 1u && frame.debugViewMode <= 9u) {
    let dvm = frame.debugViewMode;
    if (dvm == 2u) {
        final_color = normalize(input.world_normal) * 0.5 + 0.5;
    } else if (dvm == 3u) {
        final_color = vec3<f32>(1.0);
    } else if (dvm == 4u || dvm == 5u || dvm == 7u) {
        final_color = vec3<f32>(0.0);
    } else if (dvm == 6u) {
        final_color = vec3<f32>(1.0);
    } else if (dvm == 8u) {
        let stripe = step(0.5, fract((input.clip_position.x + input.clip_position.y) * 0.08));
        final_color = mix(vec3<f32>(0.18, 0.14, 0.10), vec3<f32>(0.36, 0.24, 0.12), stripe);
    }
    final_alpha = 1.0;
}