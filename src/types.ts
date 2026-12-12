/**
 * sdf-core shared types.
 *
 * COORDINATE CONTRACT — read before consuming any primitive:
 *  - Every primitive lives in a right-handed, Y-up space ("Y-UP-RH"):
 *    +X right, +Y up, +Z toward the viewer.
 *  - Primitives are centred at the origin. Axis-aligned primitives use +Y as their axis.
 *  - Primitives take ONLY intrinsic geometry parameters. Position, rotation and scale are owned by
 *    the consuming app: transform the query point p into the primitive's local space before eval().
 *    (For a uniform scale s, evaluate s * f(p / s) to keep the result a true distance.)
 *
 * Z-UP CONSUMERS (Blender, most CAD packages): convert a Z-up right-handed point (x, y, z) into
 * sdf-core space with the swizzle (x, z, -y) — see zUpToYUp() in ./space.ts. The inverse is
 * (x, -z, y). Both are proper rotations, so distances are unchanged.
 */

/** The one and only coordinate system used by sdf-core. */
export const SDF_COORDINATE_SYSTEM = 'Y-UP-RH' as const;
export type SdfCoordinateSystem = typeof SDF_COORDINATE_SYSTEM;

/** Plain, dependency-free 3-vector. */
export type Vec3 = readonly [number, number, number];

export type SdfParamType = 'float' | 'vec3';

/**
 * Preferred/symmetry axis of a primitive.
 * 'isotropic' = no single distinguished axis (e.g. sphere, box, octahedron, ellipsoid — the
 * shape's own symmetry axes coincide with X, Y and Z).
 */
export type SdfCanonicalAxis = 'X' | 'Y' | 'Z' | 'isotropic';

interface SdfParamMetaBase<K extends string> {
  /** Parameter name. Identical in params objects, the TS positional function and the GLSL function. */
  readonly key: K;
  readonly label: string;
  readonly description: string;
  /** Slider minimum (per component for vec3). */
  readonly min: number;
  /** Slider maximum (per component for vec3). */
  readonly max: number;
  /** Slider step (per component for vec3). */
  readonly step: number;
}

export interface SdfFloatParamMeta<K extends string = string> extends SdfParamMetaBase<K> {
  readonly type: 'float';
  readonly default: number;
}

export interface SdfVec3ParamMeta<K extends string = string> extends SdfParamMetaBase<K> {
  readonly type: 'vec3';
  readonly default: Vec3;
}

export type SdfParamMeta<K extends string = string> = SdfFloatParamMeta<K> | SdfVec3ParamMeta<K>;

/** Values object accepted by eval(). */
export type SdfParamValues = { readonly [key: string]: number | Vec3 };

/**
 * Self-describing SDF primitive.
 *
 * eval() returns an UNBOUNDED signed distance: d < 0 inside, d = 0 on the surface, d > 0 outside.
 * It is never clamped or normalised. isExact is true only when |grad f| = 1 holds everywhere
 * (off the measure-zero medial axis) AND f equals the true Euclidean distance.
 */
export interface SdfDefinition<TParams extends SdfParamValues = SdfParamValues> {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly coordinateSystem: SdfCoordinateSystem;
  readonly isExact: boolean;
  readonly canonicalAxis: SdfCanonicalAxis;
  /** KaTeX/MathJax-ready formula. */
  readonly formulaLatex: string;
  /** Intrinsic parameters, in the SAME order as the GLSL function arguments after p. */
  readonly params: readonly SdfParamMeta<Extract<keyof TParams, string>>[];
  /** Human-readable validity constraints between parameters (empty when none). */
  readonly constraints: readonly string[];
  eval(p: Vec3, params: TParams): number;
  /** Name of the main GLSL function, signature: float NAME(vec3 p, <params in order>). */
  readonly glslFunctionName: string;
  /** GLSL ES 3.00 source (may include prefixed helper functions declared before the main one). */
  readonly glsl: string;
}

/** Any primitive, regardless of its parameter shape. */
// `any` is deliberate: it lets heterogeneous primitives share one registry type. eval() still
// expects that primitive's own params (use getDefaultParams / evaluateSdf to build them).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnySdfDefinition = SdfDefinition<any>;

/** How a CSG operation treats exactness of exact inputs. */
export type SdfOperationExactness =
  | 'exact-exterior' // exact outside the result, bound inside (hard union)
  | 'exact-interior' // exact inside the result, bound outside (hard intersection / subtraction)
  | 'bound'; // approximate everywhere (smooth operations)

export interface SdfOperationDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly formulaLatex: string;
  readonly exactness: SdfOperationExactness;
  /** Argument names, identical in TS and GLSL. */
  readonly args: readonly string[];
  readonly glslFunctionName: string;
  readonly glsl: string;
  eval(...args: number[]): number;
}

export interface SdfFalloffDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly formulaLatex: string;
  /** Argument names, identical in TS and GLSL. The first is always the signed distance d. */
  readonly args: readonly string[];
  readonly glslFunctionName: string;
  readonly glsl: string;
  eval(...args: number[]): number;
}
