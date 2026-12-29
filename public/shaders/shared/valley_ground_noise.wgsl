// Procedural noise behind the valley ground. Only the bake runs it: see compute/valley_ground_fields.compute.wgsl.

fn valley_hash(p: vec2<f32>) -> f32 {
    return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453123);
}

fn valley_noise(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let a = valley_hash(i);
    let b = valley_hash(i + vec2<f32>(1.0, 0.0));
    let c = valley_hash(i + vec2<f32>(0.0, 1.0));
    let d = valley_hash(i + vec2<f32>(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn valley_fbm(p: vec2<f32>) -> f32 {
    var value = 0.0;
    var amplitude = 0.5;
    var q = p;
    for (var i = 0; i < 3; i = i + 1) {
        value = value + amplitude * valley_noise(q);
        q = q * 2.03;
        amplitude = amplitude * 0.5;
    }
    return value * 2.0 - 1.0;
}

// The river bed as a smooth curve: x of its centre at a given z, and its slope there.
// Same curve as RIVER_COURSE in riverCourse.ts.
fn valley_river_center(z: f32) -> vec2<f32> {
    var za = array<f32, 7>(-36.0, -22.0, -10.0, 0.0, 12.0, 24.0, 36.0);
    var xa = array<f32, 7>(-10.0, -13.0, -11.0, -9.0, -11.0, -7.0, -3.0);
    var sa = array<f32, 7>(-0.214286, -0.038462, 0.181818, 0.0, 0.083333, 0.333333, 0.333333);
    var i = 0;
    for (var k = 1; k < 6; k = k + 1) {
        if (z >= za[k]) { i = k; }
    }
    let h = za[i + 1] - za[i];
    let t = clamp((z - za[i]) / h, 0.0, 1.0);
    let t2 = t * t;
    let t3 = t2 * t;
    let x = (2.0 * t3 - 3.0 * t2 + 1.0) * xa[i] + (t3 - 2.0 * t2 + t) * h * sa[i]
        + (3.0 * t2 - 2.0 * t3) * xa[i + 1] + (t3 - t2) * h * sa[i + 1];
    let slope = (6.0 * t2 - 6.0 * t) / h * (xa[i] - xa[i + 1])
        + (3.0 * t2 - 4.0 * t + 1.0) * sa[i] + (3.0 * t2 - 2.0 * t) * sa[i + 1];
    return vec2<f32>(x, slope);
}

fn valley_river_dist(p: vec2<f32>) -> f32 {
    let z = clamp(p.y, -36.0, 36.0);
    let center = valley_river_center(z);
    let across = (p.x - center.x) / sqrt(1.0 + center.y * center.y);
    return length(vec2<f32>(across, p.y - z));
}
