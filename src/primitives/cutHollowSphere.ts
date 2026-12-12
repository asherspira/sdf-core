import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type CutHollowSphereParams = { readonly radius: number; readonly cutHeight: number; readonly halfThickness: number };

/** TypeScript twin of the GLSL function `sdCutHollowSphere` (same argument names and order). */
export function sdCutHollowSphere(p: Vec3, radius: number, cutHeight: number, halfThickness: number): number {
  const w = Math.sqrt(radius * radius - cutHeight * cutHeight);
  const qx = length2(p[0], p[2]);
  const qy = p[1];
  return (cutHeight * qx < w * qy ? length2(qx - w, qy - cutHeight) : Math.abs(length2(qx, qy) - radius)) - halfThickness;
}

/** GLSL ES 3.00 source for `sdCutHollowSphere`. */
export const GLSL_SD_CUTHOLLOWSPHERE = `float sdCutHollowSphere(vec3 p, float radius, float cutHeight, float halfThickness) {
  float w = sqrt(radius * radius - cutHeight * cutHeight);
  vec2 q = vec2(length(p.xz), p.y);
  return ((cutHeight * q.x < w * q.y) ? length(q - vec2(w, cutHeight)) : abs(length(q) - radius)) - halfThickness;
}
`;

export const cutHollowSphere: SdfDefinition<CutHollowSphereParams> = {
  id: 'cutHollowSphere',
  name: "Cut Hollow Sphere (Bowl)",
  description: "Spherical shell (centre at the origin) of mid-radius `radius` and wall half-thickness `halfThickness`, keeping the part with y <= cutHeight: an upward-opening bowl with rounded rim. The origin lies in the empty bowl (outside the solid) by construction.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "w = \\sqrt{r^2 - h^2},\\ \\mathbf{q} = \\big(\\sqrt{p_x^2 + p_z^2},\\ p_y\\big),\\ f(\\mathbf{p}) = \\begin{cases} \\lVert \\mathbf{q} - (w, h) \\rVert - t & h\\,q_x < w\\,q_y \\\\ \\big|\\lVert \\mathbf{q} \\rVert - r\\big| - t & \\text{otherwise} \\end{cases}",
  params: [
    {
      key: 'radius',
      label: "Radius",
      type: 'float',
      default: 1,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Mid-surface sphere radius r.",
    },
    {
      key: 'cutHeight',
      label: "Cut height",
      type: 'float',
      default: 0.5,
      min: -10,
      max: 10,
      step: 0.01,
      description: "Height h of the rim plane; the shell part y <= h is kept.",
    },
    {
      key: 'halfThickness',
      label: "Half thickness",
      type: 'float',
      default: 0.05,
      min: 0.001,
      max: 2,
      step: 0.001,
      description: "Half wall thickness t.",
    },
  ],
  constraints: ["-radius < cutHeight < radius","0 < halfThickness < radius"],
  eval: (p, params) => sdCutHollowSphere(p, params.radius, params.cutHeight, params.halfThickness),
  glslFunctionName: 'sdCutHollowSphere',
  glsl: GLSL_SD_CUTHOLLOWSPHERE,
};
