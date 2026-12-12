import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length3 } from '../math.js';

export type OctahedronParams = { readonly size: number };

/** TypeScript twin of the GLSL function `sdOctahedron` (same argument names and order). */
export function sdOctahedron(p: Vec3, size: number): number {
  const ax = Math.abs(p[0]);
  const ay = Math.abs(p[1]);
  const az = Math.abs(p[2]);
  const m = ax + ay + az - size;
  let qx: number;
  let qy: number;
  let qz: number;
  if (3 * ax < m) { qx = ax; qy = ay; qz = az; }
  else if (3 * ay < m) { qx = ay; qy = az; qz = ax; }
  else if (3 * az < m) { qx = az; qy = ax; qz = ay; }
  else return m * 0.5773502691896258;
  const k = clamp(0.5 * (qz - qy + size), 0, size);
  return length3(qx, qy - size + k, qz - k);
}

/** GLSL ES 3.00 source for `sdOctahedron`. */
export const GLSL_SD_OCTAHEDRON = `float sdOctahedron(vec3 p, float size) {
  vec3 a = abs(p);
  float m = a.x + a.y + a.z - size;
  vec3 q;
  if (3.0 * a.x < m) q = a.xyz;
  else if (3.0 * a.y < m) q = a.yzx;
  else if (3.0 * a.z < m) q = a.zxy;
  else return m * 0.5773502691896258;
  float k = clamp(0.5 * (q.z - q.y + size), 0.0, size);
  return length(vec3(q.x, q.y - size + k, q.z - k));
}
`;

export const octahedron: SdfDefinition<OctahedronParams> = {
  id: 'octahedron',
  name: "Octahedron",
  description: "Regular octahedron with vertices at (+-size,0,0), (0,+-size,0), (0,0,+-size).",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'isotropic',
  formulaLatex: "\\mathbf{a} = |\\mathbf{p}|,\\ m = a_x + a_y + a_z - s,\\ f(\\mathbf{p}) = \\begin{cases} \\lVert (q_x,\\ q_y - s + k,\\ q_z - k) \\rVert & \\exists\\, \\mathbf{q} \\in \\{a_{xyz}, a_{yzx}, a_{zxy}\\}: 3q_x < m \\\\ \\dfrac{m}{\\sqrt{3}} & \\text{otherwise} \\end{cases},\\ k = \\operatorname{clamp}\\!\\big(\\tfrac{1}{2}(q_z - q_y + s), 0, s\\big)",
  params: [
    {
      key: 'size',
      label: "Size",
      type: 'float',
      default: 1,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Centre-to-vertex distance s.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdOctahedron(p, params.size),
  glslFunctionName: 'sdOctahedron',
  glsl: GLSL_SD_OCTAHEDRON,
};
