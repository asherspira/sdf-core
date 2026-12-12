import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length2, sign } from '../math.js';

export type HexPrismParams = { readonly inradius: number; readonly halfHeight: number };

/** TypeScript twin of the GLSL function `sdHexPrism` (same argument names and order). */
export function sdHexPrism(p: Vec3, inradius: number, halfHeight: number): number {
  const kx = -0.8660254037844386;
  const ky = 0.5;
  const kz = 0.5773502691896258;
  let qx = Math.abs(p[0]);
  let qy = Math.abs(p[2]);
  const f = 2 * Math.min(kx * qx + ky * qy, 0);
  qx -= f * kx;
  qy -= f * ky;
  const dx = length2(qx - clamp(qx, -kz * inradius, kz * inradius), qy - inradius) * sign(qy - inradius);
  const dy = Math.abs(p[1]) - halfHeight;
  return Math.min(Math.max(dx, dy), 0) + length2(Math.max(dx, 0), Math.max(dy, 0));
}

/** GLSL ES 3.00 source for `sdHexPrism`. */
export const GLSL_SD_HEXPRISM = `float sdHexPrism(vec3 p, float inradius, float halfHeight) {
  const vec3 k = vec3(-0.8660254037844386, 0.5, 0.5773502691896258);
  vec2 q = abs(p.xz);
  q -= 2.0 * min(dot(k.xy, q), 0.0) * k.xy;
  vec2 d = vec2(length(q - vec2(clamp(q.x, -k.z * inradius, k.z * inradius), inradius)) * sign(q.y - inradius), abs(p.y) - halfHeight);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
`;

export const hexPrism: SdfDefinition<HexPrismParams> = {
  id: 'hexPrism',
  name: "Hexagonal Prism",
  description: "Regular hexagonal prism with its axis along Y. The hexagon lies in the XZ plane with flat sides facing +-Z and vertices on the X axis.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathbf{k} = \\big(-\\tfrac{\\sqrt{3}}{2}, \\tfrac{1}{2}\\big),\\ \\mathbf{q} = (|p_x|, |p_z|),\\ \\mathbf{q} \\leftarrow \\mathbf{q} - 2 \\min(\\mathbf{k} \\cdot \\mathbf{q}, 0)\\, \\mathbf{k},\\ d_x = \\Big\\lVert \\mathbf{q} - \\big(\\operatorname{clamp}(q_x, -\\tfrac{a}{\\sqrt{3}}, \\tfrac{a}{\\sqrt{3}}),\\ a\\big) \\Big\\rVert \\operatorname{sgn}(q_y - a),\\ d_y = |p_y| - h,\\ f(\\mathbf{p}) = \\min\\big(\\max(d_x, d_y), 0\\big) + \\lVert \\max(\\mathbf{d}, \\mathbf{0}) \\rVert",
  params: [
    {
      key: 'inradius',
      label: "Inradius",
      type: 'float',
      default: 0.5,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Apothem a: centre-to-side distance of the hexagon.",
    },
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.7,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half height h along Y.",
    },
  ],
  constraints: [],
  eval: (p, params) => sdHexPrism(p, params.inradius, params.halfHeight),
  glslFunctionName: 'sdHexPrism',
  glsl: GLSL_SD_HEXPRISM,
};
