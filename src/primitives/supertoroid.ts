import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';

export type SupertoroidParams = {
  readonly majorRadius: number;
  readonly minorRadius: number;
  readonly ringExponent: number;
  readonly tubeExponent: number;
};

/** TypeScript twin of the GLSL function `sdSupertoroid` (same argument names and order). */
export function sdSupertoroid(p: Vec3, majorRadius: number, minorRadius: number, ringExponent: number, tubeExponent: number): number {
  const p1 = 2 / ringExponent;
  const p2 = 2 / tubeExponent;
  const ax = Math.max(Math.abs(p[0]), 1e-6);
  const az = Math.max(Math.abs(p[2]), 1e-6);
  const rhoE = Math.pow(Math.pow(ax, p1) + Math.pow(az, p1), 0.5 * ringExponent);
  const u = Math.max(Math.abs(rhoE - majorRadius) / minorRadius, 1e-6);
  const v = Math.max(Math.abs(p[1]) / minorRadius, 1e-6);
  const g = Math.pow(Math.pow(u, p2) + Math.pow(v, p2), 0.5 * tubeExponent);
  return (g - 1) * minorRadius;
}

/** GLSL ES 3.00 source for `sdSupertoroid`. */
export const GLSL_SD_SUPERTOROID = `float sdSupertoroid(vec3 p, float majorRadius, float minorRadius, float ringExponent, float tubeExponent) {
  float p1 = 2.0 / ringExponent;
  float p2 = 2.0 / tubeExponent;
  float ax = max(abs(p.x), 0.000001);
  float az = max(abs(p.z), 0.000001);
  float rhoE = pow(pow(ax, p1) + pow(az, p1), 0.5 * ringExponent);
  float u = max(abs(rhoE - majorRadius) / minorRadius, 0.000001);
  float vv = max(abs(p.y) / minorRadius, 0.000001);
  float g = pow(pow(u, p2) + pow(vv, p2), 0.5 * tubeExponent);
  return (g - 1.0) * minorRadius;
}
`;

export const supertoroid: SdfDefinition<SupertoroidParams> = {
  id: 'supertoroid',
  name: "Supertoroid (bound)",
  description: "Superquadric torus lying in the XZ plane with its hole along Y (the origin is in the hole, as for the torus). BOUND ONLY (isExact: false): exact on f = 0 and correctly signed. Strictly 1-Lipschitz for ringExponent and tubeExponent in (0, 1]. ringExponent = tubeExponent = 1 reduces to the exact torus, away from the 1e-6 clamps that keep pow() off zero. There is no closed-form exact superquadric torus SDF.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: false,
  canonicalAxis: 'Y',
  formulaLatex: "p_1 = 2/n_1,\\ p_2 = 2/n_2,\\ \\rho_E = \\big(|p_x|^{p_1} + |p_z|^{p_1}\\big)^{1/p_1},\\ g = \\Big(\\big(\\tfrac{|\\rho_E - R|}{r}\\big)^{p_2} + \\big(\\tfrac{|p_y|}{r}\\big)^{p_2}\\Big)^{1/p_2},\\ f(\\mathbf{p}) \\approx (g - 1)\\, r",
  params: [
    {
      key: 'majorRadius',
      label: "Major radius",
      type: 'float',
      default: 1,
      min: 0.05,
      max: 10,
      step: 0.01,
      description: "Distance R from the origin to the tube centre-line.",
    },
    {
      key: 'minorRadius',
      label: "Minor radius",
      type: 'float',
      default: 0.32,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Tube radius r.",
    },
    {
      key: 'ringExponent',
      label: "Ring exponent",
      type: 'float',
      default: 0.55,
      min: 0.15,
      max: 2,
      step: 0.05,
      description: "Squareness n1 of the ring in the XZ plane. 1 is a circle; values below 1 pinch toward a squircle.",
    },
    {
      key: 'tubeExponent',
      label: "Tube exponent",
      type: 'float',
      default: 0.55,
      min: 0.15,
      max: 2,
      step: 0.05,
      description: "Squareness n2 of the tube cross-section. 1 is a circle; values below 1 pinch toward a squircle.",
    },
  ],
  constraints: ["minorRadius < majorRadius", "ringExponent > 0", "tubeExponent > 0"],
  eval: (p, params) => sdSupertoroid(p, params.majorRadius, params.minorRadius, params.ringExponent, params.tubeExponent),
  glslFunctionName: 'sdSupertoroid',
  glsl: GLSL_SD_SUPERTOROID,
};
