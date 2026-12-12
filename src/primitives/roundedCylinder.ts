import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type RoundedCylinderParams = { readonly radius: number; readonly edgeRadius: number; readonly halfHeight: number };

/** TypeScript twin of the GLSL function `sdRoundedCylinder` (same argument names and order). */
export function sdRoundedCylinder(p: Vec3, radius: number, edgeRadius: number, halfHeight: number): number {
  const dx = length2(p[0], p[2]) - radius + edgeRadius;
  const dy = Math.abs(p[1]) - halfHeight + edgeRadius;
  return Math.min(Math.max(dx, dy), 0) + length2(Math.max(dx, 0), Math.max(dy, 0)) - edgeRadius;
}

/** GLSL ES 3.00 source for `sdRoundedCylinder`. */
export const GLSL_SD_ROUNDEDCYLINDER = `float sdRoundedCylinder(vec3 p, float radius, float edgeRadius, float halfHeight) {
  vec2 d = vec2(length(p.xz) - radius + edgeRadius, abs(p.y) - halfHeight + edgeRadius);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - edgeRadius;
}
`;

export const roundedCylinder: SdfDefinition<RoundedCylinderParams> = {
  id: 'roundedCylinder',
  name: "Rounded Cylinder",
  description: "Cylinder along Y with filleted rim edges. radius and halfHeight are OUTER dimensions.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathbf{d} = \\big(\\sqrt{p_x^2 + p_z^2} - r + r_e,\\ |p_y| - h + r_e\\big),\\ f(\\mathbf{p}) = \\min\\big(\\max(d_x, d_y), 0\\big) + \\lVert \\max(\\mathbf{d}, \\mathbf{0}) \\rVert - r_e",
  params: [
    {
      key: 'radius',
      label: "Radius",
      type: 'float',
      default: 0.6,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Outer radius r.",
    },
    {
      key: 'edgeRadius',
      label: "Edge radius",
      type: 'float',
      default: 0.15,
      min: 0,
      max: 5,
      step: 0.01,
      description: "Fillet radius r_e of the rim edges.",
    },
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.8,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Outer half height h.",
    },
  ],
  constraints: ["0 <= edgeRadius <= min(radius, halfHeight)"],
  eval: (p, params) => sdRoundedCylinder(p, params.radius, params.edgeRadius, params.halfHeight),
  glslFunctionName: 'sdRoundedCylinder',
  glsl: GLSL_SD_ROUNDEDCYLINDER,
};
