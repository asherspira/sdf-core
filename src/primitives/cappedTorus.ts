import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type CappedTorusParams = { readonly majorRadius: number; readonly minorRadius: number; readonly apertureAngle: number };

/** TypeScript twin of the GLSL function `sdCappedTorus` (same argument names and order). */
export function sdCappedTorus(p: Vec3, majorRadius: number, minorRadius: number, apertureAngle: number): number {
  const sx = Math.sin(apertureAngle);
  const sy = Math.cos(apertureAngle);
  const qx = Math.abs(p[0]);
  const qy = p[2];
  const k = sy * qx > sx * qy ? qx * sx + qy * sy : length2(qx, qy);
  return Math.sqrt(Math.max(p[0] * p[0] + p[1] * p[1] + p[2] * p[2] + majorRadius * majorRadius - 2 * majorRadius * k, 0)) - minorRadius;
}

/** GLSL ES 3.00 source for `sdCappedTorus`. */
export const GLSL_SD_CAPPEDTORUS = `float sdCappedTorus(vec3 p, float majorRadius, float minorRadius, float apertureAngle) {
  vec2 sc = vec2(sin(apertureAngle), cos(apertureAngle));
  vec2 q = vec2(abs(p.x), p.z);
  float k = (sc.y * q.x > sc.x * q.y) ? dot(q, sc) : length(q);
  return sqrt(max(dot(p, p) + majorRadius * majorRadius - 2.0 * majorRadius * k, 0.0)) - minorRadius;
}
`;

export const cappedTorus: SdfDefinition<CappedTorusParams> = {
  id: 'cappedTorus',
  name: "Capped Torus (Open Ring / Arc)",
  description: "Arc of a torus lying in the XZ plane (hole along Y), symmetric about +Z, covering polar angles |theta| <= apertureAngle measured from +Z, with hemispherical end caps. apertureAngle = pi gives the full torus.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathbf{s} = (\\sin\\alpha, \\cos\\alpha),\\ \\mathbf{q} = (|p_x|, p_z),\\ k = \\begin{cases} \\mathbf{q} \\cdot \\mathbf{s} & s_y q_x > s_x q_y \\\\ \\lVert \\mathbf{q} \\rVert & \\text{otherwise} \\end{cases},\\ f(\\mathbf{p}) = \\sqrt{\\mathbf{p} \\cdot \\mathbf{p} + R^2 - 2 R k} - r",
  params: [
    {
      key: 'majorRadius',
      label: "Major radius",
      type: 'float',
      default: 1,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Arc radius R (centre to tube centre-line).",
    },
    {
      key: 'minorRadius',
      label: "Minor radius",
      type: 'float',
      default: 0.2,
      min: 0.01,
      max: 5,
      step: 0.01,
      description: "Tube radius r.",
    },
    {
      key: 'apertureAngle',
      label: "Aperture half-angle",
      type: 'float',
      default: 2,
      min: 0,
      max: 3.14159,
      step: 0.01,
      description: "Half opening angle alpha in radians, measured from +Z in the XZ plane.",
    },
  ],
  constraints: ["0 <= apertureAngle <= pi","minorRadius <= majorRadius"],
  eval: (p, params) => sdCappedTorus(p, params.majorRadius, params.minorRadius, params.apertureAngle),
  glslFunctionName: 'sdCappedTorus',
  glsl: GLSL_SD_CAPPEDTORUS,
};
