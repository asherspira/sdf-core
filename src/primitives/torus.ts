import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type TorusParams = { readonly majorRadius: number; readonly minorRadius: number };

/** TypeScript twin of the GLSL function `sdTorus` (same argument names and order). */
export function sdTorus(p: Vec3, majorRadius: number, minorRadius: number): number {
  return length2(length2(p[0], p[2]) - majorRadius, p[1]) - minorRadius;
}

/** GLSL ES 3.00 source for `sdTorus`. */
export const GLSL_SD_TORUS = `float sdTorus(vec3 p, float majorRadius, float minorRadius) {
  vec2 q = vec2(length(p.xz) - majorRadius, p.y);
  return length(q) - minorRadius;
}
`;

export const torus: SdfDefinition<TorusParams> = {
  id: 'torus',
  name: "Torus",
  description: "Torus lying in the XZ plane with its hole along the Y axis.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "f(\\mathbf{p}) = \\sqrt{\\left(\\sqrt{p_x^2 + p_z^2} - R\\right)^2 + p_y^2} - r",
  params: [
    {
      key: 'majorRadius',
      label: "Major radius",
      type: 'float',
      default: 1,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Distance R from the centre to the tube centre-line.",
    },
    {
      key: 'minorRadius',
      label: "Minor radius",
      type: 'float',
      default: 0.25,
      min: 0.01,
      max: 5,
      step: 0.01,
      description: "Tube radius r.",
    },
  ],
  constraints: ["minorRadius <= majorRadius (otherwise a self-intersecting spindle torus)"],
  eval: (p, params) => sdTorus(p, params.majorRadius, params.minorRadius),
  glslFunctionName: 'sdTorus',
  glsl: GLSL_SD_TORUS,
};
