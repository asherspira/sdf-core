import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length3 } from '../math.js';

export type RoundedBoxParams = { readonly halfExtents: Vec3; readonly radius: number };

/** TypeScript twin of the GLSL function `sdRoundedBox` (same argument names and order). */
export function sdRoundedBox(p: Vec3, halfExtents: Vec3, radius: number): number {
  const qx = Math.abs(p[0]) - halfExtents[0] + radius;
  const qy = Math.abs(p[1]) - halfExtents[1] + radius;
  const qz = Math.abs(p[2]) - halfExtents[2] + radius;
  return length3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, Math.max(qy, qz)), 0) - radius;
}

/** GLSL ES 3.00 source for `sdRoundedBox`. */
export const GLSL_SD_ROUNDEDBOX = `float sdRoundedBox(vec3 p, vec3 halfExtents, float radius) {
  vec3 q = abs(p) - halfExtents + radius;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - radius;
}
`;

export const roundedBox: SdfDefinition<RoundedBoxParams> = {
  id: 'roundedBox',
  name: "Rounded Box",
  description: "Axis-aligned box with uniformly rounded edges and corners. halfExtents is the OUTER half size (rounding does not grow the box).",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'isotropic',
  formulaLatex: "\\mathbf{q} = |\\mathbf{p}| - \\mathbf{b} + r,\\quad f(\\mathbf{p}) = \\lVert \\max(\\mathbf{q}, \\mathbf{0}) \\rVert + \\min\\big(\\max(q_x, q_y, q_z), 0\\big) - r",
  params: [
    {
      key: 'halfExtents',
      label: "Half extents",
      type: 'vec3',
      default: [1, 0.5, 0.75],
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Outer half size b along X, Y and Z.",
    },
    {
      key: 'radius',
      label: "Corner radius",
      type: 'float',
      default: 0.2,
      min: 0,
      max: 5,
      step: 0.01,
      description: "Rounding radius r of edges and corners.",
    },
  ],
  constraints: ["0 <= radius <= min(halfExtents.x, halfExtents.y, halfExtents.z)"],
  eval: (p, params) => sdRoundedBox(p, params.halfExtents, params.radius),
  glslFunctionName: 'sdRoundedBox',
  glsl: GLSL_SD_ROUNDEDBOX,
};
