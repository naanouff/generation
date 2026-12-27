struct OutlineParams {
    color: vec4<f32>,
    thickness: f32,
};

@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var maskTexture: texture_2d<f32>;
@group(0) @binding(2) var<uniform> params: OutlineParams;

fn maskAt(uv: vec2<f32>) -> f32 {
    return textureSampleLevel(maskTexture, s, clamp(uv, vec2<f32>(0.0), vec2<f32>(1.0)), 0.0).r;
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let dim = vec2<f32>(textureDimensions(maskTexture));
    let texel = vec2<f32>(1.0) / dim;
    let centerUv = (floor(uv * dim) + vec2<f32>(0.5)) * texel;
    let center = maskAt(centerUv);
    let radius = max(i32(round(params.thickness)), 1);
    let radiusSq = radius * radius;
    var edge = 0.0;
    for (var dy = -radius; dy <= radius; dy = dy + 1) {
        for (var dx = -radius; dx <= radius; dx = dx + 1) {
            if (dx == 0 && dy == 0) {
                continue;
            }
            if (dx * dx + dy * dy > radiusSq) {
                continue;
            }
            let neighborUv = centerUv + vec2<f32>(f32(dx), f32(dy)) * texel;
            let neighbor = maskAt(neighborUv);
            edge = max(edge, abs(center - neighbor));
        }
    }
    if (edge > 0.5) {
        return params.color;
    }
    return vec4<f32>(0.0);
}
