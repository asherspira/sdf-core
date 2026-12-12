import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length2, sign } from '../math.js';

export type SolidAngleParams = { readonly radius: number; readonly halfAngle: number };

/** TypeScript twin of the GLSL function `sdSolidAngle` (same argument names and order). */
export function sdSolidAngle(p: Vec3, radius: number, halfAngle: number): number {
  const cx = Math.sin(halfAngle);
  const cy = Math.cos(halfAngle);
  const qx = length2(p[0], p[2]);
  const qy = p[1];
  const l = length2(qx, qy) - radius;
  const t = clamp(qx * cx + qy * cy, 0, radius);
  const m = length2(qx - cx * t, qy - cy * t);
  return Math.max(l, m * sign(cy * qx - cx * qy));
}

/** GLSL ES 3.00 source for `sdSolidAngle`. */
export const GLSL_SD_SOLIDANGLE = `float sdSolidAngle(vec3 p, float radius, float halfAngle) {
  vec2 c = vec2(sin(halfAngle), cos(halfAngle));
  vec2 q = vec2(length(p.xz), p.y);
  float l = length(q) - radius;
  float m = length(q - c * clamp(dot(q, c), 0.0, radius));
  return max(l, m * sign(c.y * q.x - c.x * q.y));
}
`;

export const solidAngle: SdfDefinition<SolidAngleParams> = {
  id: 'solidAngle',
  name: "Solid Angle (Spherical Sector)",
  description: "Spherical sector / cone-capped-by-sphere: the part of a sphere of the given radius inside the cone of half-angle halfAngle around +Y. Apex (= sphere centre) is at the origin, which is therefore on the surface.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathbf{c} = (\\sin\\alpha, \\cos\\alpha),\\ \\mathbf{q} = \\big(\\sqrt{p_x^2 + p_z^2},\\ p_y\\big),\\ l = \\lVert \\mathbf{q} \\rVert - r,\\ m = \\big\\lVert \\mathbf{q} - \\mathbf{c} \\operatorname{clamp}(\\mathbf{q} \\cdot \\mathbf{c}, 0, r) \\big\\rVert,\\ f(\\mathbf{p}) = \\max\\big(l,\\ m \\operatorname{sgn}(c_y q_x - c_x q_y)\\big)",
  params: [
    {
      key: 'radius',
      label: "Radius",
      type: 'float',
      default: 1,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Sphere radius r.",
    },
    {
      key: 'halfAngle',
      label: "Half angle",
      type: 'float',
      default: 0.6,
      min: 0.01,
      max: 3.14159,
      step: 0.01,
      description: "Cone half-aperture alpha in radians, measured from +Y.",
    },
  ],
  constraints: ["0 < halfAngle < pi"],
  eval: (p, params) => sdSolidAngle(p, params.radius, params.halfAngle),
  glslFunctionName: 'sdSolidAngle',
  glsl: GLSL_SD_SOLIDANGLE,
};
