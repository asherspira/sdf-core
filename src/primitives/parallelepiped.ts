import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length3 } from '../math.js';

export type ParallelepipedParams = { readonly halfExtents: Vec3; readonly shearX: number; readonly shearZ: number };

type V3 = readonly [number, number, number];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalize = (a: V3): V3 => {
  const l = length3(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Distance from r to the segment {t * dir : t in [-1, 1]}. Mirrors GLSL sdParallelepipedSegment. */
function sdParallelepipedSegment(r: V3, dir: V3): number {
  const t = clamp(dot(r, dir) / dot(dir, dir), -1, 1);
  return length3(r[0] - dir[0] * t, r[1] - dir[1] * t, r[2] - dir[2] * t);
}

/** Unsigned distance from r to the parallelogram {a*u + b*v : |a|,|b| <= 1}. Mirrors GLSL sdParallelepipedFace. */
function sdParallelepipedFace(r: V3, u: V3, v: V3): number {
  const uu = dot(u, u);
  const uv = dot(u, v);
  const vv = dot(v, v);
  const ru = dot(r, u);
  const rv = dot(r, v);
  const det = uu * vv - uv * uv;
  const a = (ru * vv - rv * uv) / det;
  const b = (rv * uu - ru * uv) / det;
  if (Math.abs(a) <= 1 && Math.abs(b) <= 1) {
    return Math.abs(dot(r, normalize(cross(u, v))));
  }
  let d = sdParallelepipedSegment(sub(r, v), u);
  d = Math.min(d, sdParallelepipedSegment(add(r, v), u));
  d = Math.min(d, sdParallelepipedSegment(sub(r, u), v));
  d = Math.min(d, sdParallelepipedSegment(add(r, u), v));
  return d;
}

/** TypeScript twin of the GLSL function `sdParallelepiped` (same argument names and order). */
export function sdParallelepiped(p: Vec3, halfExtents: Vec3, shearX: number, shearZ: number): number {
  const e0: V3 = [halfExtents[0], 0, 0];
  const e1: V3 = [shearX * halfExtents[1], halfExtents[1], shearZ * halfExtents[1]];
  const e2: V3 = [0, 0, halfExtents[2]];
  let d = sdParallelepipedFace(sub(p, e0), e1, e2);
  d = Math.min(d, sdParallelepipedFace(add(p, e0), e1, e2));
  d = Math.min(d, sdParallelepipedFace(sub(p, e1), e2, e0));
  d = Math.min(d, sdParallelepipedFace(add(p, e1), e2, e0));
  d = Math.min(d, sdParallelepipedFace(sub(p, e2), e0, e1));
  d = Math.min(d, sdParallelepipedFace(add(p, e2), e0, e1));
  const n0 = normalize(cross(e1, e2));
  const n1 = normalize(cross(e2, e0));
  const n2 = normalize(cross(e0, e1));
  const s = Math.max(
    Math.abs(dot(p, n0)) - Math.abs(dot(e0, n0)),
    Math.max(Math.abs(dot(p, n1)) - Math.abs(dot(e1, n1)), Math.abs(dot(p, n2)) - Math.abs(dot(e2, n2))),
  );
  return s > 0 ? d : -d;
}

/** GLSL ES 3.00 source for `sdParallelepiped`. */
export const GLSL_SD_PARALLELEPIPED = `float sdParallelepipedSegment(vec3 r, vec3 dir) {
  float t = clamp(dot(r, dir) / dot(dir, dir), -1.0, 1.0);
  return length(r - dir * t);
}

float sdParallelepipedFace(vec3 r, vec3 u, vec3 v) {
  float uu = dot(u, u);
  float uv = dot(u, v);
  float vv = dot(v, v);
  float ru = dot(r, u);
  float rv = dot(r, v);
  float det = uu * vv - uv * uv;
  float a = (ru * vv - rv * uv) / det;
  float b = (rv * uu - ru * uv) / det;
  if (abs(a) <= 1.0 && abs(b) <= 1.0) {
    return abs(dot(r, normalize(cross(u, v))));
  }
  float d = sdParallelepipedSegment(r - v, u);
  d = min(d, sdParallelepipedSegment(r + v, u));
  d = min(d, sdParallelepipedSegment(r - u, v));
  d = min(d, sdParallelepipedSegment(r + u, v));
  return d;
}

float sdParallelepiped(vec3 p, vec3 halfExtents, float shearX, float shearZ) {
  vec3 e0 = vec3(halfExtents.x, 0.0, 0.0);
  vec3 e1 = vec3(shearX * halfExtents.y, halfExtents.y, shearZ * halfExtents.y);
  vec3 e2 = vec3(0.0, 0.0, halfExtents.z);
  float d = sdParallelepipedFace(p - e0, e1, e2);
  d = min(d, sdParallelepipedFace(p + e0, e1, e2));
  d = min(d, sdParallelepipedFace(p - e1, e2, e0));
  d = min(d, sdParallelepipedFace(p + e1, e2, e0));
  d = min(d, sdParallelepipedFace(p - e2, e0, e1));
  d = min(d, sdParallelepipedFace(p + e2, e0, e1));
  vec3 n0 = normalize(cross(e1, e2));
  vec3 n1 = normalize(cross(e2, e0));
  vec3 n2 = normalize(cross(e0, e1));
  float s = max(
    abs(dot(p, n0)) - abs(dot(e0, n0)),
    max(abs(dot(p, n1)) - abs(dot(e1, n1)), abs(dot(p, n2)) - abs(dot(e2, n2))));
  return (s > 0.0) ? d : -d;
}
`;

export const parallelepiped: SdfDefinition<ParallelepipedParams> = {
  id: 'parallelepiped',
  name: "Parallelepiped",
  description: "Exact oblique parallelepiped centred at the origin with an axis-aligned base: edge half-vectors e0 = (bx,0,0), e1 = (shearX*by, by, shearZ*by), e2 = (0,0,bz). Distance is the exact distance to the 6 parallelogram faces (incl. 12 edges / 8 vertices), signed by the 3 slab tests. shearX = shearZ = 0 reduces to the box.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\mathcal{P} = \\{u\\,\\mathbf{e}_0 + v\\,\\mathbf{e}_1 + w\\,\\mathbf{e}_2 : |u|,|v|,|w| \\le 1\\},\\ \\mathbf{e}_0 = (b_x, 0, 0),\\ \\mathbf{e}_1 = (\\sigma_x b_y,\\ b_y,\\ \\sigma_z b_y),\\ \\mathbf{e}_2 = (0, 0, b_z),\\ f(\\mathbf{p}) = \\operatorname{sgn}\\!\\Big(\\max_i \\big(|\\mathbf{p} \\cdot \\hat{\\mathbf{n}}_i| - |\\mathbf{e}_i \\cdot \\hat{\\mathbf{n}}_i|\\big)\\Big) \\min_{F \\subset \\partial\\mathcal{P}} \\operatorname{dist}(\\mathbf{p}, F),\\ \\hat{\\mathbf{n}}_i = \\frac{\\mathbf{e}_j \\times \\mathbf{e}_k}{\\lVert \\mathbf{e}_j \\times \\mathbf{e}_k \\rVert}",
  params: [
    {
      key: 'halfExtents',
      label: "Half extents",
      type: 'vec3',
      default: [0.8, 0.6, 0.5],
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Base half width bx, half height by and base half depth bz.",
    },
    {
      key: 'shearX',
      label: "Shear X",
      type: 'float',
      default: 0.5,
      min: -3,
      max: 3,
      step: 0.01,
      description: "X offset of the top face per unit of height (lean along X).",
    },
    {
      key: 'shearZ',
      label: "Shear Z",
      type: 'float',
      default: 0.25,
      min: -3,
      max: 3,
      step: 0.01,
      description: "Z offset of the top face per unit of height (lean along Z).",
    },
  ],
  constraints: [],
  eval: (p, params) => sdParallelepiped(p, params.halfExtents, params.shearX, params.shearZ),
  glslFunctionName: 'sdParallelepiped',
  glsl: GLSL_SD_PARALLELEPIPED,
};
