import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length3 } from '../math.js';

export type EllipsoidParams = { readonly radii: Vec3 };

/** TypeScript twin of the GLSL function `sdEllipsoid` (same argument names and order). */
export function sdEllipsoid(p: Vec3, radii: Vec3): number {
  const k0 = length3(p[0] / radii[0], p[1] / radii[1], p[2] / radii[2]);
  const k1 = length3(p[0] / (radii[0] * radii[0]), p[1] / (radii[1] * radii[1]), p[2] / (radii[2] * radii[2]));
  if (k1 === 0) return -Math.min(radii[0], Math.min(radii[1], radii[2]));
  return (k0 * (k0 - 1)) / k1;
}

/** GLSL ES 3.00 source for `sdEllipsoid`. */
export const GLSL_SD_ELLIPSOID = `float sdEllipsoid(vec3 p, vec3 radii) {
  float k0 = length(p / radii);
  float k1 = length(p / (radii * radii));
  if (k1 == 0.0) return -min(radii.x, min(radii.y, radii.z));
  return k0 * (k0 - 1.0) / k1;
}
`;

export const ellipsoid: SdfDefinition<EllipsoidParams> = {
  id: 'ellipsoid',
  name: "Ellipsoid (bound)",
  description: "Axis-aligned ellipsoid with semi-axes radii. BOUND ONLY (isExact: false): exact on the surface and correctly signed, but |grad f| != 1 away from it. Note: there is no closed-form exact ellipsoid SDF.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: false,
  canonicalAxis: 'isotropic',
  formulaLatex: "k_0 = \\left\\lVert \\frac{\\mathbf{p}}{\\mathbf{r}} \\right\\rVert,\\ k_1 = \\left\\lVert \\frac{\\mathbf{p}}{\\mathbf{r} \\odot \\mathbf{r}} \\right\\rVert,\\ f(\\mathbf{p}) \\approx \\frac{k_0 (k_0 - 1)}{k_1}\\ \\ \\big(f(\\mathbf{0}) = -\\min(r_x, r_y, r_z)\\big)",
  params: [
    {
      key: 'radii',
      label: "Radii",
      type: 'vec3',
      default: [1, 0.6, 0.4],
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Semi-axis lengths along X, Y and Z.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdEllipsoid(p, params.radii),
  glslFunctionName: 'sdEllipsoid',
  glsl: GLSL_SD_ELLIPSOID,
};
