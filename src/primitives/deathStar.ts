import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type DeathStarParams = { readonly radius: number; readonly cutRadius: number; readonly separation: number };

/** TypeScript twin of the GLSL function `sdDeathStar` (same argument names and order). */
export function sdDeathStar(p: Vec3, radius: number, cutRadius: number, separation: number): number {
  const a = (radius * radius - cutRadius * cutRadius + separation * separation) / (2 * separation);
  const b = Math.sqrt(Math.max(radius * radius - a * a, 0));
  const qx = p[1];
  const qy = length2(p[0], p[2]);
  if (qx * b - qy * a > separation * Math.max(b - qy, 0)) {
    return length2(qx - a, qy - b);
  }
  return Math.max(length2(qx, qy) - radius, -(length2(qx - separation, qy) - cutRadius));
}

/** GLSL ES 3.00 source for `sdDeathStar`. */
export const GLSL_SD_DEATHSTAR = `float sdDeathStar(vec3 p, float radius, float cutRadius, float separation) {
  float a = (radius * radius - cutRadius * cutRadius + separation * separation) / (2.0 * separation);
  float b = sqrt(max(radius * radius - a * a, 0.0));
  vec2 q = vec2(p.y, length(p.xz));
  if (q.x * b - q.y * a > separation * max(b - q.y, 0.0)) {
    return length(q - vec2(a, b));
  }
  return max(length(q) - radius, -(length(q - vec2(separation, 0.0)) - cutRadius));
}
`;

export const deathStar: SdfDefinition<DeathStarParams> = {
  id: 'deathStar',
  name: "Death Star",
  description: "Sphere of radius `radius` centred at the origin, with a spherical crater of radius `cutRadius` whose centre lies at (0, separation, 0) along +Y. The origin is the main sphere's centre (inside the solid when the crater does not contain it). Inigo Quilez's sdDeathStar, re-oriented so the crater axis is +Y.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "a = \\frac{r_a^2 - r_b^2 + d^2}{2d},\\ b = \\sqrt{\\max(r_a^2 - a^2, 0)},\\ \\mathbf{q} = (p_y, \\sqrt{p_x^2 + p_z^2}),\\ f(\\mathbf{p}) = \\begin{cases} \\lVert \\mathbf{q} - (a, b) \\rVert & q_x b - q_y a > d \\max(b - q_y, 0) \\\\ \\max\\big(\\lVert \\mathbf{q} \\rVert - r_a,\\ -(\\lVert \\mathbf{q} - (d, 0) \\rVert - r_b)\\big) & \\text{otherwise} \\end{cases}",
  params: [
    {
      key: 'radius',
      label: "Radius",
      type: 'float',
      default: 1,
      min: 0.05,
      max: 10,
      step: 0.01,
      description: "Outer sphere radius r_a. The sphere is centred at the origin.",
    },
    {
      key: 'cutRadius',
      label: "Crater radius",
      type: 'float',
      default: 0.75,
      min: 0.05,
      max: 10,
      step: 0.01,
      description: "Radius r_b of the subtracted crater sphere.",
    },
    {
      key: 'separation',
      label: "Separation",
      type: 'float',
      default: 0.9,
      min: 0.05,
      max: 15,
      step: 0.01,
      description: "Distance d along +Y from the origin to the crater sphere's centre.",
    },
  ],
  constraints: ["|radius - cutRadius| < separation < radius + cutRadius"],
  eval: (p, params) => sdDeathStar(p, params.radius, params.cutRadius, params.separation),
  glslFunctionName: 'sdDeathStar',
  glsl: GLSL_SD_DEATHSTAR,
};
