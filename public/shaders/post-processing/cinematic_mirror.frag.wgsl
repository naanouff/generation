// Screen-space reflections on the clear water of a cut scene: trees, banks and sky as they stand in the image.
// The water does not write its depth: a pixel shows water when its ray meets the water level before the bed.
// Values come from mirrorParams() in src/cinematic/stage/picture.ts.

#include "../shared/structs.wgsl"

@group(0) @binding(0) var<uniform> frame: FrameUniforms;

struct MirrorParams {
    // Height of the water.
    level: f32,
    // 0 to 1: how much of the reflection shows at a low angle.
    strength: f32,
    // The farthest a reflected ray is followed, in metres.
    reach: f32,
    unused: f32,
};

struct WaveParams {
    // How much the ripples bend the reflection, near the camera and far away.
    near_bend: f32,
    far_bend: f32,
    unused: vec2<f32>,
};

@group(1) @binding(0) var s: sampler;
@group(1) @binding(1) var sceneTex: texture_2d<f32>;
@group(1) @binding(2) var depthTex: texture_depth_2d;
@group(1) @binding(3) var<uniform> mirror: MirrorParams;
@group(1) @binding(4) var<uniform> waves: WaveParams;

#include "../shared/cinematic_functions.wgsl"

const STEPS: i32 = 32;
const REFINE: i32 = 6;
const SKY_DEPTH: f32 = 0.99999;

/** The same ripples as the surface of the river, so that the reflection breaks on them. */
fn ripple_slope(p: vec2<f32>, time: f32) -> vec2<f32> {
    let here = river_ripples(p, time);
    return vec2<f32>(river_ripples(p + vec2<f32>(0.04, 0.0), time), river_ripples(p + vec2<f32>(0.0, 0.04), time)) - here;
}

fn depth_at(uv: vec2<f32>) -> f32 {
    let dim = vec2<f32>(textureDimensions(depthTex));
    return textureLoad(depthTex, vec2<i32>(clamp(floor(uv * dim), vec2<f32>(0.0), dim - 1.0)), 0);
}

fn view_distance(depth: f32) -> f32 {
    return frame.projectionMatrix[3][2] / (depth + frame.projectionMatrix[2][2]);
}

/** Where a world point falls on the image; z is its distance along the view axis. */
fn on_image(p: vec3<f32>) -> vec3<f32> {
    let clip = frame.projectionMatrix * (frame.viewMatrix * vec4<f32>(p, 1.0));
    return vec3<f32>(clip.x / clip.w * 0.5 + 0.5, 0.5 - clip.y / clip.w * 0.5, clip.w);
}

/** The colour the ray meets, and how sure we are of it. */
fn follow(start: vec3<f32>, ray: vec3<f32>, jitter: f32) -> vec4<f32> {
    let growth = log(mirror.reach / 0.05 + 1.0);
    var before = 0.0;
    var hit = vec3<f32>(0.0);
    var found = 0.0;
    for (var i = 1; i <= STEPS; i++) {
        let far = 0.05 * (exp(growth * (f32(i) - jitter) / f32(STEPS)) - 1.0);
        let at = on_image(start + ray * far);
        if (at.z <= 0.05 || any(at.xy < vec2<f32>(0.0)) || any(at.xy > vec2<f32>(1.0))) {
            return vec4<f32>(0.0);
        }
        let depth = depth_at(at.xy);
        let behind = at.z - view_distance(depth);
        hit = at;
        if (depth < SKY_DEPTH && behind > 0.0 && behind < (far - before) * 1.5 + 0.35) {
            var low = before;
            var high = far;
            for (var k = 0; k < REFINE; k++) {
                let middle = (low + high) * 0.5;
                let there = on_image(start + ray * middle);
                if (there.z > view_distance(depth_at(there.xy))) {
                    high = middle;
                } else {
                    low = middle;
                }
            }
            hit = on_image(start + ray * high);
            found = 1.0;
            break;
        }
        before = far;
    }
    // Nothing met: only open sky is worth showing.
    if (found == 0.0 && depth_at(hit.xy) < SKY_DEPTH) {
        return vec4<f32>(0.0);
    }
    // The image has no more to give past its edges: fade out before them.
    let side = smoothstep(0.0, 0.08, min(hit.x, 1.0 - hit.x));
    let top = smoothstep(0.0, 0.12, hit.y);
    // Uncapped, the ember would leave a trail of fireflies.
    return vec4<f32>(min(textureSampleLevel(sceneTex, s, hit.xy, 0.0).rgb, vec3<f32>(4.0)), side * top);
}

@fragment
fn fs_main(@builtin(position) pixel: vec4<f32>, @location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let scene = textureSampleLevel(sceneTex, s, uv, 0.0);
    let depth = depth_at(uv);
    let raw = frame.inverseViewProjectionMatrix * vec4<f32>(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, depth, 1.0);
    let seen = raw.xyz / raw.w;
    let deep = mirror.level - seen.y;
    if (depth >= SKY_DEPTH || deep <= 0.0 || frame.cameraPosition.y <= mirror.level) {
        return scene;
    }
    let toward = seen - frame.cameraPosition;
    let water = frame.cameraPosition + toward * ((mirror.level - frame.cameraPosition.y) / toward.y);
    let far = distance(water, frame.cameraPosition);
    let bend = mix(waves.near_bend, waves.far_bend, smoothstep(3.0, 30.0, far));
    let slope = ripple_slope(water.xz, frame.totalTime);
    let normal = normalize(vec3<f32>(-slope.x * bend, 1.0, -slope.y * bend));
    let view = normalize(toward);
    var ray = reflect(view, normal);
    ray.y = max(ray.y, 0.02);
    let jitter = fract(52.9829189 * fract(dot(pixel.xy, vec2<f32>(0.06711056, 0.00583715))));
    let met = follow(water, normalize(ray), jitter);
    let glance = pow(1.0 - clamp(-dot(view, normal), 0.0, 1.0), 2.2);
    let share = mirror.strength * (0.08 + 0.92 * glance) * met.a * smoothstep(0.0, 0.04, deep);
    return vec4<f32>(mix(scene.rgb, met.rgb, share), scene.a);
}
