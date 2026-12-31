import { mat4, vec3 } from 'gl-matrix';
import type { HutGlbMesh } from '../mocup/blockout/hutGlb';
import { parsePropGlb } from '../mocup/blockout/hutGlb';

const SIZE = 192;
/** Position, coordonnées de texture et normale, dans les sommets de vingt nombres du jeu. */
const STRIDE = 20 * 4;
const ATTRIBUTES = [
  { size: 3, offset: 0 },
  { size: 2, offset: 3 * 4 },
  { size: 3, offset: 7 * 4 },
];

const VERTEX = `#version 300 es
layout(location=0) in vec3 position; layout(location=1) in vec2 uv; layout(location=2) in vec3 normal;
uniform mat4 view; out vec2 vUv; out vec3 vNormal;
void main() { vUv = uv; vNormal = normal; gl_Position = view * vec4(position, 1.0); }`;
const FRAGMENT = `#version 300 es
precision highp float; in vec2 vUv; in vec3 vNormal; uniform sampler2D albedo; out vec4 color;
void main() {
  vec4 texel = texture(albedo, vUv);
  if (texel.a < 0.4) discard;
  float light = 0.62 + 0.5 * max(0.0, dot(normalize(vNormal), normalize(vec3(0.5, 0.8, 0.45))));
  color = vec4(texel.rgb * light, 1.0);
}`;

/** Un petit WebGL à part : les vignettes ne passent pas par la scène du studio, et ne la ralentissent pas. */
let shared: { gl: WebGL2RenderingContext; view: WebGLUniformLocation } | null = null;
const images = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

/** La vignette d’un modèle, en adresse d’image. Une à la fois, chacune une seule fois. */
export function modelThumbnail(model: string): Promise<string> {
  const known = images.get(model);
  if (known) return known;
  const image = queue.then(() => render(model));
  images.set(model, image);
  queue = image.catch(() => images.delete(model));
  return image;
}

async function render(model: string): Promise<string> {
  const response = await fetch(`/models/${model}.glb`);
  const parsed = parsePropGlb(await response.arrayBuffer());
  const { bytes, mimeType } = parsed.textureImage;
  const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: mimeType }));
  const image = draw(parsed, bitmap);
  bitmap.close();
  return image;
}

function draw(mesh: HutGlbMesh, bitmap: ImageBitmap): string {
  shared ??= createContext();
  const { gl, view } = shared;
  const vertices = gl.createBuffer();
  const indices = gl.createBuffer();
  const texture = gl.createTexture();
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  ATTRIBUTES.forEach(({ size, offset }, index) => {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, STRIDE, offset);
  });
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniformMatrix4fv(view, false, framed(mesh));
  gl.drawElements(gl.TRIANGLES, mesh.indexCount, gl.UNSIGNED_INT, 0);
  const image = (gl.canvas as HTMLCanvasElement).toDataURL('image/webp');
  gl.deleteBuffer(vertices);
  gl.deleteBuffer(indices);
  gl.deleteTexture(texture);
  return image;
}

/** Vu de trois quarts et cadré au plus juste, quelle que soit la taille du modèle. */
function framed({ min, max }: HutGlbMesh): mat4 {
  const look = mat4.lookAt(mat4.create(), [0.75, 0.6, 1], [0, 0, 0], [0, 1, 0]);
  const low = vec3.fromValues(Infinity, Infinity, Infinity);
  const high = vec3.fromValues(-Infinity, -Infinity, -Infinity);
  for (let corner = 0; corner < 8; corner += 1) {
    const point = vec3.fromValues(corner & 1 ? max[0] : min[0], corner & 2 ? max[1] : min[1], corner & 4 ? max[2] : min[2]);
    vec3.transformMat4(point, point, look);
    vec3.min(low, low, point);
    vec3.max(high, high, point);
  }
  const half = (Math.max(high[0] - low[0], high[1] - low[1]) / 2) * 1.04;
  const [x, y] = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2];
  const lens = mat4.ortho(mat4.create(), x - half, x + half, y - half, y + half, -high[2] - half, -low[2] + half);
  return mat4.multiply(lens, lens, look);
}

function createContext(): { gl: WebGL2RenderingContext; view: WebGLUniformLocation } {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) throw new Error('WebGL2 est indisponible : pas de vignettes.');
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  return { gl, view: gl.getUniformLocation(program, 'view')! };
}
