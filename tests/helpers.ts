import type { AnySdfDefinition, Vec3 } from '../src/index.js';
import { getDefaultParams } from '../src/index.js';

/** Deterministic PRNG (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sdfOf(def: AnySdfDefinition): (p: Vec3) => number {
  const params = getDefaultParams(def);
  return (p) => def.eval(p, params);
}

export interface GradientSample {
  readonly grad: Vec3;
  readonly magnitude: number;
  /** True when one-sided differences disagree, i.e. p sits on a crease / medial axis. */
  readonly nearKink: boolean;
}

export function gradient(f: (p: Vec3) => number, p: Vec3, h = 1e-6): GradientSample {
  const f0 = f(p);
  const g: number[] = [];
  let nearKink = false;
  for (let i = 0; i < 3; i++) {
    const pp = [p[0], p[1], p[2]];
    const pm = [p[0], p[1], p[2]];
    pp[i] = (pp[i] as number) + h;
    pm[i] = (pm[i] as number) - h;
    const fp = f(pp as unknown as Vec3);
    const fm = f(pm as unknown as Vec3);
    const fwd = (fp - f0) / h;
    const bwd = (f0 - fm) / h;
    if (Math.abs(fwd - bwd) > 1e-3) nearKink = true;
    g.push((fp - fm) / (2 * h));
  }
  const grad = [g[0] as number, g[1] as number, g[2] as number] as const;
  return { grad, magnitude: Math.hypot(grad[0], grad[1], grad[2]), nearKink };
}

export function randomPoint(r: () => number, extent: number): Vec3 {
  return [(r() * 2 - 1) * extent, (r() * 2 - 1) * extent, (r() * 2 - 1) * extent];
}

export function rotateY(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]];
}

export function rotateX(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0], c * p[1] - s * p[2], s * p[1] + c * p[2]];
}
