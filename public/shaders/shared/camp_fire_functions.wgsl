// Camp fire looks for Tison: flat cartoon bands, slow motion, soft enough to keep the camp readable.
// `life` comes from the FireLife particle node: x = age 0..1, y = per-particle seed.
// Each look returns rgb (linear, above 1 where it should glow) and alpha.

fn camp_fire_hash(p: vec2<f32>) -> f32 {
    return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453123);
}

fn camp_fire_noise(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let a = camp_fire_hash(i);
    let b = camp_fire_hash(i + vec2<f32>(1.0, 0.0));
    let c = camp_fire_hash(i + vec2<f32>(0.0, 1.0));
    let d = camp_fire_hash(i + vec2<f32>(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn camp_fire_fbm(p: vec2<f32>) -> f32 {
    return camp_fire_noise(p) * 0.62 + camp_fire_noise(p * 2.1 + vec2<f32>(5.2, 1.3)) * 0.38;
}

// One flame tongue: 1 on its axis, 0 on its edge, negative outside. Round at the foot, pointed at the tip.
fn camp_flame_tongue(p: vec2<f32>, center: f32, width: f32, height: f32) -> f32 {
    let k = clamp(p.y / height, 0.0, 1.0);
    let profile = pow(1.0 - k, 0.8) * (0.62 + 0.38 * smoothstep(0.0, 0.24, k));
    let over = max(p.y / height - 1.0, 0.0) * 3.0;
    return 1.0 - abs(p.x - center * (1.0 - k * 0.55)) / max(width * profile, 0.02) - over;
}

fn camp_flame_look(uv: vec2<f32>, life: vec4<f32>, time: f32) -> vec4<f32> {
    let y = 1.0 - uv.y;
    let sway = (camp_fire_noise(vec2<f32>(y * 1.7 - time * 0.85, 3.7)) - 0.5) * 0.62 * y;
    let p = vec2<f32>((uv.x - 0.5) * 2.0 + sway, y);

    let main_h = 0.8 + 0.16 * camp_fire_noise(vec2<f32>(time * 1.15, 1.0));
    let left_h = 0.44 + 0.26 * camp_fire_noise(vec2<f32>(time * 1.4, 7.0));
    let right_h = 0.4 + 0.3 * camp_fire_noise(vec2<f32>(time * 1.25, 13.0));
    var heat = camp_flame_tongue(p, 0.02, 0.44, main_h);
    heat = max(heat, camp_flame_tongue(p, -0.46, 0.34, left_h));
    heat = max(heat, camp_flame_tongue(p, 0.5, 0.32, right_h));
    heat = max(heat, -1.0);

    // Rising noise bites the edge harder near the tip, which frees small licks.
    let bite = camp_fire_fbm(vec2<f32>(p.x * 2.6, y * 2.9 - time * 1.35)) - 0.5;
    heat = heat + bite * (0.35 + y * 1.25);

    let edge = smoothstep(0.02, 0.1, heat);
    let inner = heat - y * 0.32;
    var color = vec3<f32>(1.0, 0.16, 0.025);
    color = mix(color, vec3<f32>(1.22, 0.4, 0.04), smoothstep(0.1, 0.2, inner));
    color = mix(color, vec3<f32>(1.35, 0.74, 0.12), smoothstep(0.34, 0.44, inner));
    color = mix(color, vec3<f32>(1.45, 1.16, 0.46), smoothstep(0.6, 0.7, inner));

    let foot = smoothstep(0.0, 0.08, y);
    let frame_fade = smoothstep(0.0, 0.06, uv.x) * smoothstep(0.0, 0.06, 1.0 - uv.x) * smoothstep(0.0, 0.05, uv.y);
    return vec4<f32>(color, edge * foot * frame_fade * 0.96);
}

fn camp_spark_look(uv: vec2<f32>, life: vec4<f32>, time: f32) -> vec4<f32> {
    let r = length(uv - vec2<f32>(0.5, 0.5)) * 2.0;
    let core = 1.0 - smoothstep(0.35, 0.6, r);
    let halo = (1.0 - smoothstep(0.2, 1.0, r)) * 0.35;
    let twinkle = 0.75 + 0.25 * sin(time * 7.0 + life.y * 40.0);
    let hot = vec3<f32>(1.5, 0.95, 0.32);
    let ember = vec3<f32>(1.1, 0.24, 0.04);
    let fade = 1.0 - smoothstep(0.6, 1.0, life.x);
    return vec4<f32>(mix(hot, ember, smoothstep(0.1, 0.75, life.x)), max(core, halo) * fade * twinkle);
}

fn camp_smoke_look(uv: vec2<f32>, life: vec4<f32>, time: f32) -> vec4<f32> {
    let centered = (uv - vec2<f32>(0.5, 0.5)) * 2.0;
    let turn = life.y * 6.2831853 + life.x * (life.y - 0.5) * 2.4;
    let spun = vec2<f32>(
        centered.x * cos(turn) - centered.y * sin(turn),
        centered.x * sin(turn) + centered.y * cos(turn)
    );
    let billow = camp_fire_fbm(spun * 1.7 + vec2<f32>(life.y * 31.0, life.x * 1.6));

    // The puff frays as it ages instead of staying a clean disc.
    let body = 1.0 - length(centered) + (billow - 0.5) * (0.55 + life.x * 0.75);
    let rim = 1.0 - smoothstep(0.82, 1.0, length(centered));
    let shape = smoothstep(0.14, 0.34 + life.x * 0.3, body) * rim;

    // Lit from above, in two flat tones, and dimmed with the sky so it never glows at night.
    let lit = smoothstep(-0.12, 0.16, -centered.y * 0.7 + (billow - 0.5) * 1.1);
    let sun = clamp(frame.lightColor, vec3<f32>(0.0), vec3<f32>(1.0));
    let sky = mix(vec3<f32>(dot(sun, vec3<f32>(0.3333))), sun, 0.25);
    var color = mix(vec3<f32>(0.36, 0.35, 0.38), vec3<f32>(0.72, 0.7, 0.67), lit) * sky;
    let glow = 1.0 - smoothstep(0.0, 0.22, life.x);
    color = color + vec3<f32>(0.5, 0.17, 0.03) * glow * (1.0 - lit * 0.5);

    let fade = smoothstep(0.0, 0.12, life.x) * pow(1.0 - life.x, 1.25);
    return vec4<f32>(color, shape * fade * 0.55);
}

/** Thick smoke of damp wood: darker than snow, or it would vanish in front of it. */
fn storm_smoke_look(uv: vec2<f32>, life: vec4<f32>, time: f32) -> vec4<f32> {
    let puff = camp_smoke_look(uv, life, time);
    return vec4<f32>(puff.rgb * 0.4, min(1.0, puff.a * 1.5));
}
