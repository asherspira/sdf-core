import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type TubeParams = { readonly innerRadius: number; readonly outerRadius: number; readonly halfHeight: number };

/** TypeScript twin of the GLSL function `sdTube` (same argument names and order). */
export function sdTube(p: Vec3, innerRadius: number, outerRadius: number, halfHeight: number): number {
  const rho = length2(p[0], p[2]);
  const dx = Math.abs(rho - 0.5 * (innerRadius + outerRadius)) - 0.5 * (outerRadius - innerRadius);
  const dy = Math.abs(p[1]) - halfHeight;
  return Math.min(Math.max(dx, dy), 0) + length2(Math.max(dx, 0), Math.max(dy, 0));
}

/** GLSL ES 3.00 source for `sdTube`. */
export const GLSL_SD_TUBE = `float sdTube(vec3 p, float innerRadius, float outerRadius, float halfHeight) {
  float rho = length(p.xz);
  vec2 d = vec2(abs(rho - 0.5 * (innerRadius + outerRadius)) - 0.5 * (outerRadius - innerRadius), abs(p.y) - halfHeight);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
`;

export const tube: SdfDefinition<TubeParams> = {
  id: 'tube',
  name: "Tube (Hollow Cylinder / Washer / Ring)",
  description: "Hollow cylinder with its axis along Y: annulus innerRadius..outerRadius extruded over y in [-halfHeight, halfHeight]. Small halfHeight gives a flat ring / washer.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\rho = \\sqrt{p_x^2 + p_z^2},\\ \\mathbf{d} = \\Big(\\big|\\rho - \\tfrac{r_i + r_o}{2}\\big| - \\tfrac{r_o - r_i}{2},\\ |p_y| - h\\Big),\\ f(\\mathbf{p}) = \\min\\big(\\max(d_x, d_y), 0\\big) + \\lVert \\max(\\mathbf{d}, \\mathbf{0}) \\rVert",
  params: [
    {
      key: 'innerRadius',
      label: "Inner radius",
      type: 'float',
      default: 0.6,
      min: 0,
      max: 10,
      step: 0.01,
      description: "Hole radius r_i.",
    },
    {
      key: 'outerRadius',
      label: "Outer radius",
      type: 'float',
      default: 0.8,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Outer radius r_o.",
    },
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.3,
      min: 0.001,
      max: 10,
      step: 0.01,
      description: "Half height h.",
    },
  ],
  constraints: ["0 <= innerRadius < outerRadius"],
  eval: (p, params) => sdTube(p, params.innerRadius, params.outerRadius, params.halfHeight),
  glslFunctionName: 'sdTube',
  glsl: GLSL_SD_TUBE,
};
