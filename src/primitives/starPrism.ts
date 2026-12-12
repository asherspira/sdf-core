import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length2, mod, sign } from '../math.js';

export type StarPrismParams = {
  readonly outerRadius: number;
  readonly points: number;
  readonly angleDivisor: number;
  readonly halfHeight: number;
};

/** TypeScript twin of the GLSL function `sdStarPrism` (same argument names and order). */
export function sdStarPrism(p: Vec3, outerRadius: number, points: number, angleDivisor: number, halfHeight: number): number {
  const n = Math.floor(points + 0.5);
  const an = Math.PI / n;
  const en = Math.PI / angleDivisor;
  const acsx = Math.cos(an);
  const acsy = Math.sin(an);
  const ecsx = Math.cos(en);
  const ecsy = Math.sin(en);
  const rho = length2(p[0], p[2]);
  const ang = rho > 0 ? Math.atan2(p[0], p[2]) : 0;
  const bn = mod(ang, 2 * an) - an;
  let qx = rho * Math.cos(bn) - outerRadius * acsx;
  let qy = rho * Math.abs(Math.sin(bn)) - outerRadius * acsy;
  const clamped = clamp(-(qx * ecsx + qy * ecsy), 0, (outerRadius * acsy) / ecsy);
  qx += ecsx * clamped;
  qy += ecsy * clamped;
  const d2 = length2(qx, qy) * sign(qx);
  const dy = Math.abs(p[1]) - halfHeight;
  return Math.min(Math.max(d2, dy), 0) + length2(Math.max(d2, 0), Math.max(dy, 0));
}

/** GLSL ES 3.00 source for `sdStarPrism`. */
export const GLSL_SD_STARPRISM = `float sdStarPrism(vec3 p, float outerRadius, float points, float angleDivisor, float halfHeight) {
  float n = floor(points + 0.5);
  float an = 3.141592653589793 / n;
  float en = 3.141592653589793 / angleDivisor;
  vec2 acs = vec2(cos(an), sin(an));
  vec2 ecs = vec2(cos(en), sin(en));
  float rho = length(p.xz);
  float ang = (rho > 0.0) ? atan(p.x, p.z) : 0.0;
  float bn = mod(ang, 2.0 * an) - an;
  vec2 q = rho * vec2(cos(bn), abs(sin(bn))) - outerRadius * acs;
  q += ecs * clamp(-dot(q, ecs), 0.0, outerRadius * acs.y / ecs.y);
  float d2 = length(q) * sign(q.x);
  vec2 d = vec2(d2, abs(p.y) - halfHeight);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
`;

export const starPrism: SdfDefinition<StarPrismParams> = {
  id: 'starPrism',
  name: "Star Prism",
  description: "Regular n-pointed star in the XZ plane, first tip along +Z (matching the triangular prism), extruded symmetrically along Y. `points` is rounded to the nearest integer n >= 3. angleDivisor is Inigo Quilez's sharpness m: m = 2 is a regular n-gon of circumradius outerRadius, and larger m pulls the valleys in toward sharper spikes. Exact extrusion of the exact 2D star SDF.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "n = \\lfloor N + \\tfrac{1}{2} \\rfloor,\\ \\alpha = \\pi / n,\\ \\varepsilon = \\pi / m,\\ \\mathbf{q} = \\rho (\\cos \\beta, |\\sin \\beta|) - R (\\cos \\alpha, \\sin \\alpha),\\ \\beta = \\operatorname{mod}(\\operatorname{atan2}(p_x, p_z), 2\\alpha) - \\alpha,\\ \\mathbf{q} \\leftarrow \\mathbf{q} + \\mathbf{e}\\,\\operatorname{clamp}(-\\mathbf{q}\\cdot\\mathbf{e}, 0, R \\sin\\alpha / e_y),\\ d_2 = \\lVert \\mathbf{q} \\rVert \\operatorname{sgn}(q_x),\\ d_y = |p_y| - h,\\ f(\\mathbf{p}) = \\min\\big(\\max(d_2, d_y), 0\\big) + \\lVert \\max((d_2, d_y), \\mathbf{0}) \\rVert",
  params: [
    {
      key: 'outerRadius',
      label: "Outer radius",
      type: 'float',
      default: 0.85,
      min: 0.05,
      max: 10,
      step: 0.01,
      description: "Tip circumradius R. Every tip lies on the circle of radius R.",
    },
    {
      key: 'points',
      label: "Points",
      type: 'float',
      default: 5,
      min: 3,
      max: 24,
      step: 1,
      description: "Number of star points n, rounded to the nearest integer.",
    },
    {
      key: 'angleDivisor',
      label: "Angle divisor",
      type: 'float',
      default: 3.15,
      min: 2.05,
      max: 24,
      step: 0.05,
      description: "Sharpness m. 2 is a regular n-gon; larger m makes sharper spikes.",
    },
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.55,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half height h along Y.",
    },
  ],
  constraints: ["points >= 3 (integer)", "2 < angleDivisor <= points"],
  eval: (p, params) => sdStarPrism(p, params.outerRadius, params.points, params.angleDivisor, params.halfHeight),
  glslFunctionName: 'sdStarPrism',
  glsl: GLSL_SD_STARPRISM,
};
