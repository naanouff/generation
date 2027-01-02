// Heat reach of the selected fire, painted by the ground and the grass so it hugs the relief.
// zone: xy = fire position on the ground plane, z = radius in metres (negative when the fire is out), w = reveal 0..1 (0 when nothing is selected).

fn valley_heat_line(value: f32, target_value: f32, width: f32) -> f32 {
    return 1.0 - smoothstep(width * 0.5, width, abs(value - target_value));
}

fn valley_heat_ramp(t: f32) -> vec3<f32> {
    let hot = vec3<f32>(1.0, 0.72, 0.2);
    let warm = vec3<f32>(1.0, 0.36, 0.07);
    let mild = vec3<f32>(0.86, 0.15, 0.13);
    let cool = vec3<f32>(0.5, 0.13, 0.36);
    var color = mix(hot, warm, smoothstep(0.0, 0.34, t));
    color = mix(color, mild, smoothstep(0.3, 0.72, t));
    return mix(color, cool, smoothstep(0.68, 1.0, t));
}

// rgb = tint, a = coverage.
fn valley_heat_paint(pos: vec3<f32>, zone: vec4<f32>, time: f32) -> vec4<f32> {
    let cold = zone.z < 0.0;
    let radius = max(abs(zone.z), 0.001);
    let dist = length(pos.xz - zone.xy);
    let t = dist / radius;
    let inside = 1.0 - smoothstep(radius - 0.12, radius, dist);

    // Warmth falls in a straight line from the fire, so coverage does too.
    var cover = mix(0.78, 0.42, clamp(t, 0.0, 1.0));
    // One thin line per quarter of the reach, then a firm border where the warmth stops.
    let quarter = radius * 0.25;
    let ring = round(dist / quarter);
    let inner_ring = select(0.0, valley_heat_line(dist, ring * quarter, 0.09), ring >= 1.0 && ring <= 3.0);
    let border = valley_heat_line(dist, radius - 0.16, 0.2);
    let wave = pow(0.5 + 0.5 * sin(dist * 0.9 - time * 1.3), 6.0) * (1.0 - t) * 0.1;
    cover = cover + wave + inner_ring * 0.2;

    var color = valley_heat_ramp(clamp(t, 0.0, 1.0));
    color = mix(color, vec3<f32>(1.0, 0.62, 0.28), clamp(inner_ring * 0.45 + border * 0.9, 0.0, 1.0));
    cover = max(cover, border * 0.9);
    if (cold) {
        // No warmth to grade: an even ash veil, with the same rings and border.
        color = mix(vec3<f32>(0.42, 0.5, 0.62), vec3<f32>(0.82, 0.88, 0.96), clamp(inner_ring * 0.45 + border * 0.9, 0.0, 1.0));
        cover = max(0.4 + inner_ring * 0.2, border * 0.9);
    }
    return vec4<f32>(color, clamp(cover, 0.0, 0.92) * inside * zone.w);
}

fn valley_heat_albedo(ground: vec4<f32>, pos: vec3<f32>, zone: vec4<f32>, time: f32) -> vec4<f32> {
    if (zone.w <= 0.0) {
        return ground;
    }
    let heat = valley_heat_paint(pos, zone, time);
    // Tint by luminance: mixing red straight into green meadow would turn to mud.
    let luma = dot(ground.rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
    let tinted = heat.rgb * (0.3 + luma * 2.2);
    return vec4<f32>(mix(ground.rgb, tinted, heat.a), ground.a);
}

// A share of the tint is emitted so the reach still reads at night and in shadow.
fn valley_heat_glow(base: vec4<f32>, pos: vec3<f32>, zone: vec4<f32>, time: f32) -> vec4<f32> {
    if (zone.w <= 0.0) {
        return base;
    }
    let heat = valley_heat_paint(pos, zone, time);
    return vec4<f32>(base.rgb + heat.rgb * heat.a * 0.14, base.a);
}
