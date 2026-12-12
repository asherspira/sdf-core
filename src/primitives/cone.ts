import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length2 } from '../math.js';

export type ConeParams = { readonly radius: number; readonly halfHeight: number };

/** TypeScript twin of the GLSL function `sdCone` (same argument names and order). */
export function sdCone(p: Vec3, radius: number, halfHeight: number): number {
  const qx = length2(p[0], p[2]);
  const qy = p[1];
  const k1x = 0;
  const k1y = halfHeight;
  const k2x = 0 - radius;
  const k2y = 2 * halfHeight;
  const cax = qx - Math.min(qx, qy < 0 ? radius : 0);
  const cay = Math.abs(qy) - halfHeight;
  const t = clamp(((k1x - qx) * k2x + (k1y - qy) * k2y) / (k2x * k2x + k2y * k2y), 0, 1);
  const cbx = qx - k1x + k2x * t;
  const cby = qy - k1y + k2y * t;
  const s = cbx < 0 && cay < 0 ? -1 : 1;
  return s * Math.sqrt(Math.min(cax * cax + cay * cay, cbx * cbx + cby * cby));
}

/** GLSL ES 3.00 source for `sdCone`. */
export const GLSL_SD_CONE = `float sdCone(vec3 p, float radius, float halfHeight) {
  vec2 q = vec2(length(p.xz), p.y);
  vec2 k1 = vec2(0.0, halfHeight);
  vec2 k2 = vec2(0.0 - radius, 2.0 * halfHeight);
  vec2 ca = vec2(q.x - min(q.x, (q.y < 0.0) ? radius : 0.0), abs(q.y) - halfHeight);
  float t = clamp(dot(k1 - q, k2) / dot(k2, k2), 0.0, 1.0);
  vec2 cb = q - k1 + k2 * t;
  float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
  return s * sqrt(min(dot(ca, ca), dot(cb, cb)));
}
`;

export const cone: SdfDefinition<ConeParams> = {
  id: 'cone',
  name: "Cone",
  description: "Solid cone along Y, centred on its bounding box: base disc of the given radius at y = -halfHeight, apex at (0, +halfHeight, 0).",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathbf{q} = \\big(\\sqrt{p_x^2 + p_z^2},\\, p_y\\big),\\ \\mathbf{k}_1 = (0, h),\\ \\mathbf{k}_2 = (-r, 2h),\\ \\mathbf{c}_a = \\big(q_x - \\min(q_x, r_{q_y}),\\ |q_y| - h\\big),\\ \\mathbf{c}_b = \\mathbf{q} - \\mathbf{k}_1 + \\mathbf{k}_2 \\operatorname{clamp}\\!\\left(\\tfrac{(\\mathbf{k}_1 - \\mathbf{q}) \\cdot \\mathbf{k}_2}{\\mathbf{k}_2 \\cdot \\mathbf{k}_2}, 0, 1\\right),\\ f(\\mathbf{p}) = s \\sqrt{\\min(\\mathbf{c}_a \\cdot \\mathbf{c}_a,\\ \\mathbf{c}_b \\cdot \\mathbf{c}_b)},\\ r_{q_y} = \\begin{cases} r & q_y < 0 \\\\ 0 & q_y \\ge 0 \\end{cases},\\ s = \\begin{cases} -1 & c_{b,x} < 0 \\wedge c_{a,y} < 0 \\\\ 1 & \\text{otherwise} \\end{cases}",
  params: [
    {
      key: 'radius',
      label: "Base radius",
      type: 'float',
      default: 0.6,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Radius r of the base disc.",
    },
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.8,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half height h (apex at +h, base at -h).",
    },
  ],
  constraints: [],
  eval: (p, params) => sdCone(p, params.radius, params.halfHeight),
  glslFunctionName: 'sdCone',
  glsl: GLSL_SD_CONE,
};
