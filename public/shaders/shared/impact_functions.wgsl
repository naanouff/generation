// What a tool throws up where it lands. grain.rgb: colour. grain.w: a third of its opacity, plus
// one third for a hard grain, plus two for a spark. The engine keeps an instance colour between 0 and 1.

fn impact_look(uv: vec2<f32>, grain: vec4<f32>, amount: f32) -> vec4<f32> {
    let kind = floor(grain.w * 3.0);
    let strength = grain.w * 3.0 - kind;
    let p = (uv - vec2<f32>(0.5)) * 2.0;
    let sun = clamp(frame.lightColor, vec3<f32>(0.0), vec3<f32>(1.0));
    let sky = mix(0.35, 1.0, dot(sun, vec3<f32>(0.3333)));
    let far = length(p);

    // Dust: a soft, uneven puff.
    let lumps = sin(p.x * 5.1 + grain.r * 31.0) * sin(p.y * 4.3 + grain.w * 2.0) * 0.16;
    let puff = (1.0 - smoothstep(0.1, 1.0, far + lumps)) * (1.0 - smoothstep(0.8, 1.0, far));

    // Chip: a slanted splinter, lighter on one side.
    let edge = max(fwidth(uv.x) * 2.0, 0.04);
    let side = max(abs(p.x * 1.7 + p.y * 0.35), abs(p.y) * 1.1);
    let chip = 1.0 - smoothstep(0.9 - edge, 0.9 + edge, side);
    let facet = 0.78 + 0.3 * step(0.0, p.x + p.y * 0.3);

    if (kind >= 2.0) {
        return vec4<f32>(grain.rgb * 1.6, (1.0 - smoothstep(0.2, 1.0, far)) * strength);
    }
    if (kind >= 1.0) {
        return vec4<f32>(grain.rgb * sky * facet, chip * strength);
    }
    return vec4<f32>(grain.rgb * sky, puff * strength);
}
