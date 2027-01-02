// The river of the valley. Every VALLEY_ constant comes from src/game/model/valley.ts: the game writes them
// in front of the shader when it loads it (src/mocup/blockout/valleyShader.ts).

// The river bed as a smooth curve: x of its centre at a given z, and its slope there.
// Same curve as RIVER_COURSE in riverCourse.ts.
fn valley_river_center(z: f32) -> vec2<f32> {
    var za = VALLEY_RIVER_Z;
    var xa = VALLEY_RIVER_X;
    var sa = VALLEY_RIVER_SLOPE;
    var i = 0;
    for (var k = 1; k < VALLEY_RIVER_POINTS - 1; k = k + 1) {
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
    let z = clamp(p.y, VALLEY_RIVER_START, VALLEY_RIVER_END);
    let center = valley_river_center(z);
    let across = (p.x - center.x) / sqrt(1.0 + center.y * center.y);
    return length(vec2<f32>(across, p.y - z));
}

// Where the current goes, in world x and z.
fn valley_river_flow(p: vec2<f32>) -> vec2<f32> {
    return normalize(vec2<f32>(valley_river_center(p.y).y, 1.0));
}

fn valley_river_water_height(p: vec2<f32>) -> f32 {
    let along = (clamp(p.y, VALLEY_RIVER_START, VALLEY_RIVER_END) - VALLEY_RIVER_START) / (VALLEY_RIVER_END - VALLEY_RIVER_START);
    return mix(VALLEY_WATER_UPSTREAM, VALLEY_WATER_DOWNSTREAM, along);
}
