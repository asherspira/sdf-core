import { describe, expect, it } from 'vitest';
import {
  SDF_COORDINATE_SYSTEM,
  SDF_PRIMITIVES,
  SDF_PRIMITIVE_REGISTRY,
  getSdfPrimitive,
  sdBox,
  sdHexPrism,
  sdParallelepiped,
  sdRhombicPrism,
  sdSpurGear,
  sdStarPrism,
  sdSupertoroid,
  sdTorus,
} from '../src/index.js';
import type { Vec3 } from '../src/index.js';
import { FIXTURES } from './fixtures.js';
import { gradient, randomPoint, rng, sdfOf } from './helpers.js';

const SURFACE_TOL = 1e-4;
const EIKONAL_TOL = 1e-5;
const SAMPLES = 1500;

describe('registry', () => {
  it('has 31 primitives with unique ids that match their registry keys', () => {
    expect(SDF_PRIMITIVES.length).toBe(31);
    const ids = SDF_PRIMITIVES.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [key, def] of Object.entries(SDF_PRIMITIVE_REGISTRY)) expect(def.id).toBe(key);
    expect(getSdfPrimitive('torus')).toBe(SDF_PRIMITIVE_REGISTRY.torus);
    expect(getSdfPrimitive('nope')).toBeUndefined();
    expect(getSdfPrimitive('toString')).toBeUndefined();
  });

  it('includes every required primitive', () => {
    for (const id of ['sphere', 'box', 'roundedBox', 'torus', 'capsule', 'cylinder', 'cone', 'octahedron', 'parallelepiped']) {
      expect(getSdfPrimitive(id), id).toBeDefined();
    }
  });

  it('has a fixture for every primitive', () => {
    for (const def of SDF_PRIMITIVES) expect(FIXTURES[def.id], def.id).toBeDefined();
  });
});

describe.each(SDF_PRIMITIVES.map((d) => [d.id, d] as const))('primitive %s', (id, def) => {
  const f = sdfOf(def);
  const fx = FIXTURES[id]!;

  it('surface points evaluate to ~0', () => {
    for (const p of fx.surface) expect(Math.abs(f(p)), 'p=' + JSON.stringify(p)).toBeLessThan(SURFACE_TOL);
  });

  it('interior points are negative', () => {
    for (const p of fx.interior) expect(f(p), 'p=' + JSON.stringify(p)).toBeLessThan(0);
  });

  it('exterior points are positive', () => {
    for (const p of fx.exterior) expect(f(p), 'p=' + JSON.stringify(p)).toBeGreaterThan(0);
  });

  it('returns finite, unbounded (unclamped) distances', () => {
    const far = f([100, 100, 100]);
    expect(Number.isFinite(far)).toBe(true);
    expect(far).toBeGreaterThan(100);
    const r = rng(7);
    for (let i = 0; i < 200; i++) expect(Number.isFinite(f(randomPoint(r, fx.extent)))).toBe(true);
  });

  if (def.isExact) {
    it('satisfies the Eikonal equation |grad f| = 1 off the medial axis (interior and exterior)', () => {
      const r = rng(1234);
      let kept = 0;
      let inside = 0;
      let outside = 0;
      let worst = 0;
      for (let i = 0; i < SAMPLES; i++) {
        const p = randomPoint(r, fx.extent);
        const g = gradient(f, p);
        if (g.nearKink) continue;
        kept++;
        if (f(p) < 0) inside++;
        else outside++;
        worst = Math.max(worst, Math.abs(g.magnitude - 1));
      }
      expect(kept / SAMPLES).toBeGreaterThan(0.9);
      expect(inside).toBeGreaterThan(5);
      expect(outside).toBeGreaterThan(5);
      expect(worst).toBeLessThan(EIKONAL_TOL);
    });

    it('is a true distance: stepping -f * grad lands on the surface', () => {
      const r = rng(99);
      let worst = 0;
      for (let i = 0; i < SAMPLES; i++) {
        const p = randomPoint(r, fx.extent);
        const g = gradient(f, p);
        if (g.nearKink) continue;
        const d = f(p);
        const n = g.magnitude;
        const q: Vec3 = [p[0] - (d * g.grad[0]) / n, p[1] - (d * g.grad[1]) / n, p[2] - (d * g.grad[2]) / n];
        worst = Math.max(worst, Math.abs(f(q)));
      }
      expect(worst).toBeLessThan(1e-4);
    });

    it('is 1-Lipschitz', () => {
      const r = rng(5);
      for (let i = 0; i < SAMPLES; i++) {
        const a = randomPoint(r, fx.extent);
        const b = randomPoint(r, fx.extent);
        const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        expect(Math.abs(f(a) - f(b))).toBeLessThanOrEqual(dist * (1 + 1e-9) + 1e-12);
      }
    });
  } else {
    it('is truthfully flagged as a bound: |grad f| deviates from 1 somewhere', () => {
      const r = rng(1234);
      let worst = 0;
      for (let i = 0; i < SAMPLES; i++) {
        const g = gradient(f, randomPoint(r, fx.extent));
        if (!g.nearKink) worst = Math.max(worst, Math.abs(g.magnitude - 1));
      }
      expect(worst).toBeGreaterThan(1e-2);
    });
  }
});

describe('canonical Y-up alignment', () => {
  const revolvedAboutY = ['sphere', 'torus', 'capsule', 'cylinder', 'cone', 'cappedCone', 'roundCone', 'roundedCylinder', 'tube', 'hemisphere', 'cutSphere', 'cutHollowSphere', 'solidAngle', 'bicone', 'deathStar'];

  it.each(revolvedAboutY)('%s is rotationally symmetric about Y', (id) => {
    const f = sdfOf(getSdfPrimitive(id)!);
    const r = rng(3);
    for (let i = 0; i < 200; i++) {
      const p = randomPoint(r, 1.5);
      const a = r() * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      expect(f([c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]])).toBeCloseTo(f(p), 10);
    }
  });

  it.each(revolvedAboutY.filter((id) => id !== 'sphere'))('%s is NOT symmetric about X or Z (its axis really is Y)', (id) => {
    const f = sdfOf(getSdfPrimitive(id)!);
    const r = rng(11);
    let maxDiff = 0;
    for (let i = 0; i < 200; i++) {
      const p = randomPoint(r, 1.5);
      maxDiff = Math.max(maxDiff, Math.abs(f([p[0], -p[2], p[1]]) - f(p)));
    }
    expect(maxDiff).toBeGreaterThan(1e-3);
  });

  it('torus: hole along Y, ring in XZ', () => {
    const f = sdfOf(SDF_PRIMITIVE_REGISTRY.torus);
    for (let y = -2; y <= 2; y += 0.25) expect(f([0, y, 0])).toBeGreaterThan(0);
    expect(f([1, 0, 0])).toBeLessThan(0);
    expect(f([0, 0, 1])).toBeLessThan(0);
    expect(f([0, 1, 0])).toBeGreaterThan(0);
  });

  it('cappedTorus: arc in XZ plane centred on +Z, hole along Y', () => {
    const f = sdfOf(SDF_PRIMITIVE_REGISTRY.cappedTorus);
    expect(f([0, 0, 1])).toBeLessThan(0);
    expect(f([0, 0, -1])).toBeGreaterThan(0);
    expect(f([0, 1, 0])).toBeGreaterThan(0);
    for (let y = -2; y <= 2; y += 0.25) expect(f([0, y, 0])).toBeGreaterThan(0);
  });

  it('cylinder / capsule / cone / prisms / pyramid extend along Y', () => {
    const along = (id: string, yIn: number, xOut: number) => {
      const f = sdfOf(getSdfPrimitive(id)!);
      expect(f([0, yIn, 0]), id).toBeLessThan(0);
      expect(f([0, -yIn, 0]), id).toBeLessThan(0);
      expect(f([xOut, 0, 0]), id).toBeGreaterThan(0);
      expect(f([0, 0, xOut]), id).toBeGreaterThan(0);
    };
    along('cylinder', 0.95, 0.95);
    along('capsule', 0.75, 0.75);
    along('cone', 0.75, 0.75);
    along('cappedCone', 0.75, 0.75);
    along('roundedCylinder', 0.75, 0.75);
    along('hexPrism', 0.65, 0.65);
    along('triPrism', 0.65, 0.65);
    along('link', 0.9, 0.9);
    along('bicone', 0.5, 0.85);
    along('rhombicPrism', 0.4, 1.2);
    along('starPrism', 0.4, 1.05);
    along('facetedGem', 0.4, 1.15);
  });

  it('cone and pyramid apex point to +Y and are centred on their bounding box', () => {
    for (const id of ['cone', 'pyramid']) {
      const f = sdfOf(getSdfPrimitive(id)!);
      expect(f([0, 0, 0]), id).toBeLessThan(0);
      expect(f([0.3, 0.45, 0]), id).toBeGreaterThan(0);
      expect(f([0.3, -0.45, 0]), id).toBeLessThan(0);
    }
  });

  it('hemisphere: dome toward +Y, origin inside', () => {
    const f = sdfOf(SDF_PRIMITIVE_REGISTRY.hemisphere);
    expect(f([0, 0, 0])).toBeLessThan(0);
    expect(f([0.9, -0.45, 0])).toBeLessThan(0);
    expect(f([0.9, 0.45, 0])).toBeGreaterThan(0);
  });

  it('every primitive declares Y-UP-RH and a valid canonical axis', () => {
    for (const def of SDF_PRIMITIVES) {
      expect(def.coordinateSystem).toBe(SDF_COORDINATE_SYSTEM);
      expect(['X', 'Y', 'Z', 'isotropic']).toContain(def.canonicalAxis);
    }
    expect(SDF_COORDINATE_SYSTEM).toBe('Y-UP-RH');
  });
});

describe('cross-checks', () => {
  it('parallelepiped with zero shear equals the box everywhere', () => {
    const r = rng(42);
    const b: Vec3 = [0.8, 0.6, 0.5];
    for (let i = 0; i < 2000; i++) {
      const p = randomPoint(r, 1.6);
      expect(sdParallelepiped(p, b, 0, 0)).toBeCloseTo(sdBox(p, b), 12);
    }
  });

  it('parallelepiped interior equals the minimum slab depth (exact for convex polytopes)', () => {
    const def = SDF_PRIMITIVE_REGISTRY.parallelepiped;
    const f = sdfOf(def);
    const r = rng(8);
    let checked = 0;
    for (let i = 0; i < 4000; i++) {
      const p = randomPoint(r, 1.2);
      const d = f(p);
      if (d >= 0) continue;
      checked++;
      // depth via the three slabs, computed independently
      const e0: Vec3 = [0.8, 0, 0];
      const e1: Vec3 = [0.3, 0.6, 0.15];
      const e2: Vec3 = [0, 0, 0.5];
      const cross = (a: Vec3, b2: Vec3): Vec3 => [a[1] * b2[2] - a[2] * b2[1], a[2] * b2[0] - a[0] * b2[2], a[0] * b2[1] - a[1] * b2[0]];
      const dot = (a: Vec3, b2: Vec3) => a[0] * b2[0] + a[1] * b2[1] + a[2] * b2[2];
      const slab = (n: Vec3, e: Vec3) => {
        const l = Math.hypot(n[0], n[1], n[2]);
        return Math.abs(dot(p, n)) / l - Math.abs(dot(e, n)) / l;
      };
      const expected = Math.max(slab(cross(e1, e2), e0), slab(cross(e2, e0), e1), slab(cross(e0, e1), e2));
      expect(d).toBeCloseTo(expected, 10);
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('cappedTorus with apertureAngle = pi equals the full torus', () => {
    const r = rng(9);
    const def = SDF_PRIMITIVE_REGISTRY.cappedTorus;
    for (let i = 0; i < 500; i++) {
      const p = randomPoint(r, 1.6);
      expect(def.eval(p, { majorRadius: 1, minorRadius: 0.2, apertureAngle: Math.PI })).toBeCloseTo(sdTorus(p, 1, 0.2), 9);
    }
  });

  it('tube with innerRadius 0 equals the cylinder outside (inside, the degenerate hole is the Y axis line)', () => {
    const r = rng(10);
    let checked = 0;
    for (let i = 0; i < 1000; i++) {
      const p = randomPoint(r, 1.5);
      if (SDF_PRIMITIVE_REGISTRY.cylinder.eval(p, { radius: 0.5, halfHeight: 1 }) <= 0) continue;
      checked++;
      expect(SDF_PRIMITIVE_REGISTRY.tube.eval(p, { innerRadius: 0, outerRadius: 0.5, halfHeight: 1 })).toBeCloseTo(
        SDF_PRIMITIVE_REGISTRY.cylinder.eval(p, { radius: 0.5, halfHeight: 1 }),
        12,
      );
    }
    expect(checked).toBeGreaterThan(300);
  });

  it('ellipsoid with equal radii equals the sphere', () => {
    const r = rng(12);
    for (let i = 0; i < 500; i++) {
      const p = randomPoint(r, 2);
      expect(SDF_PRIMITIVE_REGISTRY.ellipsoid.eval(p, { radii: [1, 1, 1] })).toBeCloseTo(SDF_PRIMITIVE_REGISTRY.sphere.eval(p, { radius: 1 }), 12);
    }
  });

  it('supertoroid with unit exponents matches the torus away from the axis clamp', () => {
    const r = rng(15);
    const majorRadius = 1;
    const minorRadius = 0.25;
    let checked = 0;
    for (let i = 0; i < 2000; i++) {
      const p = randomPoint(r, 1.8);
      const rho = Math.hypot(p[0], p[2]);
      if (Math.abs(p[0]) < 1e-3 || Math.abs(p[2]) < 1e-3 || Math.abs(p[1]) < 1e-3 || Math.abs(rho - majorRadius) < 1e-3) continue;
      checked++;
      expect(sdSupertoroid(p, majorRadius, minorRadius, 1, 1)).toBeCloseTo(sdTorus(p, majorRadius, minorRadius), 5);
    }
    expect(checked).toBeGreaterThan(500);
  });

  it('rhombicPrism with equal diagonals and no rounding is a square box rotated 45 degrees', () => {
    const r = rng(16);
    const a = 0.8;
    const h = 0.5;
    const s = a / Math.SQRT2;
    const c = Math.cos(Math.PI / 4);
    const sn = Math.sin(Math.PI / 4);
    for (let i = 0; i < 1500; i++) {
      const p = randomPoint(r, 1.6);
      const q: Vec3 = [c * p[0] + sn * p[2], p[1], -sn * p[0] + c * p[2]];
      expect(sdRhombicPrism(p, a, a, h, 0)).toBeCloseTo(sdBox(q, [s, h, s]), 8);
    }
  });

  it('starPrism with angleDivisor 2 matches a regular hexagonal prism up to rotation', () => {
    const r = rng(17);
    const inradius = 0.5;
    const halfHeight = 0.7;
    const n = 6;
    const outerRadius = inradius / Math.cos(Math.PI / n);
    for (let i = 0; i < 1500; i++) {
      const p = randomPoint(r, 1.4);
      // Tips point along +Z; the hex prism's vertices lie on the X axis. -90° about Y aligns them.
      const q: Vec3 = [p[2], p[1], -p[0]];
      expect(sdStarPrism(p, outerRadius, n, 2, halfHeight)).toBeCloseTo(sdHexPrism(q, inradius, halfHeight), 5);
    }
  });

  it('spurGear is solid at the origin when the bore is closed, and the open bore is boreRadius - rho', () => {
    const rootRadius = 0.7;
    const tipRadius = 1;
    const teeth = 10;
    const toothHalfAngleBase = 0.17;
    const toothHalfAngleTip = 0.09;
    const halfHeight = 0.26;
    expect(sdSpurGear([0, 0, 0], rootRadius, tipRadius, 0, teeth, toothHalfAngleBase, toothHalfAngleTip, halfHeight)).toBeLessThan(0);
    const boreRadius = 0.28;
    const r = rng(18);
    for (let i = 0; i < 400; i++) {
      const ang = r() * Math.PI * 2;
      const rho = r() * boreRadius;
      const y = (r() * 2 - 1) * halfHeight;
      const p: Vec3 = [rho * Math.sin(ang), y, rho * Math.cos(ang)];
      expect(sdSpurGear(p, rootRadius, tipRadius, boreRadius, teeth, toothHalfAngleBase, toothHalfAngleTip, halfHeight)).toBeCloseTo(boreRadius - rho, 8);
    }
  });
});
