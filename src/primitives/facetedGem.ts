import { SDF_COORDINATE_SYSTEM } from '../types.js';
import type { SdfDefinition, Vec3 } from '../types.js';
import { clamp, length2, length3, mod } from '../math.js';

export type FacetedGemParams = {
  readonly girdleRadius: number;
  readonly tableRadius: number;
  readonly crownHeight: number;
  readonly pavilionDepth: number;
  readonly facets: number;
};

type V3 = readonly [number, number, number];

/** Unsigned distance from p to the segment a-b. Mirrors GLSL sdFacetedGemSeg. */
function sdFacetedGemSeg(p: V3, a: V3, b: V3): number {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const t = clamp(((p[0] - a[0]) * abx + (p[1] - a[1]) * aby + (p[2] - a[2]) * abz) / (abx * abx + aby * aby + abz * abz), 0, 1);
  return length3(p[0] - (a[0] + abx * t), p[1] - (a[1] + aby * t), p[2] - (a[2] + abz * t));
}

/** Unsigned distance from p to the triangle (a, b, c). Mirrors GLSL sdFacetedGemTri. */
function sdFacetedGemTri(p: V3, a: V3, b: V3, c: V3): number {
  const bax = b[0] - a[0];
  const bay = b[1] - a[1];
  const baz = b[2] - a[2];
  const cax = c[0] - a[0];
  const cay = c[1] - a[1];
  const caz = c[2] - a[2];
  const nx = bay * caz - baz * cay;
  const ny = baz * cax - bax * caz;
  const nz = bax * cay - bay * cax;
  const nl = length3(nx, ny, nz);
  const dn = ((p[0] - a[0]) * nx + (p[1] - a[1]) * ny + (p[2] - a[2]) * nz) / nl;
  const prx = p[0] - (nx / nl) * dn;
  const pry = p[1] - (ny / nl) * dn;
  const prz = p[2] - (nz / nl) * dn;
  const v2x = prx - a[0];
  const v2y = pry - a[1];
  const v2z = prz - a[2];
  const d00 = bax * bax + bay * bay + baz * baz;
  const d01 = bax * cax + bay * cay + baz * caz;
  const d11 = cax * cax + cay * cay + caz * caz;
  const d20 = v2x * bax + v2y * bay + v2z * baz;
  const d21 = v2x * cax + v2y * cay + v2z * caz;
  const den = d00 * d11 - d01 * d01;
  const bu = (d11 * d20 - d01 * d21) / den;
  const bw = (d00 * d21 - d01 * d20) / den;
  if (bu >= 0 && bw >= 0 && bu + bw <= 1) return Math.abs(dn);
  return Math.min(sdFacetedGemSeg(p, a, b), sdFacetedGemSeg(p, b, c), sdFacetedGemSeg(p, c, a));
}

/** TypeScript twin of the GLSL function `sdFacetedGem` (same argument names and order). */
export function sdFacetedGem(p: Vec3, girdleRadius: number, tableRadius: number, crownHeight: number, pavilionDepth: number, facets: number): number {
  const n = Math.floor(facets + 0.5);
  const halfSector = Math.PI / n;
  const period = 2 * halfSector;
  const rho = length2(p[0], p[2]);
  const ang = rho > 0 ? Math.atan2(p[0], p[2]) : 0;
  const wrapped = mod(ang, period);
  const theta = Math.min(wrapped, period - wrapped);
  const u = rho * Math.cos(theta);
  const v = rho * Math.sin(theta);
  const py = p[1];
  const height = crownHeight + pavilionDepth;
  const yTop = 0.5 * height;
  const yGirdle = yTop - crownHeight;
  const yCulet = -0.5 * height;
  const t = Math.tan(halfSector);
  const rt = tableRadius;
  const rg = girdleRadius;
  const q: V3 = [u, py, v];
  const tableA: V3 = [0, yTop, 0];
  const tableB: V3 = [rt, yTop, 0];
  const tableC: V3 = [rt, yTop, rt * t];
  const girdleB: V3 = [rg, yGirdle, 0];
  const girdleC: V3 = [rg, yGirdle, rg * t];
  let d = sdFacetedGemTri(q, tableA, tableB, tableC);
  d = Math.min(d, sdFacetedGemTri(q, tableB, girdleB, girdleC));
  d = Math.min(d, sdFacetedGemTri(q, tableB, girdleC, tableC));
  d = Math.min(d, sdFacetedGemTri(q, [0, yCulet, 0], girdleB, girdleC));
  const dyP = yGirdle - yCulet;
  const dPavilion = (u * dyP - (py - yCulet) * rg) / length3(dyP, rg, 0);
  const dxC = rg - rt;
  const dyC = yTop - yGirdle;
  const dCrown = ((u - rt) * dyC + (py - yTop) * dxC) / length3(dxC, dyC, 0);
  const dTable = py - yTop;
  const inside = dTable <= 0 && dCrown <= 0 && dPavilion <= 0;
  return inside ? -d : d;
}

/** GLSL ES 3.00 source for `sdFacetedGem`. */
export const GLSL_SD_FACETEDGEM = `float sdFacetedGemSeg(vec3 p, vec3 a, vec3 b) {
  vec3 ab = b - a;
  float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(p - (a + ab * t));
}

float sdFacetedGemTri(vec3 p, vec3 a, vec3 b, vec3 c) {
  vec3 ba = b - a;
  vec3 ca = c - a;
  vec3 nrm = cross(ba, ca);
  float nl = length(nrm);
  float dn = dot(p - a, nrm) / nl;
  vec3 pr = p - nrm * (dn / nl);
  vec3 v2 = pr - a;
  float d00 = dot(ba, ba);
  float d01 = dot(ba, ca);
  float d11 = dot(ca, ca);
  float d20 = dot(v2, ba);
  float d21 = dot(v2, ca);
  float den = d00 * d11 - d01 * d01;
  float bu = (d11 * d20 - d01 * d21) / den;
  float bw = (d00 * d21 - d01 * d20) / den;
  if (bu >= 0.0 && bw >= 0.0 && bu + bw <= 1.0) return abs(dn);
  return min(sdFacetedGemSeg(p, a, b), min(sdFacetedGemSeg(p, b, c), sdFacetedGemSeg(p, c, a)));
}

float sdFacetedGem(vec3 p, float girdleRadius, float tableRadius, float crownHeight, float pavilionDepth, float facets) {
  float n = floor(facets + 0.5);
  float halfSector = 3.141592653589793 / n;
  float period = 2.0 * halfSector;
  float rho = length(p.xz);
  float ang = (rho > 0.0) ? atan(p.x, p.z) : 0.0;
  float wrapped = mod(ang, period);
  float theta = min(wrapped, period - wrapped);
  float u = rho * cos(theta);
  float vv = rho * sin(theta);
  float py = p.y;
  float height = crownHeight + pavilionDepth;
  float yTop = 0.5 * height;
  float yGirdle = yTop - crownHeight;
  float yCulet = -0.5 * height;
  float t = tan(halfSector);
  vec3 q = vec3(u, py, vv);
  vec3 tableB = vec3(tableRadius, yTop, 0.0);
  vec3 tableC = vec3(tableRadius, yTop, tableRadius * t);
  vec3 girdleB = vec3(girdleRadius, yGirdle, 0.0);
  vec3 girdleC = vec3(girdleRadius, yGirdle, girdleRadius * t);
  float d = sdFacetedGemTri(q, vec3(0.0, yTop, 0.0), tableB, tableC);
  d = min(d, sdFacetedGemTri(q, tableB, girdleB, girdleC));
  d = min(d, sdFacetedGemTri(q, tableB, girdleC, tableC));
  d = min(d, sdFacetedGemTri(q, vec3(0.0, yCulet, 0.0), girdleB, girdleC));
  float dyP = yGirdle - yCulet;
  float dPavilion = (u * dyP - (py - yCulet) * girdleRadius) / length(vec2(dyP, girdleRadius));
  float dxC = girdleRadius - tableRadius;
  float dyC = yTop - yGirdle;
  float dCrown = ((u - tableRadius) * dyC + (py - yTop) * dxC) / length(vec2(dxC, dyC));
  float dTable = py - yTop;
  bool inside = dTable <= 0.0 && dCrown <= 0.0 && dPavilion <= 0.0;
  return inside ? -d : d;
}
`;

export const facetedGem: SdfDefinition<FacetedGemParams> = {
  id: 'facetedGem',
  name: "Faceted Gem",
  description: "Regular N-sided brilliant cut centred on its Y bounding box: flat table at y = +H/2, girdle at y = H/2 - crownHeight, culet at y = -H/2, with H = crownHeight + pavilionDepth. girdleRadius and tableRadius are inradii (a flat faces +Z). facets is rounded to the nearest integer N >= 3. Exact distance is the distance to the table, crown and pavilion polygons inside one mirror wedge of the 2N-fold symmetry, signed by the three inward half-spaces.",
  coordinateSystem: SDF_COORDINATE_SYSTEM,
  isExact: true,
  canonicalAxis: 'Y',
  formulaLatex: "H = h_c + h_p,\\ y_{\\mathrm{top}} = H/2,\\ y_{\\mathrm{g}} = H/2 - h_c,\\ y_{\\mathrm{c}} = -H/2,\\ f(\\mathbf{p}) = \\operatorname{sgn}_{\\mathrm{in}} \\min_{T} \\operatorname{dist}(\\mathbf{q}, T),\\ \\mathbf{q} = (\\rho \\cos \\theta',\\ p_y,\\ \\rho \\sin \\theta'),\\ \\theta' \\in [0, \\pi/N],\\ \\mathrm{in} \\iff d_{\\mathrm{table}} \\le 0 \\wedge d_{\\mathrm{crown}} \\le 0 \\wedge d_{\\mathrm{pavilion}} \\le 0",
  params: [
    {
      key: 'girdleRadius',
      label: "Girdle radius",
      type: 'float',
      default: 0.9,
      min: 0.05,
      max: 10,
      step: 0.01,
      description: "Inradius of the N-sided girdle polygon.",
    },
    {
      key: 'tableRadius',
      label: "Table radius",
      type: 'float',
      default: 0.5,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Inradius of the top table polygon.",
    },
    {
      key: 'crownHeight',
      label: "Crown height",
      type: 'float',
      default: 0.32,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Height from the girdle up to the table.",
    },
    {
      key: 'pavilionDepth',
      label: "Pavilion depth",
      type: 'float',
      default: 0.78,
      min: 0.01,
      max: 10,
      step: 0.01,
      description: "Depth from the girdle down to the culet.",
    },
    {
      key: 'facets',
      label: "Facets",
      type: 'float',
      default: 8,
      min: 3,
      max: 32,
      step: 1,
      description: "Number of radial facet sectors N, rounded to the nearest integer.",
    },
  ],
  constraints: ["tableRadius < girdleRadius", "facets >= 3 (integer)"],
  eval: (p, params) => sdFacetedGem(p, params.girdleRadius, params.tableRadius, params.crownHeight, params.pavilionDepth, params.facets),
  glslFunctionName: 'sdFacetedGem',
  glsl: GLSL_SD_FACETEDGEM,
};
