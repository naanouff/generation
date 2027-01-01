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

// Every look and normal of a set takes the same inputs, see lookGraph.ts. For a stream:
// uv: across from -1 to 1, then metres along the flow. data.r: how steeply the water falls. data.g: how much it boils.
fn torrent_foam(uv: vec2<f32>, data: vec4<f32>, time: f32) -> vec2<f32> {
    let fall = smoothstep(0.35, 0.9, data.r);
    let run = uv.y - time * mix(2.0, 6.5, fall);
    let sway = (stream_noise(vec2<f32>(uv.x * 2.0, uv.y * 0.5 - time)) - 0.5) * mix(0.5, 0.15, fall);
    // On a fall the water stretches into long threads; between two falls it folds into waves.
    let long_streaks = stream_noise(vec2<f32>((uv.x + sway) * mix(5.0, 11.0, fall), run * mix(1.1, 0.7, fall)));
    let fine_streaks = stream_noise(vec2<f32>((uv.x + sway) * mix(15.0, 34.0, fall), run * mix(2.6, 1.3, fall)));
    let streaks = long_streaks * 0.6 + fine_streaks * 0.4;

    // At the foot the foam is thrown about, in lumps that grow and burst.
    let boil = stream_noise(vec2<f32>(uv.x * 6.0 + time * 0.9, uv.y * 2.6 - time * 1.7)) * 0.6
        + stream_noise(vec2<f32>(uv.x * 15.0 - time * 1.3, uv.y * 6.0 - time * 2.6)) * 0.4;
    let pool = data.g * (1.0 - fall);
    let rim = smoothstep(0.62, 0.98, abs(uv.x) + (long_streaks - 0.5) * 0.35);
    // Between two falls, only thin crests catch the light.
    let calm = smoothstep(0.62, 0.84, streaks) * 0.7;
    let curtain = fall * smoothstep(0.24, 0.62, streaks);
    let churned = smoothstep(0.62 - pool * 0.55, 0.80 - pool * 0.35, boil) * smoothstep(0.02, 0.2, pool);
    return vec2<f32>(clamp(max(max(calm, curtain), churned) + rim * 0.6, 0.0, 1.0), streaks * 0.5 + boil * 0.5 * (pool + 0.2));
}

fn torrent_look(uv: vec2<f32>, data: vec4<f32>, time: f32, pos: vec3<f32>, base: vec3<f32>) -> vec4<f32> {
    let water = torrent_foam(uv, data, time);
    let deep = mix(vec3<f32>(0.05, 0.15, 0.19), vec3<f32>(0.20, 0.40, 0.44), smoothstep(0.25, 0.65, water.y));
    return vec4<f32>(mix(deep, vec3<f32>(0.92, 0.96, 0.98), water.x), 1.0);
}

fn torrent_normal(uv: vec2<f32>, data: vec4<f32>, time: f32, pos: vec3<f32>, base: vec3<f32>) -> vec3<f32> {
    let here = torrent_foam(uv, data, time).y;
    let across = torrent_foam(uv + vec2<f32>(0.03, 0.0), data, time).y - here;
    let along = torrent_foam(uv + vec2<f32>(0.0, 0.08), data, time).y - here;
    let strength = 1.6 + 2.0 * data.g;
    // The torrent runs towards -x, near enough for ripples.
    return normalize(normalize(base) + vec3<f32>(along, 0.0, -across) * strength);
}

// ---- A calm, clear river, seen from its bank. data.r: how deep the water is, from 0 at the edge to 1.

fn river_ripples(p: vec2<f32>, time: f32) -> f32 {
    // The current comes towards the camera, along z.
    let run = vec2<f32>(p.x, p.y - time * 0.35);
    return stream_noise(run * vec2<f32>(1.6, 2.6)) * 0.6
        + stream_noise(run * vec2<f32>(4.1, 7.3) + vec2<f32>(time * 0.22, 0.0)) * 0.28
        + stream_noise(run * vec2<f32>(11.0, 17.0) - vec2<f32>(time * 0.3, time * 0.2)) * 0.12;
}

fn river_normal(uv: vec2<f32>, data: vec4<f32>, time: f32, pos: vec3<f32>, base: vec3<f32>) -> vec3<f32> {
    let p = pos.xz;
    let here = river_ripples(p, time);
    let slope = vec2<f32>(river_ripples(p + vec2<f32>(0.04, 0.0), time), river_ripples(p + vec2<f32>(0.0, 0.04), time)) - here;
    // Far away a ripple is smaller than a pixel: it would only sparkle.
    let near = 1.0 - smoothstep(8.0, 45.0, distance(pos, frame.cameraPosition));
    return normalize(vec3<f32>(-slope.x, 0.0, -slope.y) * (0.12 + 0.5 * near) + vec3<f32>(0.0, 1.0, 0.0));
}

fn river_glance(pos: vec3<f32>, normal: vec3<f32>) -> f32 {
    let view = normalize(frame.cameraPosition - pos);
    return pow(1.0 - clamp(dot(view, normal), 0.0, 1.0), 4.0);
}

fn river_look(uv: vec2<f32>, data: vec4<f32>, time: f32, pos: vec3<f32>, base: vec3<f32>) -> vec4<f32> {
    return vec4<f32>(mix(vec3<f32>(0.10, 0.17, 0.16), vec3<f32>(0.03, 0.09, 0.10), data.r), 1.0);
}

// Straight down the bed shows; at a low angle the sky hides it.
fn river_opacity(uv: vec2<f32>, data: vec4<f32>, time: f32, pos: vec3<f32>, base: vec3<f32>) -> f32 {
    let glance = river_glance(pos, river_normal(uv, data, time, pos, base));
    let murk = mix(0.10, 0.80, smoothstep(0.0, 1.0, data.r));
    return clamp(murk + (1.0 - murk) * glance * 0.95, 0.0, 1.0) * smoothstep(0.0, 0.03, data.r);
}

fn river_shine(uv: vec2<f32>, data: vec4<f32>, time: f32, pos: vec3<f32>, base: vec3<f32>) -> vec4<f32> {
    let normal = river_normal(uv, data, time, pos, base);
    let glance = river_glance(pos, normal);
    let sun = clamp(frame.lightColor, vec3<f32>(0.0), vec3<f32>(1.0));
    let sky = vec3<f32>(0.62, 0.72, 0.80) * dot(sun, vec3<f32>(0.3333));
    // The trees of the far bank darken the water at its foot, in long broken streaks.
    let trees = smoothstep(0.35, 0.65, stream_noise(vec2<f32>(pos.x * 0.45, pos.z * 0.07) + normal.xz * 1.5));
    let rim = (1.0 - smoothstep(0.02, 0.05, data.r + (river_ripples(pos.xz * 1.7, time) - 0.5) * 0.04)) * 0.25;
    return vec4<f32>(sky * (glance * mix(1.0, 0.38, trees) + rim), 1.0);
}

// Droplets thrown up at the foot of a fall. life.x: age from 0 to 1. life.y: seed.
fn spray_look(uv: vec2<f32>, life: vec4<f32>, time: f32) -> vec4<f32> {
    let centred = (uv - vec2<f32>(0.5)) * 2.0;
    let far = length(centred);
    let mist = (1.0 - smoothstep(0.0, 1.0, far)) * 0.34;
    // Drops: a few bright grains that spread with the puff.
    let grid = centred * 5.0 + vec2<f32>(life.y * 37.0, life.y * 91.0);
    let seat = vec2<f32>(stream_hash(floor(grid)), stream_hash(floor(grid) + vec2<f32>(7.0, 3.0))) * 0.6 + 0.2;
    let drop = (1.0 - smoothstep(0.08, 0.2, length(fract(grid) - seat))) * (1.0 - smoothstep(0.5, 0.95, far));
    let sun = clamp(frame.lightColor, vec3<f32>(0.0), vec3<f32>(1.0));
    let fade = smoothstep(0.0, 0.1, life.x) * (1.0 - life.x);
    return vec4<f32>(vec3<f32>(0.90, 0.95, 0.98) * dot(sun, vec3<f32>(0.3333)), (mist + drop * 0.85) * fade);
}

// Dry earth raised by a step: soft, pale, and thinner as it spreads. life.x: age from 0 to 1. life.y: seed.
fn dust_look(uv: vec2<f32>, life: vec4<f32>, time: f32) -> vec4<f32> {
    let centred = (uv - vec2<f32>(0.5)) * 2.0;
    let billow = stream_noise(centred * 2.1 + vec2<f32>(life.y * 41.0, life.y * 17.0 + life.x * 0.8));
    let body = smoothstep(0.1, 0.9, 1.0 - length(centred) + (billow - 0.5) * 0.7) * (1.0 - smoothstep(0.75, 1.0, length(centred)));
    let sun = clamp(frame.lightColor, vec3<f32>(0.0), vec3<f32>(1.0));
    let fade = smoothstep(0.0, 0.08, life.x) * pow(1.0 - life.x, 1.3);
    return vec4<f32>(vec3<f32>(0.86, 0.78, 0.64) * dot(sun, vec3<f32>(0.3333)), body * fade * 0.32);
}

// ---- Ground of a set, seen from close up.
// uv.x: snow. uv.y: stones, from bare turf to gravel; below zero, how much haze veils it. data.rgb: colour.

fn matter_hash(cell: vec2<f32>) -> vec2<f32> {
    // Sets lie hundreds of metres from the origin: wrapped, or the hash runs out of precision.
    let near = cell - floor(cell / 512.0) * 512.0;
    var q = fract(near.xyx * vec3<f32>(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
}

/** Smooth noise: its value, then its slope along x and y. */
fn matter_noise(p: vec2<f32>) -> vec3<f32> {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let du = 6.0 * f * (1.0 - f);
    let a = matter_hash(i).x;
    let b = matter_hash(i + vec2<f32>(1.0, 0.0)).x;
    let c = matter_hash(i + vec2<f32>(0.0, 1.0)).x;
    let d = matter_hash(i + vec2<f32>(1.0, 1.0)).x;
    let twist = a - b - c + d;
    return vec3<f32>(a + (b - a) * u.x + (c - a) * u.y + twist * u.x * u.y, du * vec2<f32>(b - a + twist * u.y, c - a + twist * u.x));
}

/** How much of a slope is left once read over `reach` cells: detail finer than the reach fades. */
fn matter_blunt(reach: f32) -> f32 {
    return 1.0 / (1.0 + 0.6 * reach * reach);
}

/** Three layers of noise, with the slope as it reads over `reach`, in the units of p. */
fn matter_fbm(p: vec2<f32>, reach: f32) -> vec3<f32> {
    let broad = matter_noise(p);
    let mid = matter_noise(p * 2.3 + 7.1);
    let fine = matter_noise(p * 5.1 - 3.7);
    return vec3<f32>(
        broad.x * 0.55 + mid.x * 0.3 + fine.x * 0.15,
        broad.yz * (0.55 * matter_blunt(reach)) + mid.yz * (0.3 * 2.3 * matter_blunt(reach * 2.3)) + fine.yz * (0.15 * 5.1 * matter_blunt(reach * 5.1))
    );
}

/** Stones strewn on a grid. x: height of the stone under the point, in cells. y: its shade. zw: the slope of its back. */
fn matter_stones(p: vec2<f32>, share: f32) -> vec4<f32> {
    // A stone lies near the middle of its cell and never reaches past the next one: four cells are enough.
    let corner = floor(p - 0.5);
    var best = vec4<f32>(0.0);
    for (var z = 0; z <= 1; z++) {
        for (var x = 0; x <= 1; x++) {
            let seat = corner + vec2<f32>(f32(x), f32(z));
            let dice = matter_hash(seat);
            if (dice.x > share) {
                continue;
            }
            let more = matter_hash(seat + vec2<f32>(91.0, 17.0));
            let away = p - seat - 0.25 - more * 0.5;
            let radius = 0.16 + 0.26 * dice.y;
            if (dot(away, away) >= radius * radius) {
                continue;
            }
            let turn = more.x * 3.1416;
            let c = cos(turn);
            let d = sin(turn);
            let turned = vec2<f32>(away.x * c + away.y * d, (away.y * c - away.x * d) * 1.45);
            let rise = 1.0 - dot(turned, turned) / (radius * radius);
            if (rise > 0.0) {
                let top = sqrt(rise) * radius * 0.8;
                if (top > best.x) {
                    let back = vec2<f32>(turned.x, turned.y * 1.45) * (-0.8 / (radius * sqrt(max(rise, 0.02))));
                    best = vec4<f32>(top, more.y, back.x * c - back.y * d, back.x * d + back.y * c);
                }
            }
        }
    }
    return best;
}

struct Matter {
    color: vec3<f32>,
    slope: vec2<f32>,
};

/** The matter of the ground at a point: its colour and its relief. What does not show is not worked out. */
fn matter_at(uv: vec2<f32>, tint: vec3<f32>, pos: vec3<f32>) -> Matter {
    let far = distance(pos, frame.cameraPosition);
    // 1 when the camera is close enough to see a grain, then a stone or a drift.
    let fine = 1.0 - smoothstep(4.0, 14.0, far);
    let broad = 1.0 - smoothstep(18.0, 60.0, far);
    let veil = 1.0 - max(0.0, -uv.y);
    if (broad <= 0.0) {
        return Matter(tint * veil, vec2<f32>(0.0));
    }
    let p = pos.xz;
    let reach = mix(0.03, 0.006, fine);
    let snow = clamp(uv.x, 0.0, 1.0);
    var earth = Matter(vec3<f32>(0.0), vec2<f32>(0.0));
    if (snow < 1.0) {
        earth.color = tint * mix(1.0, 0.62 + 0.76 * matter_fbm(p * 2.6, 0.0).x, broad);
        earth.slope = matter_fbm(p * 5.0, reach * 5.0).yz * (5.0 * 0.022 * broad);
        if (fine > 0.0) {
            earth.color *= mix(1.0, 0.72 + 0.56 * matter_noise(p * 70.0).x, fine);
            earth.slope += matter_fbm(p * 31.0, reach * 31.0).yz * (31.0 * 0.006 * fine);
        }
        if (uv.y > 0.0) {
            let pale = vec3<f32>(0.36, 0.34, 0.31);
            let gravel = matter_stones(p * 15.0, 0.42 * uv.y);
            var stone_top = gravel.x * 0.066 * broad;
            var stone_slope = gravel.zw * (15.0 * 0.066 * broad);
            if (fine > 0.0) {
                let grit = matter_stones(p * 48.0 + 5.0, 0.5 * uv.y);
                earth.color = mix(earth.color, pale * (0.45 + 1.1 * grit.y), step(0.001, grit.x) * fine * 0.8);
                if (grit.x * 0.02 * fine > stone_top) {
                    stone_slope = grit.zw * (48.0 * 0.02 * fine);
                }
            }
            earth.color = mix(earth.color, pale * (0.4 + 1.3 * gravel.y), smoothstep(0.0, 0.06, gravel.x) * broad);
            earth.slope += stone_slope;
        }
    }
    var white = Matter(vec3<f32>(0.0), vec2<f32>(0.0));
    if (snow > 0.0) {
        // Wind presses the snow into short ridges, all the same way: blue and darker in the hollows, bright on top.
        let wind = vec2<f32>(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6);
        let drift = matter_fbm(wind * vec2<f32>(1.1, 4.2), reach * 3.0);
        white.color = tint * mix(vec3<f32>(1.0), mix(vec3<f32>(0.66, 0.73, 0.84), vec3<f32>(1.06), smoothstep(0.25, 0.65, drift.x)), broad);
        let ridge = drift.yz * vec2<f32>(1.1, 4.2) * (0.07 * broad);
        white.slope = vec2<f32>(ridge.x * 0.8 - ridge.y * 0.6, ridge.x * 0.6 + ridge.y * 0.8);
        if (fine > 0.0) {
            white.slope += matter_fbm(p * 19.0, reach * 19.0).yz * (19.0 * 0.008 * fine);
        }
    }
    return Matter(mix(earth.color, white.color, snow) * veil, mix(earth.slope, white.slope, snow));
}

// The graph asks for the colour and the normal apart: the second one finds the work done.
var<private> matter_known: bool = false;
var<private> matter_found: Matter;

fn matter_once(uv: vec2<f32>, tint: vec3<f32>, pos: vec3<f32>) -> Matter {
    if (!matter_known) {
        matter_found = matter_at(uv, tint, pos);
        matter_known = true;
    }
    return matter_found;
}

fn set_ground_look(uv: vec2<f32>, data: vec4<f32>, time: f32, pos: vec3<f32>, base: vec3<f32>) -> vec4<f32> {
    return vec4<f32>(matter_once(uv, data.rgb, pos).color, 1.0);
}

fn set_ground_normal(uv: vec2<f32>, data: vec4<f32>, time: f32, pos: vec3<f32>, base: vec3<f32>) -> vec3<f32> {
    let slope = clamp(matter_once(uv, data.rgb, pos).slope, vec2<f32>(-1.5), vec2<f32>(1.5));
    return normalize(normalize(base) - vec3<f32>(slope.x, 0.0, slope.y));
}

// Far land takes the light of the air in front of it.
fn set_ground_haze(uv: vec2<f32>, data: vec4<f32>, time: f32, pos: vec3<f32>, base: vec3<f32>) -> vec4<f32> {
    let sun = clamp(frame.lightColor, vec3<f32>(0.0), vec3<f32>(1.0));
    return vec4<f32>(vec3<f32>(0.58, 0.67, 0.78) * dot(sun, vec3<f32>(0.3333)) * max(0.0, -uv.y), 1.0);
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
