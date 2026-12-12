import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length2 } from '../math.js';

export type CappedConeParams = { readonly halfHeight: number; readonly bottomRadius: number; readonly topRadius: number };

/** TypeScript twin of the GLSL function `sdCappedCone` (same argument names and order). */
export function sdCappedCone(p: Vec3, halfHeight: number, bottomRadius: number, topRadius: number): number {
  const qx = length2(p[0], p[2]);
  const qy = p[1];
  const k1x = topRadius;
  const k1y = halfHeight;
  const k2x = topRadius - bottomRadius;
  const k2y = 2 * halfHeight;
  const cax = qx - Math.min(qx, qy < 0 ? bottomRadius : topRadius);
  const cay = Math.abs(qy) - halfHeight;
  const t = clamp(((k1x - qx) * k2x + (k1y - qy) * k2y) / (k2x * k2x + k2y * k2y), 0, 1);
  const cbx = qx - k1x + k2x * t;
  const cby = qy - k1y + k2y * t;
  const s = cbx < 0 && cay < 0 ? -1 : 1;
  return s * Math.sqrt(Math.min(cax * cax + cay * cay, cbx * cbx + cby * cby));
}

/** GLSL ES 3.00 source for `sdCappedCone`. */
export const GLSL_SD_CAPPEDCONE = `float sdCappedCone(vec3 p, float halfHeight, float bottomRadius, float topRadius) {
  vec2 q = vec2(length(p.xz), p.y);
  vec2 k1 = vec2(topRadius, halfHeight);
  vec2 k2 = vec2(topRadius - bottomRadius, 2.0 * halfHeight);
  vec2 ca = vec2(q.x - min(q.x, (q.y < 0.0) ? bottomRadius : topRadius), abs(q.y) - halfHeight);
  float t = clamp(dot(k1 - q, k2) / dot(k2, k2), 0.0, 1.0);
  vec2 cb = q - k1 + k2 * t;
  float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
  return s * sqrt(min(dot(ca, ca), dot(cb, cb)));
}
`;

export const cappedCone: SdfDefinition<CappedConeParams> = {
  id: 'cappedCone',
  name: "Capped Cone (Frustum)",
  description: "Frustum along Y spanning y in [-halfHeight, halfHeight], bottomRadius at the bottom and topRadius at the top.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathbf{q} = \\big(\\sqrt{p_x^2 + p_z^2},\\, p_y\\big),\\ \\mathbf{k}_1 = (r_2, h),\\ \\mathbf{k}_2 = (r_2 - r_1, 2h),\\ \\mathbf{c}_a = \\big(q_x - \\min(q_x, r_{q_y}),\\ |q_y| - h\\big),\\ \\mathbf{c}_b = \\mathbf{q} - \\mathbf{k}_1 + \\mathbf{k}_2 \\operatorname{clamp}\\!\\left(\\tfrac{(\\mathbf{k}_1 - \\mathbf{q}) \\cdot \\mathbf{k}_2}{\\mathbf{k}_2 \\cdot \\mathbf{k}_2}, 0, 1\\right),\\ f(\\mathbf{p}) = s \\sqrt{\\min(\\mathbf{c}_a \\cdot \\mathbf{c}_a,\\ \\mathbf{c}_b \\cdot \\mathbf{c}_b)},\\ r_{q_y} = \\begin{cases} r_1 & q_y < 0 \\\\ r_2 & q_y \\ge 0 \\end{cases},\\ s = \\begin{cases} -1 & c_{b,x} < 0 \\wedge c_{a,y} < 0 \\\\ 1 & \\text{otherwise} \\end{cases}",
  params: [
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.8,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half height h.",
    },
    {
      key: 'bottomRadius',
      label: "Bottom radius",
      type: 'float',
      default: 0.6,
      min: 0,
      max: 10,
      step: 0.01,
      description: "Radius r1 at y = -h.",
    },
    {
      key: 'topRadius',
      label: "Top radius",
      type: 'float',
      default: 0.3,
      min: 0,
      max: 10,
      step: 0.01,
      description: "Radius r2 at y = +h.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdCappedCone(p, params.halfHeight, params.bottomRadius, params.topRadius),
  glslFunctionName: 'sdCappedCone',
  glsl: GLSL_SD_CAPPEDCONE,
};
