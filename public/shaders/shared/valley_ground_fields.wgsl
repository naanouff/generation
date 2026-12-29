// Square of the valley covered by the baked ground fields. Wider than the 80 m world, as some stains read
// their noise a few metres aside.
const VALLEY_FIELD_SPAN: f32 = 100.0;

fn valley_field_uv(p: vec2<f32>) -> vec2<f32> {
    return p / VALLEY_FIELD_SPAN + vec2<f32>(0.5);
}

fn valley_field_point(uv: vec2<f32>) -> vec2<f32> {
    return (uv - vec2<f32>(0.5)) * VALLEY_FIELD_SPAN;
}
