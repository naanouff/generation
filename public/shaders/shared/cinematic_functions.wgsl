// Matter for the cut scene sets. Kept apart from the valley: the game never loads a set.

fn stream_hash(p: vec2<f32>) -> f32 {
    return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453);
}

fn stream_noise(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(stream_hash(i), stream_hash(i + vec2<f32>(1.0, 0.0)), u.x),
        mix(stream_hash(i + vec2<f32>(0.0, 1.0)), stream_hash(i + vec2<f32>(1.0, 1.0)), u.x),
        u.y
    );
}

// uv: across from -1 to 1, then metres along the flow. slope.r: how steeply the water falls.
fn torrent_look(uv: vec2<f32>, slope: vec4<f32>, time: f32) -> vec4<f32> {
    let run = uv.y - time * mix(2.4, 5.5, slope.r);
    let sway = (stream_noise(vec2<f32>(uv.x * 2.0, uv.y * 0.5 - time)) - 0.5) * 0.5;
    let long_streaks = stream_noise(vec2<f32>((uv.x + sway) * 7.0, run * 0.9));
    let fine_streaks = stream_noise(vec2<f32>((uv.x + sway) * 19.0, run * 2.6));
    let streaks = long_streaks * 0.6 + fine_streaks * 0.4;

    // Foam where the water falls, along the banks, and in torn sheets everywhere else.
    let rim = smoothstep(0.62, 0.98, abs(uv.x) + (long_streaks - 0.5) * 0.35);
    let foam = clamp(smoothstep(0.62, 0.74, streaks + slope.r * 0.42) + rim * 0.75, 0.0, 1.0);
    let deep = mix(vec3<f32>(0.10, 0.27, 0.32), vec3<f32>(0.24, 0.46, 0.50), smoothstep(0.3, 0.7, streaks));
    return vec4<f32>(mix(deep, vec3<f32>(0.90, 0.95, 0.97), foam), 1.0);
}

// A bed of embers, seen from above or from the side: a hot heart that breathes.
fn ember_look(uv: vec2<f32>, life: vec4<f32>, time: f32) -> vec4<f32> {
    let from_heart = length(uv - vec2<f32>(0.5)) * 2.0;
    let breath = 0.85 + 0.15 * sin(time * 2.3) * sin(time * 0.9 + 1.0);
    let halo = pow(max(0.0, 1.0 - from_heart), 1.6) * breath;
    // The crust cools and splits: the light comes from the cracks.
    let crust = stream_noise(uv * 9.0 + vec2<f32>(0.0, time * 0.05)) * 0.6 + stream_noise(uv * 21.0) * 0.4;
    let heat = halo * mix(0.55, 1.35, crust);
    return vec4<f32>(mix(vec3<f32>(1.0, 0.2, 0.02), vec3<f32>(1.0, 0.75, 0.3), clamp(heat, 0.0, 1.0)) * 2.2, clamp(heat * 1.5, 0.0, 0.95));
}
