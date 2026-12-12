import { describe, expect, it } from 'vitest';
import {
  gaussianFalloff,
  linearClampFalloff,
  opIntersection,
  opSmoothIntersection,
  opSmoothSubtraction,
  opSmoothUnion,
  opSubtraction,
  opUnion,
  smoothstepFalloff,
} from '../src/index.js';
import { rng } from './helpers.js';

describe('hard CSG', () => {
  it('union / subtraction / intersection', () => {
    expect(opUnion(1, -2)).toBe(-2);
    expect(opIntersection(1, -2)).toBe(1);
    expect(opSubtraction(-1, -0.5)).toBe(0.5); // inside A and inside B -> removed
    expect(opSubtraction(-1, 2)).toBe(-1); // inside A, outside B -> kept
  });
});

describe('smooth CSG', () => {
  const r = rng(77);
  const samples = Array.from({ length: 2000 }, () => [r() * 4 - 2, r() * 4 - 2, r() * 1.5] as const);

  it('smooth union is a lower bound of the hard union, within k/4', () => {
    for (const [a, b, k] of samples) {
      const s = opSmoothUnion(a, b, k);
      expect(s).toBeLessThanOrEqual(opUnion(a, b) + 1e-15);
      expect(opUnion(a, b) - s).toBeLessThanOrEqual(k / 4 + 1e-12);
    }
  });

  it('smooth intersection / subtraction are upper bounds of the hard ops, within k/4', () => {
    for (const [a, b, k] of samples) {
      expect(opSmoothIntersection(a, b, k)).toBeGreaterThanOrEqual(opIntersection(a, b) - 1e-15);
      expect(opSmoothIntersection(a, b, k) - opIntersection(a, b)).toBeLessThanOrEqual(k / 4 + 1e-12);
      expect(opSmoothSubtraction(a, b, k)).toBeGreaterThanOrEqual(opSubtraction(a, b) - 1e-15);
      expect(opSmoothSubtraction(a, b, k) - opSubtraction(a, b)).toBeLessThanOrEqual(k / 4 + 1e-12);
    }
  });

  it('equals the hard op outside the blend band and for k <= 0', () => {
    expect(opSmoothUnion(0, 1, 0.5)).toBe(0);
    expect(opSmoothIntersection(0, 1, 0.5)).toBe(1);
    expect(opSmoothUnion(0.3, 0.1, 0)).toBe(0.1);
    expect(opSmoothUnion(0.3, 0.1, -1)).toBe(0.1);
    expect(opSmoothUnion(0, 0, 1)).toBeCloseTo(-0.25, 15);
  });

  it('is continuous across the band edge', () => {
    const k = 0.4;
    expect(opSmoothUnion(0, k - 1e-9, k)).toBeCloseTo(0, 8);
  });
});

describe('falloff helpers', () => {
  it('gaussian: exp(-d^2 / (2 sigma^2))', () => {
    expect(gaussianFalloff(0, 1)).toBe(1);
    expect(gaussianFalloff(1, 1)).toBeCloseTo(Math.exp(-0.5), 15);
    expect(gaussianFalloff(-2, 0.5)).toBeCloseTo(Math.exp(-8), 15);
    expect(gaussianFalloff(3, 1)).toBe(gaussianFalloff(-3, 1));
  });

  it('smoothstep: 1 below edge0, 0 above edge1, 0.5 midway, monotone', () => {
    expect(smoothstepFalloff(-1, 0, 1)).toBe(1);
    expect(smoothstepFalloff(2, 0, 1)).toBe(0);
    expect(smoothstepFalloff(0.5, 0, 1)).toBeCloseTo(0.5, 15);
    let prev = 1;
    for (let d = -0.5; d <= 1.5; d += 0.01) {
      const w = smoothstepFalloff(d, 0, 1);
      expect(w).toBeLessThanOrEqual(prev + 1e-15);
      prev = w;
    }
  });

  it('linearClamp: 1 inside innerRadius, 0 beyond outerRadius, linear between', () => {
    expect(linearClampFalloff(0, 0.5, 1.5)).toBe(1);
    expect(linearClampFalloff(2, 0.5, 1.5)).toBe(0);
    expect(linearClampFalloff(1, 0.5, 1.5)).toBeCloseTo(0.5, 15);
    expect(linearClampFalloff(0.75, 0.5, 1.5)).toBeCloseTo(0.75, 15);
  });
});
