fn valley_grass_trample(
    inst: vec3<f32>,
    blade_y: f32,
    t0: vec4<f32>,
    t1: vec4<f32>,
    t2: vec4<f32>,
    t3: vec4<f32>,
    t4: vec4<f32>,
    t5: vec4<f32>
) -> vec3<f32> {
    var offset = vec2<f32>(0.0, 0.0);
    var squash = 0.0;
    let a0 = valley_grass_trample_one(inst.xz, t0);
    let a1 = valley_grass_trample_one(inst.xz, t1);
    let a2 = valley_grass_trample_one(inst.xz, t2);
    let a3 = valley_grass_trample_one(inst.xz, t3);
    let a4 = valley_grass_trample_one(inst.xz, t4);
    let a5 = valley_grass_trample_one(inst.xz, t5);
    offset = a0.xy + a1.xy + a2.xy + a3.xy + a4.xy + a5.xy;
    squash = a0.z + a1.z + a2.z + a3.z + a4.z + a5.z;
    let height = max(blade_y, 0.0);
    let tip = height * height;
    return vec3<f32>(offset.x * tip, -squash * height * 0.5, offset.y * tip);
}

fn valley_grass_trample_one(blade: vec2<f32>, trampler: vec4<f32>) -> vec3<f32> {
    if (trampler.w <= 0.0) {
        return vec3<f32>(0.0, 0.0, 0.0);
    }
    let delta = blade - trampler.xz;
    let distance = length(delta);
    let radius = 1.32;
    if (distance >= radius) {
        return vec3<f32>(0.0, 0.0, 0.0);
    }
    let falloff = 1.0 - distance / radius;
    let press = falloff * falloff * trampler.w;
    if (distance < 1e-5) {
        return vec3<f32>(press * 0.88, 0.0, press);
    }
    let dir = delta / distance;
    return vec3<f32>(dir.x * press * 0.88, dir.y * press * 0.88, press);
}
