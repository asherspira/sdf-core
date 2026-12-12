import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length3 } from '../math.js';

export type BoxParams = { readonly halfExtents: Vec3 };

/** TypeScript twin of the GLSL function `sdBox` (same argument names and order). */
export function sdBox(p: Vec3, halfExtents: Vec3): number {
  const qx = Math.abs(p[0]) - halfExtents[0];
  const qy = Math.abs(p[1]) - halfExtents[1];
  const qz = Math.abs(p[2]) - halfExtents[2];
  return length3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, Math.max(qy, qz)), 0);
}

/** GLSL ES 3.00 source for `sdBox`. */
export const GLSL_SD_BOX = `float sdBox(vec3 p, vec3 halfExtents) {
  vec3 q = abs(p) - halfExtents;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}
`;

export const box: SdfDefinition<BoxParams> = {
  id: 'box',
  name: "Box",
  description: "Axis-aligned box centred at the origin, given by its half-extents.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'isotropic',
  formulaLatex: "\\mathbf{q} = |\\mathbf{p}| - \\mathbf{b},\\quad f(\\mathbf{p}) = \\lVert \\max(\\mathbf{q}, \\mathbf{0}) \\rVert + \\min\\big(\\max(q_x, q_y, q_z), 0\\big)",
  params: [
    {
      key: 'halfExtents',
      label: "Half extents",
      type: 'vec3',
      default: [1, 0.5, 0.75],
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half size b of the box along X, Y and Z.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdBox(p, params.halfExtents),
  glslFunctionName: 'sdBox',
  glsl: GLSL_SD_BOX,
};
