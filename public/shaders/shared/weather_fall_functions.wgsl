// Rain streaks and snow flakes for Tison: one soft spot, stretched by the quad.
// `fall` comes from the Precipitation particle node: x = widest size on screen in pixels, w = opacity.

fn weather_fall_look(uv: vec2<f32>, fall: vec4<f32>, amount: f32) -> vec4<f32> {
    let r = length(uv - vec2<f32>(0.5, 0.5)) * 2.0;
    let body = 1.0 - smoothstep(0.35, 1.0, r);

    // A drop brushing the camera would fill the view: it fades out instead.
    let pixels = 1.0 / max(fwidth(uv.x), 1e-5);
    let near = 1.0 - smoothstep(fall.x * 0.5, fall.x, pixels);

    // Dimmed with the sky, so it never glows at night.
    let sun = clamp(frame.lightColor, vec3<f32>(0.0), vec3<f32>(1.0));
    let sky = mix(0.4, 1.0, dot(sun, vec3<f32>(0.3333)));
    return vec4<f32>(vec3<f32>(0.93, 0.96, 1.0) * sky, body * near * fall.w * amount);
}
