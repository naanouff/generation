import type { ShaderGraph } from '@naanouff/w3dts-core';

type LookSocket = 'albedo' | 'opacity' | 'normal' | 'emission';

const OUTPUT: Record<LookSocket, 'vec4f' | 'vec3f' | 'f32'> = { albedo: 'vec4f', opacity: 'f32', normal: 'vec3f', emission: 'vec4f' };

/**
 * Le graphe standard, dont certaines sorties viennent de fonctions WGSL.
 * Elles prennent toutes les mêmes entrées : la texture, la couleur du sommet, l’heure, le point et sa normale.
 */
export function lookGraph(source: ShaderGraph, name: string, looks: Partial<Record<LookSocket, string>>): ShaderGraph {
  const position = { x: 0, y: 0 };
  const sockets = Object.entries(looks) as [LookSocket, string][];
  const inputs = [
    { id: 'uv', name: 'UV', dataType: 'vec2f', type: 'GetUV', stage: 'fragment', out: 'uv' },
    { id: 'data', name: 'Data', dataType: 'vec4f', type: 'VertexColor', stage: 'fragment', out: 'color' },
    { id: 'time', name: 'Time', dataType: 'f32', type: 'Time', stage: 'common', out: 'out' },
    { id: 'pos', name: 'Position', dataType: 'vec3f', type: 'GetWorldPosition', stage: 'fragment', out: 'pos' },
    { id: 'base', name: 'Normal', dataType: 'vec3f', type: 'GetWorldNormal', stage: 'fragment', out: 'norm' },
  ] as const;
  // La couleur du sommet est une donnée : elle ne teinte plus rien d’elle-même.
  const replaced = ['vertex_color', ...sockets.map(([socket]) => socket)];
  return {
    ...source,
    id: `${source.id}${name}`,
    nodes: [
      ...source.nodes,
      ...inputs.map(({ id, type, stage, out, dataType }) => ({ id: `look_${id}`, type, position, stage, inputs: [], outputs: [{ id: out, name: out, dataType }] })),
      ...sockets.map(([socket, functionName]) => ({
        id: `look_${socket}_fn`,
        type: 'CustomFunction',
        position,
        stage: 'fragment' as const,
        data: { functionName },
        inputs: inputs.map(({ id, name: label, dataType }) => ({ id, name: label, dataType })),
        outputs: [{ id: 'out', name: 'Out', dataType: OUTPUT[socket] }],
      })),
    ],
    connections: [
      ...source.connections.filter((edge) => edge.toNodeId !== 'master' || !replaced.includes(edge.toSocketId)),
      ...sockets.flatMap(([socket]) => [
        ...inputs.map(({ id, out }) => ({ fromNodeId: `look_${id}`, fromSocketId: out, toNodeId: `look_${socket}_fn`, toSocketId: id })),
        { fromNodeId: `look_${socket}_fn`, fromSocketId: 'out', toNodeId: 'master', toSocketId: socket },
      ]),
    ],
  };
}
