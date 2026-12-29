// A trampler is x, radius, z, strength: people and animals each push the grass by their own size.
fn valley_grass_trample(
    inst: vec3<f32>,
    blade_y: f32,
    t0: vec4<f32>,
    t1: vec4<f32>,
    t2: vec4<f32>,
    t3: vec4<f32>,
    t4: vec4<f32>,
    t5: vec4<f32>,
    t6: vec4<f32>,
    t7: vec4<f32>,
    t8: vec4<f32>,
    t9: vec4<f32>,
    t10: vec4<f32>,
    t11: vec4<f32>
) -> vec3<f32> {
    var push = valley_grass_trample_one(inst.xz, t0);
    push += valley_grass_trample_one(inst.xz, t1);
    push += valley_grass_trample_one(inst.xz, t2);
    push += valley_grass_trample_one(inst.xz, t3);
    push += valley_grass_trample_one(inst.xz, t4);
    push += valley_grass_trample_one(inst.xz, t5);
    push += valley_grass_trample_one(inst.xz, t6);
    push += valley_grass_trample_one(inst.xz, t7);
    push += valley_grass_trample_one(inst.xz, t8);
    push += valley_grass_trample_one(inst.xz, t9);
    push += valley_grass_trample_one(inst.xz, t10);
    push += valley_grass_trample_one(inst.xz, t11);
    let height = max(blade_y, 0.0);
    let tip = height * height;
    return vec3<f32>(push.x * tip, -push.z * height * 0.5, push.y * tip);
}

fn valley_grass_trample_one(blade: vec2<f32>, trampler: vec4<f32>) -> vec3<f32> {
    if (trampler.w <= 0.0) {
        return vec3<f32>(0.0, 0.0, 0.0);
    }
    let delta = blade - trampler.xz;
    let distance = length(delta);
    let radius = trampler.y;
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
