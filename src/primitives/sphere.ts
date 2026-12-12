import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length3 } from '../math.js';

export type SphereParams = { readonly radius: number };

/** TypeScript twin of the GLSL function `sdSphere` (same argument names and order). */
export function sdSphere(p: Vec3, radius: number): number {
  return length3(p[0], p[1], p[2]) - radius;
}

/** GLSL ES 3.00 source for `sdSphere`. */
export const GLSL_SD_SPHERE = `float sdSphere(vec3 p, float radius) {
  return length(p) - radius;
}
`;

export const sphere: SdfDefinition<SphereParams> = {
  id: 'sphere',
  name: "Sphere",
  description: "Sphere of the given radius centred at the origin.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'isotropic',
  formulaLatex: "f(\\mathbf{p}) = \\lVert \\mathbf{p} \\rVert - r",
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
  ],
  constraints: [],
  eval: (p, params) => sdSphere(p, params.radius),
  glslFunctionName: 'sdSphere',
  glsl: GLSL_SD_SPHERE,
};
