# sdf-core

Zero-dependency, dual-target (**TypeScript + GLSL ES 3.00**) signed distance functions: 31 curated 3D primitives,
hard and smooth CSG operations, and distance-to-weight falloff helpers — all in one canonical
right-handed **Y-up** space, with self-describing metadata for auto-generated UI sliders and KaTeX/MathJax formula drawers.

- Unbounded signed Euclidean distances (`< 0` inside, `0` on the surface, `> 0` outside), never clamped.
- `isExact` is truthful and numerically verified (Eikonal `|∇f| = 1`, projection, Lipschitz, brute-force polyhedra).
- No position / rotation / scale parameters: your app owns transforms. See [AGENTS.md](./AGENTS.md).
- ESM + `.d.ts` types, zero runtime dependencies.

## Install

```bash
npm install github:asherspira/sdf-core#v0.1.0
```

The `prepare` script builds `dist/` on install from git.

## Usage (TypeScript)

```ts
import { sdTorus, torus, SDF_PRIMITIVES, getSdfPrimitive, getDefaultParams, opSmoothUnion, gaussianFalloff, zUpToYUp } from 'sdf-core';

// Positional twin of the GLSL function
const d1 = sdTorus([1.2, 0, 0], 1, 0.25); // -0.05

// Metadata-driven
const d2 = torus.eval([0, 0.5, 0], { majorRadius: 1, minorRadius: 0.25 });

// Registry + defaults (e.g. to build sliders)
for (const def of SDF_PRIMITIVES) {
  console.log(def.id, def.isExact, def.canonicalAxis, def.params.map((m) => m.key));
}
const cone = getSdfPrimitive('cone')!;
const d3 = cone.eval([0, 0, 0], getDefaultParams(cone));

// Combine and mask (falloffs are the only place values are mapped to [0, 1])
const blended = opSmoothUnion(d1, d2, 0.2);
const weight = gaussianFalloff(blended, 0.1);

// Z-up app (Blender/CAD): swizzle (x, z, -y) before evaluating
const dZ = sdTorus(zUpToYUp([0, 1.2, 0]), 1, 0.25);
```

Transforms: evaluate `f(inverse(M) · p)` for rigid transforms and `s · f(p / s)` for a uniform scale.

## Usage (GLSL)

```ts
import { buildGlslLibrary, torus } from 'sdf-core';

const fragment = `#version 300 es
precision highp float;
${buildGlslLibrary({ primitives: ['torus', 'box'] })}
out vec4 color;
void main() { /* float d = sdTorus(p, 1.0, 0.25); */ }`;

torus.glsl;             // just one function
torus.glslFunctionName; // 'sdTorus'
```

## Primitives

| id | name | canonicalAxis | isExact | params (TS & GLSL order) |
|---|---|---|---|---|
| `sphere` | Sphere | isotropic | true | `radius` |
| `box` | Box | isotropic | true | `halfExtents` |
| `roundedBox` | Rounded Box | isotropic | true | `halfExtents`, `radius` |
| `torus` | Torus | Y | true | `majorRadius`, `minorRadius` |
| `capsule` | Capsule | Y | true | `halfHeight`, `radius` |
| `cylinder` | Cylinder | Y | true | `radius`, `halfHeight` |
| `cone` | Cone | Y | true | `radius`, `halfHeight` |
| `cappedCone` | Capped Cone (Frustum) | Y | true | `halfHeight`, `bottomRadius`, `topRadius` |
| `octahedron` | Octahedron | isotropic | true | `size` |
| `parallelepiped` | Parallelepiped | Y | true | `halfExtents`, `shearX`, `shearZ` |
| `hemisphere` | Hemisphere | Y | true | `radius` |
| `cutSphere` | Cut Sphere | Y | true | `radius`, `cutHeight` |
| `cutHollowSphere` | Cut Hollow Sphere (Bowl) | Y | true | `radius`, `cutHeight`, `halfThickness` |
| `tube` | Tube (Hollow Cylinder / Washer / Ring) | Y | true | `innerRadius`, `outerRadius`, `halfHeight` |
| `cappedTorus` | Capped Torus (Open Ring / Arc) | Y | true | `majorRadius`, `minorRadius`, `apertureAngle` |
| `roundCone` | Round Cone | Y | true | `bottomRadius`, `topRadius`, `height` |
| `roundedCylinder` | Rounded Cylinder | Y | true | `radius`, `edgeRadius`, `halfHeight` |
| `boxFrame` | Box Frame | isotropic | true | `halfExtents`, `barHalfThickness` |
| `hexPrism` | Hexagonal Prism | Y | true | `inradius`, `halfHeight` |
| `triPrism` | Triangular Prism | Y | true | `halfSide`, `halfHeight` |
| `pyramid` | Square Pyramid | Y | true | `halfWidth`, `height` |
| `link` | Chain Link | Y | true | `halfLength`, `majorRadius`, `minorRadius` |
| `solidAngle` | Solid Angle (Spherical Sector) | Y | true | `radius`, `halfAngle` |
| `ellipsoid` | Ellipsoid (bound) | isotropic | false | `radii` |
| `bicone` | Bicone | Y | true | `radius`, `halfHeight` |
| `deathStar` | Death Star | Y | true | `radius`, `cutRadius`, `separation` |
| `rhombicPrism` | Rhombic Prism | Y | true | `halfWidth`, `halfDepth`, `halfHeight`, `cornerRadius` |
| `starPrism` | Star Prism | Y | true | `outerRadius`, `points`, `angleDivisor`, `halfHeight` |
| `facetedGem` | Faceted Gem | Y | true | `girdleRadius`, `tableRadius`, `crownHeight`, `pavilionDepth`, `facets` |
| `spurGear` | Spur Gear | Y | true | `rootRadius`, `tipRadius`, `boreRadius`, `teeth`, `toothHalfAngleBase`, `toothHalfAngleTip`, `halfHeight` |
| `supertoroid` | Supertoroid (bound) | Y | false | `majorRadius`, `minorRadius`, `ringExponent`, `tubeExponent` |

Operations: `opUnion`, `opSubtraction` (a minus b), `opIntersection`, `opSmoothUnion`, `opSmoothSubtraction`,
`opSmoothIntersection` (quadratic polynomial smooth min/max, blend width `k`; smooth ops are bounds, not exact).

Falloff: `gaussianFalloff(d, sigma)`, `smoothstepFalloff(d, edge0, edge1)`, `linearClampFalloff(d, innerRadius, outerRadius)`.

## Scripts

```bash
npm run typecheck   # tsc --noEmit over src + tests
npm test            # vitest
npm run build       # emits dist/ (ESM + .d.ts)
npm run check:glsl  # compiles every GLSL snippet with glslangValidator (needs a build + glslang-tools)
```

## Sources & licence

Formulas are curated from Inigo Quilez's distance-function articles (MIT) and standard computational geometry;
the pyramid adds two exactness fixes and the parallelepiped is an original exact convex-polyhedron distance.
The bicone, death star, rhombus and star follow those sources (re-oriented to Y-up); the faceted gem and spur gear
are original exact distances, and the supertoroid is a bound that reduces to the torus at unit exponents.
See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md). Licensed MIT.
