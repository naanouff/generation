// Rain streaks and snow flakes for Tison: one soft spot, stretched by the quad.
// `fall` comes from the Precipitation particle node: x = widest size on screen in pixels,
// y = lean in the wind, z = share of the quad the streak fills, w = opacity.

fn weather_fall_look(uv: vec2<f32>, fall: vec4<f32>, amount: f32) -> vec4<f32> {
    // The wind blows along world X: the lean follows the side the camera sees it from.
    let spot = uv - vec2<f32>(0.5, 0.5);
    let lean = fall.y * frame.viewMatrix[0][0];
    let r = length(vec2<f32>((spot.x - lean * spot.y) / fall.z, spot.y)) * 2.0;
    let body = 1.0 - smoothstep(0.35, 1.0, r);

    // A drop brushing the camera would fill the view: it fades out instead.
    let pixels = fall.z / max(fwidth(uv.x), 1e-5);
    let near = 1.0 - smoothstep(fall.x * 0.5, fall.x, pixels);

    // Dimmed with the sky, so it never glows at night.
    let sun = clamp(frame.lightColor, vec3<f32>(0.0), vec3<f32>(1.0));
    let sky = mix(0.4, 1.0, dot(sun, vec3<f32>(0.3333)));
    return vec4<f32>(vec3<f32>(0.93, 0.96, 1.0) * sky, body * near * fall.w * amount);
}


// A raindrop bursting where it lands: a ring opens while a crown of droplets jumps and falls back.
// `drop` comes from the splash instance: x = its place in the beat, y = its own chance.
fn weather_splash_look(uv: vec2<f32>, drop: vec4<f32>, amount: f32) -> vec4<f32> {
    let age = fract(frame.totalTime * (0.75 + 0.35 * drop.y) + drop.x) * 2.6;
    let p = vec2<f32>(uv.x * 2.0 - 1.0, 1.0 - uv.y);
    let soft = max(fwidth(p.y) * 1.2, 0.03);

    let d = length(vec2<f32>(p.x, (p.y - 0.3) * 3.2));
    let ring = (1.0 - smoothstep(0.0, 0.07 + soft * 2.0, abs(d - 0.15 - age * 0.62))) * 0.45;

    var crown = 0.0;
    for (var i = 0; i < 5; i = i + 1) {
        let own = fract(drop.y * 7.31 + f32(i) * 0.618);
        let side = (f32(i) - 2.0) * 0.34 + (own - 0.5) * 0.2;
        let spot = vec2<f32>(side * age, 0.3 + (1.7 + own) * age - (1.9 + own) * age * age);
        crown = max(crown, 1.0 - smoothstep(0.02, 0.03 + soft, length(p - spot)));
    }

    let alive = select(0.0, 1.0, age < 1.0 && drop.y <= amount);
    let far = smoothstep(3.0, 7.0, 1.0 / max(fwidth(uv.x), 1e-5));
    let sun = clamp(frame.lightColor, vec3<f32>(0.0), vec3<f32>(1.0));
    let sky = mix(0.4, 1.0, dot(sun, vec3<f32>(0.3333)));
    let fade = 1.0 - age * age;
    return vec4<f32>(vec3<f32>(0.93, 0.97, 1.0) * sky, max(ring, crown) * fade * alive * far * 0.85);
}
