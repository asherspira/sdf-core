import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type RoundConeParams = { readonly bottomRadius: number; readonly topRadius: number; readonly height: number };

/** TypeScript twin of the GLSL function `sdRoundCone` (same argument names and order). */
export function sdRoundCone(p: Vec3, bottomRadius: number, topRadius: number, height: number): number {
  const b = (bottomRadius - topRadius) / height;
  const a = Math.sqrt(1 - b * b);
  const qx = length2(p[0], p[2]);
  const qy = p[1] + 0.5 * height;
  const k = -b * qx + a * qy;
  if (k < 0) return length2(qx, qy) - bottomRadius;
  if (k > a * height) return length2(qx, qy - height) - topRadius;
  return a * qx + b * qy - bottomRadius;
}

/** GLSL ES 3.00 source for `sdRoundCone`. */
export const GLSL_SD_ROUNDCONE = `float sdRoundCone(vec3 p, float bottomRadius, float topRadius, float height) {
  float b = (bottomRadius - topRadius) / height;
  float a = sqrt(1.0 - b * b);
  vec2 q = vec2(length(p.xz), p.y + 0.5 * height);
  float k = dot(q, vec2(-b, a));
  if (k < 0.0) return length(q) - bottomRadius;
  if (k > a * height) return length(q - vec2(0.0, height)) - topRadius;
  return dot(q, vec2(a, b)) - bottomRadius;
}
`;

export const roundCone: SdfDefinition<RoundConeParams> = {
  id: 'roundCone',
  name: "Round Cone",
  description: "Convex hull of two spheres on the Y axis: bottomRadius sphere centred at y = -height/2 and topRadius sphere centred at y = +height/2.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "b = \\frac{r_1 - r_2}{h},\\ a = \\sqrt{1 - b^2},\\ \\mathbf{q} = \\big(\\sqrt{p_x^2 + p_z^2},\\ p_y + \\tfrac{h}{2}\\big),\\ k = \\mathbf{q} \\cdot (-b, a),\\ f(\\mathbf{p}) = \\begin{cases} \\lVert \\mathbf{q} \\rVert - r_1 & k < 0 \\\\ \\lVert \\mathbf{q} - (0, h) \\rVert - r_2 & k > a h \\\\ \\mathbf{q} \\cdot (a, b) - r_1 & \\text{otherwise} \\end{cases}",
  params: [
    {
      key: 'bottomRadius',
      label: "Bottom radius",
      type: 'float',
      default: 0.5,
      min: 0,
      max: 10,
      step: 0.01,
      description: "Radius r1 of the bottom sphere.",
    },
    {
      key: 'topRadius',
      label: "Top radius",
      type: 'float',
      default: 0.2,
      min: 0,
      max: 10,
      step: 0.01,
      description: "Radius r2 of the top sphere.",
    },
    {
      key: 'height',
      label: "Height",
      type: 'float',
      default: 1,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Distance h between the two sphere centres.",
    },
  ],
  constraints: ["|bottomRadius - topRadius| < height"],
  eval: (p, params) => sdRoundCone(p, params.bottomRadius, params.topRadius, params.height),
  glslFunctionName: 'sdRoundCone',
  glsl: GLSL_SD_ROUNDCONE,
};
