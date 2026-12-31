// The painted body, recoloured for one person. The paint itself says what is skin and what is hair:
// skin is orange and light, hair is brown and dark, cloth is pale or yellower, eyes are grey.

fn avatar_look(texel: vec4<f32>, skin_tint: vec4<f32>, hair_tint: vec4<f32>) -> vec4<f32> {
    // Judged as painted, in sRGB.
    let c = pow(max(texel.rgb, vec3<f32>(0.0)), vec3<f32>(1.0 / 2.2));
    let high = max(c.r, max(c.g, c.b));
    let low = min(c.r, min(c.g, c.b));
    let saturation = (high - low) / max(high, 1e-4);
    let yellow = (c.g - c.b) / max(c.r - c.b, 1e-3);
    let light = smoothstep(0.36, 0.5, dot(c, vec3<f32>(0.3, 0.59, 0.11)));
    let warm = step(c.g, c.r);
    let skin = warm * light * smoothstep(0.27, 0.36, saturation) * (1.0 - smoothstep(0.42, 0.52, yellow));
    let hair = warm * (1.0 - light) * smoothstep(0.25, 0.38, saturation);
    let tint = mix(vec3<f32>(1.0), skin_tint.rgb, skin) * mix(vec3<f32>(1.0), hair_tint.rgb, hair);
    return vec4<f32>(min(texel.rgb * tint, vec3<f32>(1.0)), texel.a);
}
