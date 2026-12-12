import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length3 } from '../math.js';

export type CapsuleParams = { readonly halfHeight: number; readonly radius: number };

/** TypeScript twin of the GLSL function `sdCapsule` (same argument names and order). */
export function sdCapsule(p: Vec3, halfHeight: number, radius: number): number {
  return length3(p[0], p[1] - clamp(p[1], -halfHeight, halfHeight), p[2]) - radius;
}

/** GLSL ES 3.00 source for `sdCapsule`. */
export const GLSL_SD_CAPSULE = `float sdCapsule(vec3 p, float halfHeight, float radius) {
  vec3 q = vec3(p.x, p.y - clamp(p.y, -halfHeight, halfHeight), p.z);
  return length(q) - radius;
}
`;

export const capsule: SdfDefinition<CapsuleParams> = {
  id: 'capsule',
  name: "Capsule",
  description: "Capsule (pill) along the Y axis: a segment from (0,-halfHeight,0) to (0,halfHeight,0) inflated by radius.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "f(\\mathbf{p}) = \\left\\lVert \\big(p_x,\\; p_y - \\operatorname{clamp}(p_y, -h, h),\\; p_z\\big) \\right\\rVert - r",
  params: [
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.5,
      min: 0,
      max: 10,
      step: 0.01,
      description: "Half length h of the core segment (total height is 2h + 2r).",
    },
    {
      key: 'radius',
      label: "Radius",
      type: 'float',
      default: 0.3,
      min: 0.01,
      max: 5,
      step: 0.01,
      description: "Capsule radius r.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdCapsule(p, params.halfHeight, params.radius),
  glslFunctionName: 'sdCapsule',
  glsl: GLSL_SD_CAPSULE,
};
