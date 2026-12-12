import { SDF_FALLOFFS } from './falloff/index.js';
import { SDF_OPERATIONS } from './operations/index.js';
import { SDF_PRIMITIVES, getSdfPrimitive } from './registry.js';

export interface GlslLibraryOptions {
  /** Primitive ids to include (default: all). */
  readonly primitives?: readonly string[];
  /** Include CSG operations (default: true). */
  readonly operations?: boolean;
  /** Include falloff helpers (default: true). */
  readonly falloff?: boolean;
}

/**
 * Concatenate GLSL ES 3.00 sources into one chunk you can paste after your
 * `#version 300 es` / precision header. Throws on unknown primitive ids.
 */
export function buildGlslLibrary(options: GlslLibraryOptions = {}): string {
  const prims = options.primitives
    ? options.primitives.map((id) => {
        const def = getSdfPrimitive(id);
        if (!def) throw new Error('sdf-core: unknown primitive id "' + id + '"');
        return def;
      })
    : SDF_PRIMITIVES;
  const chunks: string[] = ['// ---- sdf-core (Y-UP-RH, unbounded signed distances) ----'];
  for (const def of prims) chunks.push('// ' + def.name + ' (' + def.id + ', isExact: ' + String(def.isExact) + ')\n' + def.glsl);
  if (options.operations !== false) for (const op of SDF_OPERATIONS) chunks.push(op.glsl);
  if (options.falloff !== false) for (const fo of SDF_FALLOFFS) chunks.push(fo.glsl);
  return chunks.join('\n');
}
