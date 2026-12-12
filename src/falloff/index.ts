import type { SdfFalloffDefinition } from '../types.js';
import { gaussianFalloffDefinition, linearClampFalloffDefinition, smoothstepFalloffDefinition } from './falloff.js';

export * from './falloff.js';

export const SDF_FALLOFFS: readonly SdfFalloffDefinition[] = [
  gaussianFalloffDefinition,
  smoothstepFalloffDefinition,
  linearClampFalloffDefinition,
];
