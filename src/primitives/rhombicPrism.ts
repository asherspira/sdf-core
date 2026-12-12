import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length2, sign } from '../math.js';

export type RhombicPrismParams = {
  readonly halfWidth: number;
  readonly halfDepth: number;
  readonly halfHeight: number;
  readonly cornerRadius: number;
};

/** TypeScript twin of the GLSL function `sdRhombicPrism` (same argument names and order). */
export function sdRhombicPrism(p: Vec3, halfWidth: number, halfDepth: number, halfHeight: number, cornerRadius: number): number {
  const ax = Math.abs(p[0]);
  const az = Math.abs(p[2]);
  const la = halfWidth;
  const lb = halfDepth;
  const nd = la * (la - 2 * ax) - lb * (lb - 2 * az);
  const h = clamp(nd / (la * la + lb * lb), -1, 1);
  const d2 = length2(ax - 0.5 * la * (1 - h), az - 0.5 * lb * (1 + h)) * sign(ax * lb + az * la - la * lb) - cornerRadius;
  const dy = Math.abs(p[1]) - halfHeight;
  return Math.min(Math.max(d2, dy), 0) + length2(Math.max(d2, 0), Math.max(dy, 0));
}

/** GLSL ES 3.00 source for `sdRhombicPrism`. */
export const GLSL_SD_RHOMBICPRISM = `float sdRhombicPrism(vec3 p, float halfWidth, float halfDepth, float halfHeight, float cornerRadius) {
  vec2 a = abs(p.xz);
  float la = halfWidth;
  float lb = halfDepth;
  float nd = la * (la - 2.0 * a.x) - lb * (lb - 2.0 * a.y);
  float h = clamp(nd / (la * la + lb * lb), -1.0, 1.0);
  float d2 = length(vec2(a.x - 0.5 * la * (1.0 - h), a.y - 0.5 * lb * (1.0 + h))) * sign(a.x * lb + a.y * la - la * lb) - cornerRadius;
  vec2 d = vec2(d2, abs(p.y) - halfHeight);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
`;

export const rhombicPrism: SdfDefinition<RhombicPrismParams> = {
  id: 'rhombicPrism',
  name: "Rhombic Prism",
  description: "Diamond (rhombus) cross-section in the XZ plane, extruded along Y. Vertices of the sharp rhombus lie at (±halfWidth, 0, 0) and (0, 0, ±halfDepth). cornerRadius is an outward parallel-curve offset of that sharp rhombus: flat sides move out by cornerRadius and the vertices become arcs of that radius, so the rounded shape extends to halfWidth + cornerRadius along X and halfDepth + cornerRadius along Z. cornerRadius = 0 is the sharp diamond. Equal diagonals and cornerRadius = 0 is a square rotated 45° about Y.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "a_x = |p_x|,\\ a_z = |p_z|,\\ h = \\operatorname{clamp}\\!\\left(\\frac{l_a(l_a - 2 a_x) - l_b(l_b - 2 a_z)}{l_a^2 + l_b^2}, -1, 1\\right),\\ d_2 = \\Big\\lVert \\big(a_x - \\tfrac{1}{2} l_a (1 - h),\\ a_z - \\tfrac{1}{2} l_b (1 + h)\\big) \\Big\\rVert \\operatorname{sgn}(a_x l_b + a_z l_a - l_a l_b) - r,\\ d_y = |p_y| - H,\\ f(\\mathbf{p}) = \\min\\big(\\max(d_2, d_y), 0\\big) + \\lVert \\max((d_2, d_y), \\mathbf{0}) \\rVert",
  params: [
    {
      key: 'halfWidth',
      label: "Half width",
      type: 'float',
      default: 0.9,
      min: 0.02,
      max: 10,
      step: 0.01,
      description: "X semi-diagonal l_a of the sharp rhombus.",
    },
    {
      key: 'halfDepth',
      label: "Half depth",
      type: 'float',
      default: 0.55,
      min: 0.02,
      max: 10,
      step: 0.01,
      description: "Z semi-diagonal l_b of the sharp rhombus.",
    },
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.6,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half height H along Y.",
    },
    {
      key: 'cornerRadius',
      label: "Corner radius",
      type: 'float',
      default: 0.06,
      min: 0,
      max: 5,
      step: 0.01,
      description: "Outward fillet radius r in the XZ plane. 0 keeps the sharp diamond.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdRhombicPrism(p, params.halfWidth, params.halfDepth, params.halfHeight, params.cornerRadius),
  glslFunctionName: 'sdRhombicPrism',
  glsl: GLSL_SD_RHOMBICPRISM,
};
