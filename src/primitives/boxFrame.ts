import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length3 } from '../math.js';

export type BoxFrameParams = { readonly halfExtents: Vec3; readonly barHalfThickness: number };

function boxTerm(x: number, y: number, z: number): number {
  return length3(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, Math.max(y, z)), 0);
}

/** TypeScript twin of the GLSL function `sdBoxFrame` (same argument names and order). */
export function sdBoxFrame(p: Vec3, halfExtents: Vec3, barHalfThickness: number): number {
  const ax = Math.abs(p[0]) - halfExtents[0];
  const ay = Math.abs(p[1]) - halfExtents[1];
  const az = Math.abs(p[2]) - halfExtents[2];
  const qx = Math.abs(ax + barHalfThickness) - barHalfThickness;
  const qy = Math.abs(ay + barHalfThickness) - barHalfThickness;
  const qz = Math.abs(az + barHalfThickness) - barHalfThickness;
  return Math.min(Math.min(boxTerm(ax, qy, qz), boxTerm(qx, ay, qz)), boxTerm(qx, qy, az));
}

/** GLSL ES 3.00 source for `sdBoxFrame`. */
export const GLSL_SD_BOXFRAME = `float sdBoxFrame(vec3 p, vec3 halfExtents, float barHalfThickness) {
  vec3 a = abs(p) - halfExtents;
  vec3 q = abs(a + barHalfThickness) - barHalfThickness;
  return min(min(
    length(max(vec3(a.x, q.y, q.z), 0.0)) + min(max(a.x, max(q.y, q.z)), 0.0),
    length(max(vec3(q.x, a.y, q.z), 0.0)) + min(max(q.x, max(a.y, q.z)), 0.0)),
    length(max(vec3(q.x, q.y, a.z), 0.0)) + min(max(q.x, max(q.y, a.z)), 0.0));
}
`;

export const boxFrame: SdfDefinition<BoxFrameParams> = {
  id: 'boxFrame',
  name: "Box Frame",
  description: "Wireframe box: the 12 edges of an axis-aligned box of the given outer half extents, each a square bar of half thickness barHalfThickness lying inside the box.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'isotropic',
  formulaLatex: "\\mathbf{a} = |\\mathbf{p}| - \\mathbf{b},\\ \\mathbf{q} = |\\mathbf{a} + e| - e,\\ B(\\mathbf{v}) = \\lVert \\max(\\mathbf{v}, \\mathbf{0}) \\rVert + \\min\\big(\\max(v_x, v_y, v_z), 0\\big),\\ f(\\mathbf{p}) = \\min\\big(B(a_x, q_y, q_z),\\ B(q_x, a_y, q_z),\\ B(q_x, q_y, a_z)\\big)",
  params: [
    {
      key: 'halfExtents',
      label: "Half extents",
      type: 'vec3',
      default: [1, 0.8, 0.6],
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Outer half size b of the frame.",
    },
    {
      key: 'barHalfThickness',
      label: "Bar half thickness",
      type: 'float',
      default: 0.05,
      min: 0.001,
      max: 2,
      step: 0.001,
      description: "Half thickness e of each edge bar.",
    },
  ],
  constraints: ["2 * barHalfThickness <= min(halfExtents.x, halfExtents.y, halfExtents.z)"],
  eval: (p, params) => sdBoxFrame(p, params.halfExtents, params.barHalfThickness),
  glslFunctionName: 'sdBoxFrame',
  glsl: GLSL_SD_BOXFRAME,
};
