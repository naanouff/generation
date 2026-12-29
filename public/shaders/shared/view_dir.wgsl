// Unit vector from a surface point toward the viewer.
// Orthographic projections (P[3][3] == 1) have parallel view rays: the direction is the camera
// back axis (third row of the view matrix), not the vector to the eye position.
fn viewDirToCamera(
    projection: mat4x4<f32>,
    view: mat4x4<f32>,
    cameraPosition: vec3<f32>,
    worldPosition: vec3<f32>,
) -> vec3<f32> {
    if (abs(projection[3][3] - 1.0) < 1e-3) {
        return normalize(vec3<f32>(view[0][2], view[1][2], view[2][2]));
    }
    return normalize(cameraPosition - worldPosition);
}
