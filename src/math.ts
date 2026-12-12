/** Internal scalar helpers that mirror GLSL built-ins exactly. Not part of the public API. */

export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(Math.max(x, lo), hi);
}

/** GLSL sign(): returns 0 for 0. */
export function sign(x: number): number {
  return x > 0 ? 1 : x < 0 ? -1 : 0;
}

/** GLSL mod(): x - y * floor(x / y). */
export function mod(x: number, y: number): number {
  return x - y * Math.floor(x / y);
}

export function length2(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
}

export function length3(x: number, y: number, z: number): number {
  return Math.sqrt(x * x + y * y + z * z);
}
