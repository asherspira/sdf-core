import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length2, mod } from '../math.js';

export type SpurGearParams = {
  readonly rootRadius: number;
  readonly tipRadius: number;
  readonly boreRadius: number;
  readonly teeth: number;
  readonly toothHalfAngleBase: number;
  readonly toothHalfAngleTip: number;
  readonly halfHeight: number;
};

/** Unsigned distance from p to the segment a-b. Mirrors GLSL sdSpurGearSeg. */
function sdSpurGearSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / (abx * abx + aby * aby), 0, 1);
  return length2(px - (ax + abx * t), py - (ay + aby * t));
}

/** Unsigned distance from q to the circular arc of the given radius between ang0 and ang1. Mirrors GLSL sdSpurGearArc. */
function sdSpurGearArc(qx: number, qy: number, radius: number, ang0: number, ang1: number): number {
  const rho = length2(qx, qy);
  const theta = rho > 0 ? Math.atan2(qy, qx) : 0;
  const a = clamp(theta, ang0, ang1);
  return length2(qx - radius * Math.cos(a), qy - radius * Math.sin(a));
}

/** TypeScript twin of the GLSL function `sdSpurGear` (same argument names and order). */
export function sdSpurGear(
  p: Vec3,
  rootRadius: number,
  tipRadius: number,
  boreRadius: number,
  teeth: number,
  toothHalfAngleBase: number,
  toothHalfAngleTip: number,
  halfHeight: number,
): number {
  const n = Math.floor(teeth + 0.5);
  const rho = length2(p[0], p[2]);
  const ang = rho > 0 ? Math.atan2(p[0], p[2]) : 0;
  const period = (2 * Math.PI) / n;
  const wrapped = mod(ang, period);
  const theta = Math.min(wrapped, period - wrapped);
  const qx = rho * Math.cos(theta);
  const qy = rho * Math.sin(theta);
  const ax = tipRadius * Math.cos(toothHalfAngleTip);
  const ay = tipRadius * Math.sin(toothHalfAngleTip);
  const bx = rootRadius * Math.cos(toothHalfAngleBase);
  const by = rootRadius * Math.sin(toothHalfAngleBase);
  const dTip = sdSpurGearArc(qx, qy, tipRadius, 0, toothHalfAngleTip);
  const dFlank = sdSpurGearSeg(qx, qy, ax, ay, bx, by);
  const dRoot = sdSpurGearArc(qx, qy, rootRadius, toothHalfAngleBase, Math.PI / n);
  const dMin = Math.min(dTip, dFlank, dRoot);
  let insideOuter: boolean;
  if (theta <= toothHalfAngleTip) insideOuter = rho <= tipRadius;
  else if (theta >= toothHalfAngleBase) insideOuter = rho <= rootRadius;
  else insideOuter = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax) >= 0;
  const dOuter = insideOuter ? -dMin : dMin;
  const d2 = boreRadius > 0 ? Math.max(dOuter, boreRadius - rho) : dOuter;
  const dy = Math.abs(p[1]) - halfHeight;
  return Math.min(Math.max(d2, dy), 0) + length2(Math.max(d2, 0), Math.max(dy, 0));
}

/** GLSL ES 3.00 source for `sdSpurGear`. */
export const GLSL_SD_SPURGEAR = `float sdSpurGearSeg(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(p - (a + ab * t));
}

float sdSpurGearArc(vec2 q, float radius, float ang0, float ang1) {
  float rho = length(q);
  float theta = (rho > 0.0) ? atan(q.y, q.x) : 0.0;
  float a = clamp(theta, ang0, ang1);
  return length(q - radius * vec2(cos(a), sin(a)));
}

float sdSpurGear(vec3 p, float rootRadius, float tipRadius, float boreRadius, float teeth, float toothHalfAngleBase, float toothHalfAngleTip, float halfHeight) {
  float n = floor(teeth + 0.5);
  float rho = length(p.xz);
  float ang = (rho > 0.0) ? atan(p.x, p.z) : 0.0;
  float period = 6.283185307179586 / n;
  float wrapped = mod(ang, period);
  float theta = min(wrapped, period - wrapped);
  vec2 q = vec2(rho * cos(theta), rho * sin(theta));
  vec2 A = tipRadius * vec2(cos(toothHalfAngleTip), sin(toothHalfAngleTip));
  vec2 B = rootRadius * vec2(cos(toothHalfAngleBase), sin(toothHalfAngleBase));
  float dTip = sdSpurGearArc(q, tipRadius, 0.0, toothHalfAngleTip);
  float dFlank = sdSpurGearSeg(q, A, B);
  float dRoot = sdSpurGearArc(q, rootRadius, toothHalfAngleBase, 3.141592653589793 / n);
  float dMin = min(dTip, min(dFlank, dRoot));
  bool insideOuter;
  if (theta <= toothHalfAngleTip) insideOuter = rho <= tipRadius;
  else if (theta >= toothHalfAngleBase) insideOuter = rho <= rootRadius;
  else insideOuter = (B.x - A.x) * (q.y - A.y) - (B.y - A.y) * (q.x - A.x) >= 0.0;
  float dOuter = insideOuter ? -dMin : dMin;
  float d2 = (boreRadius > 0.0) ? max(dOuter, boreRadius - rho) : dOuter;
  vec2 w = vec2(d2, abs(p.y) - halfHeight);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0));
}
`;

export const spurGear: SdfDefinition<SpurGearParams> = {
  id: 'spurGear',
  name: "Spur Gear",
  description: "Planar N-tooth spur gear in the XZ plane, tooth centres along +Z and every 2π/N, extruded along Y. Each tooth has a circular tip arc, straight flanks, and a circular root arc. teeth is rounded to the nearest integer. boreRadius = 0 is a solid hub (the origin is inside the material); boreRadius > 0 opens a through-hole, and the origin then lies in the bore rather than in the material. Exact because the profile distance is taken in one mirror wedge and the bore circle is disjoint from the outer contour.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "\\theta' \\in [0, \\pi/N],\\ d_{\\mathrm{outer}} = \\operatorname{sgn}_{\\mathrm{out}} \\min(d_{\\mathrm{tip}}, d_{\\mathrm{flank}}, d_{\\mathrm{root}}),\\ d_2 = \\begin{cases} \\max(d_{\\mathrm{outer}}, r_b - \\rho) & r_b > 0 \\\\ d_{\\mathrm{outer}} & r_b = 0 \\end{cases},\\ d_y = |p_y| - h,\\ f(\\mathbf{p}) = \\min\\big(\\max(d_2, d_y), 0\\big) + \\lVert \\max((d_2, d_y), \\mathbf{0}) \\rVert",
  params: [
    {
      key: 'rootRadius',
      label: "Root radius",
      type: 'float',
      default: 0.7,
      min: 0.05,
      max: 10,
      step: 0.01,
      description: "Radius of the root circle between teeth.",
    },
    {
      key: 'tipRadius',
      label: "Tip radius",
      type: 'float',
      default: 1,
      min: 0.06,
      max: 10,
      step: 0.01,
      description: "Radius of the outer tooth-tip circle.",
    },
    {
      key: 'boreRadius',
      label: "Bore radius",
      type: 'float',
      default: 0.28,
      min: 0,
      max: 9.9,
      step: 0.01,
      description: "Central through-hole radius. 0 keeps a solid hub.",
    },
    {
      key: 'teeth',
      label: "Teeth",
      type: 'float',
      default: 10,
      min: 3,
      max: 64,
      step: 1,
      description: "Tooth count N, rounded to the nearest integer.",
    },
    {
      key: 'toothHalfAngleBase',
      label: "Base half angle",
      type: 'float',
      default: 0.17,
      min: 0.01,
      max: 1.5,
      step: 0.01,
      description: "Half angular width, in radians, of a tooth where it meets the root circle.",
    },
    {
      key: 'toothHalfAngleTip',
      label: "Tip half angle",
      type: 'float',
      default: 0.09,
      min: 0.005,
      max: 1.5,
      step: 0.01,
      description: "Half angular width, in radians, of a tooth at the tip circle.",
    },
    {
      key: 'halfHeight',
      label: "Half height",
      type: 'float',
      default: 0.26,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Half height h along Y.",
    },
  ],
  constraints: ["0 <= boreRadius < rootRadius < tipRadius", "teeth >= 3 (integer)", "0 < toothHalfAngleTip <= toothHalfAngleBase < pi / teeth"],
  eval: (p, params) => sdSpurGear(p, params.rootRadius, params.tipRadius, params.boreRadius, params.teeth, params.toothHalfAngleBase, params.toothHalfAngleTip, params.halfHeight),
  glslFunctionName: 'sdSpurGear',
  glsl: GLSL_SD_SPURGEAR,
};
