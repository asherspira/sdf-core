import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type CutSphereParams = { readonly radius: number; readonly cutHeight: number };

/** TypeScript twin of the GLSL function `sdCutSphere` (same argument names and order). */
export function sdCutSphere(p: Vec3, radius: number, cutHeight: number): number {
  const w = Math.sqrt(radius * radius - cutHeight * cutHeight);
  const qx = length2(p[0], p[2]);
  const qy = p[1];
  const s = Math.max((cutHeight - radius) * qx * qx + w * w * (cutHeight + radius - 2 * qy), cutHeight * qx - w * qy);
  return s < 0 ? length2(qx, qy) - radius : qx < w ? cutHeight - qy : length2(qx - w, qy - cutHeight);
}

/** GLSL ES 3.00 source for `sdCutSphere`. */
export const GLSL_SD_CUTSPHERE = `float sdCutSphere(vec3 p, float radius, float cutHeight) {
  float w = sqrt(radius * radius - cutHeight * cutHeight);
  vec2 q = vec2(length(p.xz), p.y);
  float s = max((cutHeight - radius) * q.x * q.x + w * w * (cutHeight + radius - 2.0 * q.y), cutHeight * q.x - w * q.y);
  return (s < 0.0) ? length(q) - radius : ((q.x < w) ? cutHeight - q.y : length(q - vec2(w, cutHeight)));
}
`;

export const cutSphere: SdfDefinition<CutSphereParams> = {
  id: 'cutSphere',
  name: "Cut Sphere",
  description: "Sphere (centre at the origin) cut by the plane y = cutHeight, keeping the part with y >= cutHeight (a dome / spherical cap). The origin is inside when cutHeight < 0.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "w = \\sqrt{r^2 - h^2},\\ \\mathbf{q} = \\big(\\sqrt{p_x^2 + p_z^2},\\ p_y\\big),\\ s = \\max\\big((h - r) q_x^2 + w^2 (h + r - 2 q_y),\\ h q_x - w q_y\\big),\\ f(\\mathbf{p}) = \\begin{cases} \\lVert \\mathbf{q} \\rVert - r & s < 0 \\\\ h - q_y & q_x < w \\\\ \\lVert \\mathbf{q} - (w, h) \\rVert & \\text{otherwise} \\end{cases}",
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
    {
      key: 'cutHeight',
      label: "Cut height",
      type: 'float',
      default: -0.4,
      min: -10,
      max: 10,
      step: 0.01,
      description: "Height h of the cutting plane; the part y >= h is kept.",
    },
  ],
  constraints: ["-radius < cutHeight < radius"],
  eval: (p, params) => sdCutSphere(p, params.radius, params.cutHeight),
  glslFunctionName: 'sdCutSphere',
  glsl: GLSL_SD_CUTSPHERE,
};
