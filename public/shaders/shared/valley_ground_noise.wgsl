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
