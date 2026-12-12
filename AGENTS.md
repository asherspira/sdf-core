# AGENTS.md — sdf-core contract

This file is the binding contract for anyone (human or AI agent) adding to or consuming `sdf-core`.
A change that breaks any rule below is a bug, even if the tests happen to pass.

## 1. Coordinate system: `Y-UP-RH`

- Right-handed, **Y-up**: `+X` right, `+Y` up, `+Z` toward the viewer.
- Every primitive is **centred at the origin** `(0, 0, 0)`. Where a shape has a natural apex/base
  (cone, pyramid, hemisphere, round cone, capped cone, bicone, faceted gem) it is centred on its **bounding box** along Y so the
  origin is inside. Documented exceptions where the origin is the shape's defining centre rather than
  inside it: `torus`, `cappedTorus`, `supertoroid`, `tube`, `link`, `boxFrame` (hollow shapes), `spurGear`
  when `boreRadius > 0` (origin lies in the bore), `cutHollowSphere`, `cutSphere` and `deathStar` (sphere centre),
  `solidAngle` (apex = sphere centre, on the surface).
- **Axis-aligned primitives use the Y axis.** Torus / capped torus / supertoroid lie in the XZ plane with the hole along Y;
  cylinder, capsule, cones, bicone, tube, prisms (hexagonal, triangular, rhombic, star), pyramid, hemisphere, cut spheres,
  death star, faceted gem and spur gear have their axis along Y; the chain link is elongated along Y.
- `canonicalAxis` records this. `'isotropic'` means "no single distinguished axis" (sphere, box, rounded box,
  box frame, octahedron, ellipsoid).

### Z-up consumers (Blender, CAD, …)

Swizzle the query point **before** calling `eval()` / the GLSL function:

```
p_sdf = (x, z, -y)        // Z-up -> Y-UP-RH   (zUpToYUp)
p_zup = (x, -z, y)        // Y-UP-RH -> Z-up   (yUpToZUp)
```

Both are proper rotations (det = +1), so distances are unchanged. Never "fix" a Z-up mismatch by changing a primitive.

## 2. No extrinsic transforms

Primitives take **only intrinsic geometry parameters** (radii, half extents, angles, shear of the shape itself).
There are **no** position, rotation or scale parameters. The consuming app owns spatial transforms
(matrices, quaternions, rotors): transform the query point into the primitive's local frame, then evaluate.

- Translation / rotation: `f(M⁻¹ · p)` — distance preserved.
- Uniform scale `s`: `s · f(p / s)` — distance preserved.
- Non-uniform scale: result is **no longer exact**; treat as a bound.

## 3. Unbounded signed Euclidean distance

- `d < 0` inside, `d = 0` on the surface, `d > 0` outside, `d ∈ (−∞, +∞)`.
- **Never** clamp or normalise a primitive's output to `[0, 1]` or `[−1, 1]`.
- Mapping distance to a weight belongs in `src/falloff/*` (Gaussian, smoothstep, linear clamp) — nowhere else.

## 4. `isExact` — the Eikonal standard

`isExact: true` is allowed **only** when the function equals the true Euclidean signed distance, i.e.
`|∇f(p)| = 1` everywhere off the measure-zero medial axis **and** stepping `p − f(p)·∇f(p)` lands on the surface.
Anything else (e.g. `ellipsoid`, non-uniformly scaled shapes, smooth booleans) is `isExact: false`.

The test suite enforces this for every primitive: numerical gradient magnitude (tolerance 1e-5, interior and
exterior samples, creases auto-detected and skipped), projection-to-surface, 1-Lipschitz pairs, plus brute-force
polyhedron distance for the pyramid, octahedron, parallelepiped and faceted gem. `isExact: false` primitives must
demonstrably violate `|∇f| = 1` somewhere.

CSG operations carry `exactness`: hard union is exact outside only; hard intersection/subtraction are exact
inside only; smooth operations are bounds (smooth union ≤ min, smooth intersection/subtraction ≥ max).

## 5. Dual target, zero dependencies

- Zero runtime dependencies. Vectors are plain `readonly [number, number, number]` (`Vec3`).
- Every primitive ships a positional TS function (`sdTorus(p, majorRadius, minorRadius)`), a metadata
  `eval(p, params)`, and a GLSL ES 3.00 function with the **same name, argument names and order**
  (`float sdTorus(vec3 p, float majorRadius, float minorRadius)`). TS and GLSL must stay line-for-line equivalent.
- GLSL rules: float literals only (`2.0`, never `2`), no `#version`/precision lines inside snippets, no reserved
  words as identifiers (e.g. `smooth`, `sample`, `input`), helper functions prefixed with the primitive's
  function name (e.g. `sdParallelepipedFace`).

## 6. Adding a primitive — checklist

1. `src/primitives/<id>.ts`: params type, positional TS function, GLSL string, `SdfDefinition` (all fields, `params` in GLSL order).
2. Export it from `src/primitives/index.ts` and add it to `SDF_PRIMITIVE_REGISTRY` in `src/registry.ts`.
3. Add a fixture (surface / interior / exterior points + sampling extent) in `tests/fixtures.ts`.
4. `npm run typecheck && npm test && npm run build && npm run check:glsl` must all pass.
