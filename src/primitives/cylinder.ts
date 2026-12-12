import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type CylinderParams = { readonly radius: number; readonly halfHeight: number };

/** TypeScript twin of the GLSL function `sdCylinder` (same argument names and order). */
export function sdCylinder(p: Vec3, radius: number, halfHeight: number): number {
  const dx = length2(p[0], p[2]) - radius;
  const dy = Math.abs(p[1]) - halfHeight;
  return Math.min(Math.max(dx, dy), 0) + length2(Math.max(dx, 0), Math.max(dy, 0));
}

/** GLSL ES 3.00 source for `sdCylinder`. */
export const GLSL_SD_CYLINDER = `float sdCylinder(vec3 p, float radius, float halfHeight) {
  vec2 d = vec2(length(p.xz) - radius, abs(p.y) - halfHeight);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
`;

export const cylinder: SdfDefinition<CylinderParams> = {
  id: 'cylinder',
  name: "Cylinder",
  description: "Capped solid cylinder with its axis along Y, spanning y in [-halfHeight, halfHeight].",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathbf{d} = \\big(\\sqrt{p_x^2 + p_z^2} - r,\\; |p_y| - h\\big),\\quad f(\\mathbf{p}) = \\min\\big(\\max(d_x, d_y), 0\\big) + \\lVert \\max(\\mathbf{d}, \\mathbf{0}) \\rVert",
  params: [
    {
      key: 'radius',
      label: "Radius",
      type: 'float',
      default: 0.5,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Cylinder radius r.",
    },
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 1,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half height h.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdCylinder(p, params.radius, params.halfHeight),
  glslFunctionName: 'sdCylinder',
  glsl: GLSL_SD_CYLINDER,
};
