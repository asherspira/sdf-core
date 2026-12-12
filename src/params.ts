import type { SdfDefinition, SdfParamValues, Vec3 } from './types.js';

/** Build a params object from a definition's declared defaults. */
export function getDefaultParams<T extends SdfParamValues>(def: SdfDefinition<T>): T {
  const out: Record<string, number | Vec3> = {};
  for (const meta of def.params) {
    out[meta.key] = meta.type === 'vec3' ? ([...meta.default] as unknown as Vec3) : meta.default;
  }
  return out as T;
}

/** Evaluate a primitive with defaults merged under the supplied (partial) params. */
export function evaluateSdf<T extends SdfParamValues>(def: SdfDefinition<T>, p: Vec3, params: Partial<T> = {}): number {
  return def.eval(p, { ...getDefaultParams(def), ...params } as T);
}
