import type { SdfOperationDefinition } from '../types.js';
import { intersectionOperation, subtractionOperation, unionOperation } from './hard.js';
import { smoothIntersectionOperation, smoothSubtractionOperation, smoothUnionOperation } from './smooth.js';

export * from './hard.js';
export * from './smooth.js';

/** All CSG operations, in GLSL dependency order (opSmoothUnion precedes the ops that call it). */
export const SDF_OPERATIONS: readonly SdfOperationDefinition[] = [
  unionOperation,
  subtractionOperation,
  intersectionOperation,
  smoothUnionOperation,
  smoothSubtractionOperation,
  smoothIntersectionOperation,
];
