// The picture of a cut scene: colours, halo, lens defects, grain and black bars, on the finished image.
// Values come from gradeParams() in src/cinematic/stage/picture.ts. All zero leaves the image untouched.

struct GradeParams {
    contrast: f32,
    saturation: f32,
    temperature: f32,
    tint: f32,
    shadows: vec3<f32>,
    vignette: f32,
    highlights: vec3<f32>,
    grain: f32,
    aberration: f32,
    glow: f32,
    // Width over height of the picture between the black bars; 0 for none.
    bars: f32,
    grain_frame: f32,
};

@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var imageTex: texture_2d<f32>;
@group(0) @binding(2) var glowTex: texture_2d<f32>;
@group(0) @binding(3) var<uniform> grade: GradeParams;

const LUMA = vec3<f32>(0.2126, 0.7152, 0.0722);

fn hash(p: vec3<f32>) -> f32 {
    var q = fract(p * 0.1031);
    q += dot(q, q.zyx + 31.32);
    return fract((q.x + q.y) * q.z);
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let dim = vec2<f32>(textureDimensions(imageTex));
    let aspect = dim.x / dim.y;
    let centred = uv - 0.5;

    let split = centred * dot(centred, centred) * grade.aberration * 0.03;
    var color = vec3<f32>(
        textureSampleLevel(imageTex, s, uv - split, 0.0).r,
        textureSampleLevel(imageTex, s, uv, 0.0).g,
        textureSampleLevel(imageTex, s, uv + split, 0.0).b
    );

    let halo = clamp(textureSampleLevel(glowTex, s, uv, 0.0).rgb * grade.glow, vec3<f32>(0.0), vec3<f32>(1.0));
    color = 1.0 - (1.0 - color) * (1.0 - halo);

    color *= vec3<f32>(
        1.0 + 0.25 * grade.temperature + 0.08 * grade.tint,
        1.0 - 0.16 * grade.tint,
        1.0 - 0.25 * grade.temperature + 0.08 * grade.tint
    );
    // Around middle grey, so that contrast does not change the exposure.
    color = (color - 0.45) * (1.0 + 0.8 * grade.contrast) + 0.45;
    let light = clamp(dot(color, LUMA), 0.0, 1.0);
    color = mix(vec3<f32>(light), color, 1.0 + grade.saturation);
    color += grade.shadows * (1.0 - light) * (1.0 - light) + grade.highlights * light * light;

    // Measured inside the bars, or their corners would hide it.
    var frame = vec2<f32>(1.0);
    if (grade.bars > 0.0) {
        frame = min(vec2<f32>(1.0), vec2<f32>(grade.bars / aspect, aspect / grade.bars));
    }
    let corner = length(centred / frame) / 0.7071;
    color *= 1.0 - grade.vignette * 0.85 * smoothstep(0.35, 1.1, corner);

    let noise = hash(vec3<f32>(floor(uv * dim), grade.grain_frame)) - 0.5;
    color += noise * grade.grain * 0.16 * (1.0 - 0.6 * light);

    let inside = step(abs(centred.x) * 2.0, frame.x) * step(abs(centred.y) * 2.0, frame.y);
    return vec4<f32>(clamp(color, vec3<f32>(0.0), vec3<f32>(1.0)) * inside, 1.0);
}
