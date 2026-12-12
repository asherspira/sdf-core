import type { SdfOperationDefinition } from '../types.js';

/** Hard union A ∪ B = min(a, b). Exact outside the result; a bound inside where A and B overlap. */
export function opUnion(a: number, b: number): number {
  return Math.min(a, b);
}

/** Hard subtraction A \ B ("a minus b") = max(a, -b). Exact inside; a bound outside. */
export function opSubtraction(a: number, b: number): number {
  return Math.max(a, -b);
}

/** Hard intersection A ∩ B = max(a, b). Exact inside; a bound outside. */
export function opIntersection(a: number, b: number): number {
  return Math.max(a, b);
}

export const GLSL_OP_UNION = `float opUnion(float a, float b) {
  return min(a, b);
}
`;

export const GLSL_OP_SUBTRACTION = `float opSubtraction(float a, float b) {
  return max(a, -b);
}
`;

export const GLSL_OP_INTERSECTION = `float opIntersection(float a, float b) {
  return max(a, b);
}
`;

export const unionOperation: SdfOperationDefinition = {
  id: 'union',
  name: 'Union',
  description: 'A ∪ B. Exact outside the result; inside overlapping regions it is a bound (underestimates depth).',
  formulaLatex: String.raw`f_{A \cup B} = \min(a, b)`,
  exactness: 'exact-exterior',
  args: ['a', 'b'],
  glslFunctionName: 'opUnion',
  glsl: GLSL_OP_UNION,
  eval: (a = NaN, b = NaN) => opUnion(a, b),
};

export const subtractionOperation: SdfOperationDefinition = {
  id: 'subtraction',
  name: 'Subtraction',
  description: 'A \\ B (a minus b). Exact inside the result; outside it is a bound.',
  formulaLatex: String.raw`f_{A \setminus B} = \max(a, -b)`,
  exactness: 'exact-interior',
  args: ['a', 'b'],
  glslFunctionName: 'opSubtraction',
  glsl: GLSL_OP_SUBTRACTION,
  eval: (a = NaN, b = NaN) => opSubtraction(a, b),
};

export const intersectionOperation: SdfOperationDefinition = {
  id: 'intersection',
  name: 'Intersection',
  description: 'A ∩ B. Exact inside the result; outside it is a bound.',
  formulaLatex: String.raw`f_{A \cap B} = \max(a, b)`,
  exactness: 'exact-interior',
  args: ['a', 'b'],
  glslFunctionName: 'opIntersection',
  glsl: GLSL_OP_INTERSECTION,
  eval: (a = NaN, b = NaN) => opIntersection(a, b),
};
