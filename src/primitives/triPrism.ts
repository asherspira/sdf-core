import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length2, sign } from '../math.js';

export type TriPrismParams = { readonly halfSide: number; readonly halfHeight: number };

/** TypeScript twin of the GLSL function `sdTriPrism` (same argument names and order). */
export function sdTriPrism(p: Vec3, halfSide: number, halfHeight: number): number {
  const k = 1.7320508075688772;
  let tx = Math.abs(p[0]) - halfSide;
  let ty = p[2] + halfSide / k;
  if (tx + k * ty > 0) {
    const nx = (tx - k * ty) / 2;
    const ny = (-k * tx - ty) / 2;
    tx = nx;
    ty = ny;
  }
  tx -= clamp(tx, -2 * halfSide, 0);
  const d2 = -length2(tx, ty) * sign(ty);
  const wy = Math.abs(p[1]) - halfHeight;
  return Math.min(Math.max(d2, wy), 0) + length2(Math.max(d2, 0), Math.max(wy, 0));
}

/** GLSL ES 3.00 source for `sdTriPrism`. */
export const GLSL_SD_TRIPRISM = `float sdTriPrism(vec3 p, float halfSide, float halfHeight) {
  const float k = 1.7320508075688772;
  vec2 t = vec2(abs(p.x) - halfSide, p.z + halfSide / k);
  if (t.x + k * t.y > 0.0) t = vec2(t.x - k * t.y, -k * t.x - t.y) / 2.0;
  t.x -= clamp(t.x, -2.0 * halfSide, 0.0);
  float d2 = -length(t) * sign(t.y);
  vec2 w = vec2(d2, abs(p.y) - halfHeight);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0));
}
`;

export const triPrism: SdfDefinition<TriPrismParams> = {
  id: 'triPrism',
  name: "Triangular Prism",
  description: "Equilateral triangular prism with its axis along Y. The triangle (side 2*halfSide) lies in the XZ plane, centroid at the origin, apex toward +Z and base edge parallel to X. Exact extrusion of the exact 2D equilateral-triangle SDF.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathbf{t} = \\big(|p_x| - a,\\ p_z + \\tfrac{a}{\\sqrt{3}}\\big),\\ \\mathbf{t} \\leftarrow \\tfrac{1}{2}\\big(t_x - \\sqrt{3} t_y,\\ -\\sqrt{3} t_x - t_y\\big) \\text{ if } t_x + \\sqrt{3} t_y > 0,\\ t_x \\leftarrow t_x - \\operatorname{clamp}(t_x, -2a, 0),\\ d_{2} = -\\lVert \\mathbf{t} \\rVert \\operatorname{sgn}(t_y),\\ \\mathbf{w} = (d_{2},\\ |p_y| - h),\\ f(\\mathbf{p}) = \\min\\big(\\max(w_x, w_y), 0\\big) + \\lVert \\max(\\mathbf{w}, \\mathbf{0}) \\rVert",
  params: [
    {
      key: 'halfSide',
      label: "Half side",
      type: 'float',
      default: 0.5,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half the triangle side length a.",
    },
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.7,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half height h along Y.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdTriPrism(p, params.halfSide, params.halfHeight),
  glslFunctionName: 'sdTriPrism',
  glsl: GLSL_SD_TRIPRISM,
};
