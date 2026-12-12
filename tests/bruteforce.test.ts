import { describe, expect, it } from 'vitest';
import { sdFacetedGem, sdOctahedron, sdParallelepiped, sdPyramid } from '../src/index.js';
import type { Vec3 } from '../src/index.js';
import { randomPoint, rng } from './helpers.js';

/*
 * Ground-truth check for the polyhedral primitives: the unsigned distance to a closed convex
 * polyhedron is the minimum distance to its triangulated faces. Compare |f| against it.
 */
type V = readonly [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function segmentDistance(p: V, a: V, b: V): number {
  const ab = sub(b, a);
  const t = Math.min(Math.max(dot(sub(p, a), ab) / dot(ab, ab), 0), 1);
  return Math.hypot(a[0] + ab[0] * t - p[0], a[1] + ab[1] * t - p[1], a[2] + ab[2] * t - p[2]);
}

function triangleDistance(p: V, a: V, b: V, c: V): number {
  const ab = sub(b, a);
  const ac = sub(c, a);
  const n = cross(ab, ac);
  const nl = Math.sqrt(dot(n, n));
  const dn = dot(sub(p, a), n) / nl;
  const pr: V = [p[0] - (n[0] / nl) * dn, p[1] - (n[1] / nl) * dn, p[2] - (n[2] / nl) * dn];
  const v2 = sub(pr, a);
  const d00 = dot(ab, ab);
  const d01 = dot(ab, ac);
  const d11 = dot(ac, ac);
  const d20 = dot(v2, ab);
  const d21 = dot(v2, ac);
  const den = d00 * d11 - d01 * d01;
  const v = (d11 * d20 - d01 * d21) / den;
  const w = (d00 * d21 - d01 * d20) / den;
  if (v >= 0 && w >= 0 && v + w <= 1) return Math.abs(dn);
  return Math.min(segmentDistance(p, a, b), segmentDistance(p, b, c), segmentDistance(p, c, a));
}

function meshDistance(p: V, tris: readonly (readonly [V, V, V])[]): number {
  let d = Infinity;
  for (const [a, b, c] of tris) d = Math.min(d, triangleDistance(p, a, b, c));
  return d;
}

function quad(a: V, b: V, c: V, d: V): [V, V, V][] {
  return [[a, b, c], [a, c, d]];
}

function check(f: (p: Vec3) => number, tris: readonly (readonly [V, V, V])[], extent: number, seed: number): number {
  const r = rng(seed);
  let worst = 0;
  for (let i = 0; i < 20000; i++) {
    const p = randomPoint(r, extent);
    worst = Math.max(worst, Math.abs(Math.abs(f(p)) - meshDistance(p, tris)));
  }
  return worst;
}

describe('exactness vs brute-force polyhedron distance', () => {
  it('pyramid (incl. below the base and the interior near the base)', () => {
    const w = 0.5;
    const H = 1;
    const apex: V = [0, H / 2, 0];
    const c: V[] = [[-w, -H / 2, -w], [w, -H / 2, -w], [w, -H / 2, w], [-w, -H / 2, w]];
    const tris: [V, V, V][] = [...quad(c[0]!, c[1]!, c[2]!, c[3]!)];
    for (let k = 0; k < 4; k++) tris.push([apex, c[k]!, c[(k + 1) % 4]!]);
    expect(check((p) => sdPyramid(p, w, H), tris, 1.3, 1)).toBeLessThan(1e-9);
    // a tall, non-default pyramid
    const apex2: V = [0, 1.5, 0];
    const c2: V[] = [[-0.4, -1.5, -0.4], [0.4, -1.5, -0.4], [0.4, -1.5, 0.4], [-0.4, -1.5, 0.4]];
    const tris2: [V, V, V][] = [...quad(c2[0]!, c2[1]!, c2[2]!, c2[3]!)];
    for (let k = 0; k < 4; k++) tris2.push([apex2, c2[k]!, c2[(k + 1) % 4]!]);
    expect(check((p) => sdPyramid(p, 0.4, 3), tris2, 2.5, 2)).toBeLessThan(1e-9);
  });

  it('octahedron', () => {
    const s = 1;
    const tris: [V, V, V][] = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tris.push([[sx * s, 0, 0], [0, sy * s, 0], [0, 0, sz * s]]);
    expect(check((p) => sdOctahedron(p, s), tris, 1.6, 3)).toBeLessThan(1e-9);
  });

  it('parallelepiped (sheared)', () => {
    const b: Vec3 = [0.8, 0.6, 0.5];
    const sx = 0.5;
    const sz = 0.25;
    const e0: V = [b[0], 0, 0];
    const e1: V = [sx * b[1], b[1], sz * b[1]];
    const e2: V = [0, 0, b[2]];
    const v = (u: number, w: number, t: number): V => [u * e0[0] + w * e1[0] + t * e2[0], u * e0[1] + w * e1[1] + t * e2[1], u * e0[2] + w * e1[2] + t * e2[2]];
    const tris: [V, V, V][] = [];
    for (const s of [-1, 1]) {
      tris.push(...quad(v(s, -1, -1), v(s, 1, -1), v(s, 1, 1), v(s, -1, 1)));
      tris.push(...quad(v(-1, s, -1), v(1, s, -1), v(1, s, 1), v(-1, s, 1)));
      tris.push(...quad(v(-1, -1, s), v(1, -1, s), v(1, 1, s), v(-1, 1, s)));
    }
    expect(check((p) => sdParallelepiped(p, b, sx, sz), tris, 1.8, 4)).toBeLessThan(1e-9);
  });

  it('facetedGem (octagonal brilliant and a 5-sided cut)', () => {
    const mesh = (girdleRadius: number, tableRadius: number, crownHeight: number, pavilionDepth: number, facets: number) => {
      const height = crownHeight + pavilionDepth;
      const yTop = 0.5 * height;
      const yGirdle = yTop - crownHeight;
      const yCulet = -0.5 * height;
      const ring = (inradius: number, y: number): V[] => {
        const circum = inradius / Math.cos(Math.PI / facets);
        const verts: V[] = [];
        for (let k = 0; k < facets; k++) {
          const phi = ((2 * k + 1) * Math.PI) / facets;
          verts.push([circum * Math.sin(phi), y, circum * Math.cos(phi)]);
        }
        return verts;
      };
      const table = ring(tableRadius, yTop);
      const girdle = ring(girdleRadius, yGirdle);
      const culet: V = [0, yCulet, 0];
      const center: V = [0, yTop, 0];
      const tris: [V, V, V][] = [];
      for (let k = 0; k < facets; k++) {
        const k1 = (k + 1) % facets;
        tris.push([center, table[k]!, table[k1]!]);
        tris.push(...quad(table[k]!, girdle[k]!, girdle[k1]!, table[k1]!));
        tris.push([culet, girdle[k]!, girdle[k1]!]);
      }
      return tris;
    };
    expect(check((p) => sdFacetedGem(p, 0.9, 0.5, 0.32, 0.78, 8), mesh(0.9, 0.5, 0.32, 0.78, 8), 1.6, 5)).toBeLessThan(1e-9);
    expect(check((p) => sdFacetedGem(p, 1.1, 0.4, 0.45, 1.1, 5), mesh(1.1, 0.4, 0.45, 1.1, 5), 2.2, 6)).toBeLessThan(1e-9);
  });
});
