import type { SdfOperationDefinition } from '../types.js';

/*
 * Polynomial (quadratic) smooth min / max, after Inigo Quilez.
 * k is the blend width in distance units: when |a - b| >= k the result equals the hard operation;
 * inside the band it deviates by at most k / 4. k <= 0 falls back to the hard operation.
 *
 * Smooth operations are NOT exact (|grad f| != 1 in the blend band):
 *  - opSmoothUnion(a, b, k)        <= opUnion(a, b)         (a lower bound of the hard union value)
 *  - opSmoothIntersection(a, b, k) >= opIntersection(a, b)  (an upper bound of the hard intersection value)
 *  - opSmoothSubtraction(a, b, k)  >= opSubtraction(a, b)   (an upper bound of the hard subtraction value)
 */

/** Smooth union of A and B with blend width k. */
export function opSmoothUnion(a: number, b: number, k: number): number {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Smooth A \ B ("a minus b") with blend width k. */
export function opSmoothSubtraction(a: number, b: number, k: number): number {
  return -opSmoothUnion(-a, b, k);
}

/** Smooth A ∩ B with blend width k. */
export function opSmoothIntersection(a: number, b: number, k: number): number {
  return -opSmoothUnion(-a, -b, k);
}

export const GLSL_OP_SMOOTH_UNION = `float opSmoothUnion(float a, float b, float k) {
  if (k <= 0.0) return min(a, b);
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
`;

/** Depends on opSmoothUnion (include GLSL_OP_SMOOTH_UNION first). */
export const GLSL_OP_SMOOTH_SUBTRACTION = `float opSmoothSubtraction(float a, float b, float k) {
  return -opSmoothUnion(-a, b, k);
}
`;

/** Depends on opSmoothUnion (include GLSL_OP_SMOOTH_UNION first). */
export const GLSL_OP_SMOOTH_INTERSECTION = `float opSmoothIntersection(float a, float b, float k) {
  return -opSmoothUnion(-a, -b, k);
}
`;

const SMIN_LATEX = String.raw`\operatorname{smin}_k(a, b) = \min(a, b) - \frac{k}{4} h^2,\quad h = \frac{\max(k - |a - b|, 0)}{k}`;

export const smoothUnionOperation: SdfOperationDefinition = {
  id: 'smoothUnion',
  name: 'Smooth Union',
  description: 'Blended A ∪ B. Not exact; a lower bound of the hard union value (result <= min(a, b)).',
  formulaLatex: SMIN_LATEX + String.raw`,\quad f = \operatorname{smin}_k(a, b)`,
  exactness: 'bound',
  args: ['a', 'b', 'k'],
  glslFunctionName: 'opSmoothUnion',
  glsl: GLSL_OP_SMOOTH_UNION,
  eval: (a = NaN, b = NaN, k = 0) => opSmoothUnion(a, b, k),
};

export const smoothSubtractionOperation: SdfOperationDefinition = {
  id: 'smoothSubtraction',
  name: 'Smooth Subtraction',
  description: 'Blended A \\ B (a minus b). Not exact; an upper bound of the hard subtraction value (result >= max(a, -b)).',
  formulaLatex: SMIN_LATEX + String.raw`,\quad f = -\operatorname{smin}_k(-a, b)`,
  exactness: 'bound',
  args: ['a', 'b', 'k'],
  glslFunctionName: 'opSmoothSubtraction',
  glsl: GLSL_OP_SMOOTH_SUBTRACTION,
  eval: (a = NaN, b = NaN, k = 0) => opSmoothSubtraction(a, b, k),
};

export const smoothIntersectionOperation: SdfOperationDefinition = {
  id: 'smoothIntersection',
  name: 'Smooth Intersection',
  description: 'Blended A ∩ B. Not exact; an upper bound of the hard intersection value (result >= max(a, b)).',
  formulaLatex: SMIN_LATEX + String.raw`,\quad f = -\operatorname{smin}_k(-a, -b)`,
  exactness: 'bound',
  args: ['a', 'b', 'k'],
  glslFunctionName: 'opSmoothIntersection',
  glsl: GLSL_OP_SMOOTH_INTERSECTION,
  eval: (a = NaN, b = NaN, k = 0) => opSmoothIntersection(a, b, k),
};
