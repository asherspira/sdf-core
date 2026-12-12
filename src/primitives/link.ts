import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type LinkParams = { readonly halfLength: number; readonly majorRadius: number; readonly minorRadius: number };

/** TypeScript twin of the GLSL function `sdLink` (same argument names and order). */
export function sdLink(p: Vec3, halfLength: number, majorRadius: number, minorRadius: number): number {
  const qy = Math.max(Math.abs(p[1]) - halfLength, 0);
  return length2(length2(p[0], qy) - majorRadius, p[2]) - minorRadius;
}

/** GLSL ES 3.00 source for `sdLink`. */
export const GLSL_SD_LINK = `float sdLink(vec3 p, float halfLength, float majorRadius, float minorRadius) {
  vec3 q = vec3(p.x, max(abs(p.y) - halfLength, 0.0), p.z);
  return length(vec2(length(q.xy) - majorRadius, q.z)) - minorRadius;
}
`;

export const link: SdfDefinition<LinkParams> = {
  id: 'link',
  name: "Chain Link",
  description: "Chain link (stadium-shaped torus) elongated along Y, lying in the XY plane with its hole along Z.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathbf{q} = \\big(p_x,\\ \\max(|p_y| - \\ell, 0),\\ p_z\\big),\\ f(\\mathbf{p}) = \\sqrt{\\left(\\sqrt{q_x^2 + q_y^2} - R\\right)^2 + q_z^2} - r",
  params: [
    {
      key: 'halfLength',
      label: "Half length",
      type: 'float',
      default: 0.4,
      min: 0,
      max: 10,
      step: 0.01,
      description: "Half length l of the straight sections.",
    },
    {
      key: 'majorRadius',
      label: "Major radius",
      type: 'float',
      default: 0.5,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Radius R of the end arcs (to the tube centre-line).",
    },
    {
      key: 'minorRadius',
      label: "Minor radius",
      type: 'float',
      default: 0.12,
      min: 0.01,
      max: 5,
      step: 0.01,
      description: "Tube radius r.",
    },
  ],
  constraints: ["minorRadius <= majorRadius"],
  eval: (p, params) => sdLink(p, params.halfLength, params.majorRadius, params.minorRadius),
  glslFunctionName: 'sdLink',
  glsl: GLSL_SD_LINK,
};
