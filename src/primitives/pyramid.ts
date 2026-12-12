import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length3, sign } from '../math.js';

export type PyramidParams = { readonly halfWidth: number; readonly height: number };

/** TypeScript twin of the GLSL function `sdPyramid` (same argument names and order). */
export function sdPyramid(p: Vec3, halfWidth: number, height: number): number {
  const s = 2 * halfWidth;
  const h = height / s;
  const rx = p[0] / s;
  const ry = (p[1] + 0.5 * height) / s;
  const rz = p[2] / s;
  if (ry < 0) {
    // Below the base plane the nearest point always lies on the base square.
    return s * length3(Math.max(Math.abs(rx) - 0.5, 0), ry, Math.max(Math.abs(rz) - 0.5, 0));
  }
  const m2 = h * h + 0.25;
  let ux = Math.abs(rx);
  let uz = Math.abs(rz);
  if (uz > ux) {
    const tmp = ux;
    ux = uz;
    uz = tmp;
  }
  ux -= 0.5;
  uz -= 0.5;
  const qx = uz;
  const qy = h * ry - 0.5 * ux;
  const qz = h * ux + 0.5 * ry;
  const a0 = Math.max(-qx, 0);
  const t = clamp((qy - 0.5 * uz) / (m2 + 0.25), 0, 1);
  const a = m2 * (qx + a0) * (qx + a0) + qy * qy;
  const b = m2 * (qx + 0.5 * t) * (qx + 0.5 * t) + (qy - m2 * t) * (qy - m2 * t);
  const d2 = Math.min(qy, -qx * m2 - qy * 0.5) > 0 ? 0 : Math.min(a, b);
  const d = Math.sqrt((d2 + qz * qz) / m2) * sign(Math.max(qz, -ry));
  return s * (d < 0 ? Math.max(d, -ry) : d);
}

/** GLSL ES 3.00 source for `sdPyramid`. */
export const GLSL_SD_PYRAMID = `float sdPyramid(vec3 p, float halfWidth, float height) {
  float s = 2.0 * halfWidth;
  float h = height / s;
  vec3 r = vec3(p.x, p.y + 0.5 * height, p.z) / s;
  if (r.y < 0.0) {
    // Below the base plane the nearest point always lies on the base square.
    return s * length(vec3(max(abs(r.x) - 0.5, 0.0), r.y, max(abs(r.z) - 0.5, 0.0)));
  }
  float m2 = h * h + 0.25;
  vec2 u = abs(r.xz);
  u = (u.y > u.x) ? u.yx : u;
  u -= 0.5;
  vec3 q = vec3(u.y, h * r.y - 0.5 * u.x, h * u.x + 0.5 * r.y);
  float a0 = max(-q.x, 0.0);
  float t = clamp((q.y - 0.5 * u.y) / (m2 + 0.25), 0.0, 1.0);
  float a = m2 * (q.x + a0) * (q.x + a0) + q.y * q.y;
  float b = m2 * (q.x + 0.5 * t) * (q.x + 0.5 * t) + (q.y - m2 * t) * (q.y - m2 * t);
  float d2 = (min(q.y, -q.x * m2 - q.y * 0.5) > 0.0) ? 0.0 : min(a, b);
  float d = sqrt((d2 + q.z * q.z) / m2) * sign(max(q.z, -r.y));
  return s * ((d < 0.0) ? max(d, -r.y) : d);
}
`;

export const pyramid: SdfDefinition<PyramidParams> = {
  id: 'pyramid',
  name: "Square Pyramid",
  description: "Square pyramid along Y, centred on its bounding box: square base |x|,|z| <= halfWidth at y = -height/2, apex at (0, +height/2, 0). Based on Inigo Quilez's sdPyramid, uniformly scaled, with two corrections that make it exact everywhere: below the base plane the distance is taken to the base square, and inside the distance to the base plane is included.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "s = 2w,\\ h = \\tfrac{H}{s},\\ \\mathbf{r} = \\tfrac{1}{s}\\big(p_x,\\ p_y + \\tfrac{H}{2},\\ p_z\\big),\\ m^2 = h^2 + \\tfrac{1}{4},\\ (u, v) = \\operatorname{sort}_{\\downarrow}(|r_x|, |r_z|) - \\tfrac{1}{2},\\ \\mathbf{q} = \\big(v,\\ h r_y - \\tfrac{u}{2},\\ h u + \\tfrac{r_y}{2}\\big),\\ d = \\operatorname{sgn}\\big(\\max(q_z, -r_y)\\big) \\sqrt{\\frac{d_2 + q_z^2}{m^2}},\\ f(\\mathbf{p}) = s \\cdot \\begin{cases} \\max(d, -r_y) & d < 0 \\\\ d & d \\ge 0 \\end{cases}",
  params: [
    {
      key: 'halfWidth',
      label: "Base half width",
      type: 'float',
      default: 0.5,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half side w of the square base.",
    },
    {
      key: 'height',
      label: "Height",
      type: 'float',
      default: 1,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Base-to-apex height H.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdPyramid(p, params.halfWidth, params.height),
  glslFunctionName: 'sdPyramid',
  glsl: GLSL_SD_PYRAMID,
};
