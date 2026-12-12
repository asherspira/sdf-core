import type { AnySdfDefinition } from './types.js';
import { sphere, box, roundedBox, torus, capsule, cylinder, cone, cappedCone, octahedron, parallelepiped, hemisphere, cutSphere, cutHollowSphere, tube, cappedTorus, roundCone, roundedCylinder, boxFrame, hexPrism, triPrism, pyramid, link, solidAngle, ellipsoid, bicone, deathStar, rhombicPrism, starPrism, facetedGem, spurGear, supertoroid } from './primitives/index.js';

/** All primitives keyed by id. */
export const SDF_PRIMITIVE_REGISTRY = {
  sphere,
  box,
  roundedBox,
  torus,
  capsule,
  cylinder,
  cone,
  cappedCone,
  octahedron,
  parallelepiped,
  hemisphere,
  cutSphere,
  cutHollowSphere,
  tube,
  cappedTorus,
  roundCone,
  roundedCylinder,
  boxFrame,
  hexPrism,
  triPrism,
  pyramid,
  link,
  solidAngle,
  ellipsoid,
  bicone,
  deathStar,
  rhombicPrism,
  starPrism,
  facetedGem,
  spurGear,
  supertoroid,
} as const;

export type SdfPrimitiveId = keyof typeof SDF_PRIMITIVE_REGISTRY;

/** All primitives as an array (registry order). */
export const SDF_PRIMITIVES: readonly AnySdfDefinition[] = Object.values(SDF_PRIMITIVE_REGISTRY);

/** Look up a primitive by id; undefined when unknown. */
export function getSdfPrimitive(id: string): AnySdfDefinition | undefined {
  return Object.prototype.hasOwnProperty.call(SDF_PRIMITIVE_REGISTRY, id)
    ? (SDF_PRIMITIVE_REGISTRY as Record<string, AnySdfDefinition>)[id]
    : undefined;
}
