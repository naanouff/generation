// The painted body, recoloured for one person. The paint itself says what is skin and what is hair:
// skin is orange and light, hair is brown and dark, cloth is pale or yellower, eyes are grey.

fn avatar_look(texel: vec4<f32>, skin_tint: vec4<f32>, hair_tint: vec4<f32>, surface: vec4<f32>) -> vec4<f32> {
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
    // What shines is an eye: its colour is its own.
    let dull = step(0.95, surface.r);
    let tint = mix(vec3<f32>(1.0), skin_tint.rgb, skin * dull) * mix(vec3<f32>(1.0), hair_tint.rgb, hair * dull);
    return vec4<f32>(min(texel.rgb * tint, vec3<f32>(1.0)), texel.a);
}

// `surface.r` says how dull the surface is: 1 for the skin, 0 for a wet eye, which mirrors the sun and the sky.
fn avatar_roughness(roughness: f32, surface: vec4<f32>) -> f32 {
    return mix(0.07, roughness, surface.r);
}

// The light the film crew brings near the camera, so that an eye never looks dead: the sun of the scene, turned to the
// side of the viewer and kept close to them. A real reflection on the shape of the eye: it follows the gaze, the camera
// and the hour, and fades with the day.
fn avatar_glint(emission: vec4<f32>, normal: vec3<f32>, position: vec3<f32>, surface: vec4<f32>) -> vec4<f32> {
    let view = normalize(frame.cameraPosition - position);
    let ahead = normalize(vec3<f32>(view.x, 0.0, view.z) + vec3<f32>(1e-5, 0.0, 0.0));
    let sun = -normalize(frame.lightDirection);
    let near_side = sun - 2.0 * min(dot(sun, ahead), 0.0) * ahead;
    let toward = dot(near_side, view);
    let aside = normalize(near_side - toward * view + vec3<f32>(0.0, 1e-4, 0.0));
    let angle = min(acos(clamp(toward, -1.0, 1.0)), 0.55);
    let half_way = normalize(view * (1.0 + cos(angle)) + aside * sin(angle));
    let mirrored = smoothstep(0.9945, 0.9968, dot(normalize(normal), half_way));
    let light = clamp(frame.lightColor, vec3<f32>(0.0), vec3<f32>(1.0));
    return emission + vec4<f32>(light * mirrored * (1.0 - surface.r) * 1.6, 0.0);
}
