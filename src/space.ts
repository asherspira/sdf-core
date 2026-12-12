import type { Vec3 } from './types.js';

/** Z-up right-handed point (x, y, z) -> sdf-core Y-UP-RH point (x, z, -y). */
export function zUpToYUp(p: Vec3): Vec3 {
  return [p[0], p[2], -p[1]];
}

/** sdf-core Y-UP-RH point (x, y, z) -> Z-up right-handed point (x, -z, y). Inverse of zUpToYUp. */
export function yUpToZUp(p: Vec3): Vec3 {
  return [p[0], -p[2], p[1]];
}
