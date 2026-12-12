import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { length2 } from '../math.js';

export type HemisphereParams = { readonly radius: number };

/** TypeScript twin of the GLSL function `sdHemisphere` (same argument names and order). */
export function sdHemisphere(p: Vec3, radius: number): number {
  const qx = length2(p[0], p[2]);
  const qy = p[1] + 0.5 * radius;
  const s = Math.max(-radius * qx * qx + radius * radius * (radius - 2 * qy), -radius * qy);
  return s < 0 ? length2(qx, qy) - radius : qx < radius ? -qy : length2(qx - radius, qy);
}

/** GLSL ES 3.00 source for `sdHemisphere`. */
export const GLSL_SD_HEMISPHERE = `float sdHemisphere(vec3 p, float radius) {
  vec2 q = vec2(length(p.xz), p.y + 0.5 * radius);
  float s = max(-radius * q.x * q.x + radius * radius * (radius - 2.0 * q.y), -radius * q.y);
  return (s < 0.0) ? length(q) - radius : ((q.x < radius) ? -q.y : length(q - vec2(radius, 0.0)));
}
`;

export const hemisphere: SdfDefinition<HemisphereParams> = {
  id: 'hemisphere',
  name: "Hemisphere",
  description: "Solid upper hemisphere (dome toward +Y), centred on its bounding box: flat base disc at y = -radius/2, top of the dome at y = +radius/2. Equivalent to the exact cut sphere with cutHeight = 0, shifted down by radius/2 so the origin is inside.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathbf{q} = \\big(\\sqrt{p_x^2 + p_z^2},\\ p_y + \\tfrac{r}{2}\\big),\\ s = \\max\\big(-r\\,q_x^2 + r^2 (r - 2 q_y),\\ -r\\,q_y\\big),\\ f(\\mathbf{p}) = \\begin{cases} \\lVert \\mathbf{q} \\rVert - r & s < 0 \\\\ -q_y & q_x < r \\\\ \\lVert \\mathbf{q} - (r, 0) \\rVert & \\text{otherwise} \\end{cases}",
  params: [
    {
      key: 'radius',
      label: "Radius",
      type: 'float',
      default: 1,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Sphere radius r (total height is r).",
    },
  ],
  constraints: [],
  eval: (p, params) => sdHemisphere(p, params.radius),
  glslFunctionName: 'sdHemisphere',
  glsl: GLSL_SD_HEMISPHERE,
};
