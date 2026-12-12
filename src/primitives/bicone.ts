import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length2 } from '../math.js';

export type BiconeParams = { readonly radius: number; readonly halfHeight: number };

/** Unsigned distance from (px, py) to the segment (ax, ay)-(bx, by). Mirrors GLSL sdBiconeSeg. */
function sdBiconeSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / (abx * abx + aby * aby), 0, 1);
  return length2(px - (ax + abx * t), py - (ay + aby * t));
}

/** TypeScript twin of the GLSL function `sdBicone` (same argument names and order). */
export function sdBicone(p: Vec3, radius: number, halfHeight: number): number {
  const rho = length2(p[0], p[2]);
  const ay = Math.abs(p[1]);
  const d = sdBiconeSeg(rho, ay, 0, halfHeight, radius, 0);
  const inside = ay <= halfHeight && rho * halfHeight + ay * radius <= radius * halfHeight;
  return inside ? -d : d;
}

/** GLSL ES 3.00 source for `sdBicone`. */
export const GLSL_SD_BICONE = `float sdBiconeSeg(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(p - (a + ab * t));
}

float sdBicone(vec3 p, float radius, float halfHeight) {
  float rho = length(p.xz);
  float ay = abs(p.y);
  float d = sdBiconeSeg(vec2(rho, ay), vec2(0.0, halfHeight), vec2(radius, 0.0));
  bool inside = ay <= halfHeight && rho * halfHeight + ay * radius <= radius * halfHeight;
  return inside ? -d : d;
}
`;

export const bicone: SdfDefinition<BiconeParams> = {
  id: 'bicone',
  name: "Bicone",
  description: "Solid symmetric double cone revolved about Y: apices at (0, +halfHeight, 0) and (0, -halfHeight, 0), equatorial circle of radius `radius` in the plane y = 0. Exact distance to the revolved slanted segment, folded across y = 0.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\rho = \\sqrt{p_x^2 + p_z^2},\\ a_y = |p_y|,\\ d = \\operatorname{dist}\\big((\\rho, a_y),\\ [(0, h), (r, 0)]\\big),\\ f(\\mathbf{p}) = \\operatorname{sgn}_{\\mathrm{in}}\\, d,\\ \\mathrm{in} \\iff a_y \\le h \\wedge \\rho h + a_y r \\le r h",
  params: [
    {
      key: 'radius',
      label: "Equatorial radius",
      type: 'float',
      default: 0.6,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Radius r of the equatorial circle in y = 0.",
    },
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.9,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half height h. Apices sit at y = +h and y = -h.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdBicone(p, params.radius, params.halfHeight),
  glslFunctionName: 'sdBicone',
  glsl: GLSL_SD_BICONE,
};
