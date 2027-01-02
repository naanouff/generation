// The painted body, recoloured for one person. The paint itself says what is skin and what is hair:
// skin is orange and light, hair is brown and dark, cloth is pale or yellower, eyes are grey.
// `surface.gb` says where the point is from the middle of the iris, in radii. `eye_tint.a` is how much of the paint it takes.

fn avatar_look(texel: vec4<f32>, skin_tint: vec4<f32>, hair_tint: vec4<f32>, eye_tint: vec4<f32>, surface: vec4<f32>) -> vec4<f32> {
    // Judged as painted, in sRGB.
    let c = pow(max(texel.rgb, vec3<f32>(0.0)), vec3<f32>(1.0 / 2.2));
    let high = max(c.r, max(c.g, c.b));
    let low = min(c.r, min(c.g, c.b));
    let saturation = (high - low) / max(high, 1e-4);
    let yellow = (c.g - c.b) / max(c.r - c.b, 1e-3);
    let luma = dot(c, vec3<f32>(0.3, 0.59, 0.11));
    let light = smoothstep(0.36, 0.5, luma);
    let warm = step(c.g, c.r);
    let skin = warm * light * smoothstep(0.27, 0.36, saturation) * (1.0 - smoothstep(0.42, 0.52, yellow));
    let hair = warm * (1.0 - light) * smoothstep(0.25, 0.38, saturation);
    // What shines is an eye: its colour is its own.
    let dull = step(0.95, surface.r);
    let tint = mix(vec3<f32>(1.0), skin_tint.rgb, skin * dull) * mix(vec3<f32>(1.0), hair_tint.rgb, hair * dull);
    // Above 1, `surface.r` says where a beard may grow, and `skin_tint.a` how closely it is shaved. The skin shows between the hairs.
    let stubble = clamp(surface.r - 1.0, 0.0, 1.0) * (1.0 - skin_tint.a) * skin * 0.62;
    let painted = mix(min(texel.rgb * tint, vec3<f32>(1.0)), min(vec3<f32>(0.075, 0.042, 0.03) * hair_tint.rgb, vec3<f32>(0.4)), stubble);
    // The iris is a ring around a black pupil: the white, the eyelid and the painted glint keep their colour.
    let away = length(surface.gb);
    let disc = 1.0 - smoothstep(0.86, 0.98, away);
    let dark = 1.0 - smoothstep(0.48, 0.62, luma);
    let ring = eye_tint.rgb * mix(1.25, 0.4, smoothstep(0.55, 0.95, away));
    let iris = mix(vec3<f32>(0.006), ring, smoothstep(0.34, 0.46, away));
    return vec4<f32>(mix(painted, iris, disc * dark * eye_tint.a), texel.a);
}

// `surface.r` says how dull the surface is: 1 and more for the skin, 0 for a wet eye, which mirrors the sun and the sky.
fn avatar_roughness(roughness: f32, surface: vec4<f32>) -> f32 {
    return mix(0.07, roughness, min(surface.r, 1.0));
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
    return emission + vec4<f32>(light * mirrored * (1.0 - min(surface.r, 1.0)) * 1.6, 0.0);
}
