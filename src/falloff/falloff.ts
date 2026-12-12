import type { SdfFalloffDefinition } from '../types.js';
import { clamp } from '../math.js';

/*
 * Distance-to-weight helpers for masking / blending. These are the ONLY place where values are
 * mapped into [0, 1]; primitives always return unbounded signed distances.
 */

/** Gaussian bell around the surface: exp(-d^2 / (2 sigma^2)). 1 on the surface, symmetric in d. */
export function gaussianFalloff(d: number, sigma: number): number {
  return Math.exp(-(d * d) / (2 * sigma * sigma));
}

/**
 * Smooth (Hermite) falloff on the SIGNED distance: 1 for d <= edge0, 0 for d >= edge1,
 * 1 - smoothstep(edge0, edge1, d) in between. Requires edge0 < edge1.
 */
export function smoothstepFalloff(d: number, edge0: number, edge1: number): number {
  const t = clamp((d - edge0) / (edge1 - edge0), 0, 1);
  return 1 - t * t * (3 - 2 * t);
}

/**
 * Linear falloff on the SIGNED distance: 1 for d <= innerRadius, 0 for d >= outerRadius,
 * linear in between. Requires innerRadius < outerRadius.
 */
export function linearClampFalloff(d: number, innerRadius: number, outerRadius: number): number {
  return 1 - clamp((d - innerRadius) / (outerRadius - innerRadius), 0, 1);
}

export const GLSL_GAUSSIAN_FALLOFF = `float gaussianFalloff(float d, float sigma) {
  return exp(-(d * d) / (2.0 * sigma * sigma));
}
`;

export const GLSL_SMOOTHSTEP_FALLOFF = `float smoothstepFalloff(float d, float edge0, float edge1) {
  float t = clamp((d - edge0) / (edge1 - edge0), 0.0, 1.0);
  return 1.0 - t * t * (3.0 - 2.0 * t);
}
`;

export const GLSL_LINEAR_CLAMP_FALLOFF = `float linearClampFalloff(float d, float innerRadius, float outerRadius) {
  return 1.0 - clamp((d - innerRadius) / (outerRadius - innerRadius), 0.0, 1.0);
}
`;

export const gaussianFalloffDefinition: SdfFalloffDefinition = {
  id: 'gaussian',
  name: 'Gaussian falloff',
  description: 'Bell-shaped weight centred on the surface (d = 0), width sigma.',
  formulaLatex: String.raw`w(d) = \exp\!\left(-\frac{d^2}{2\sigma^2}\right)`,
  args: ['d', 'sigma'],
  glslFunctionName: 'gaussianFalloff',
  glsl: GLSL_GAUSSIAN_FALLOFF,
  eval: (d = NaN, sigma = NaN) => gaussianFalloff(d, sigma),
};

export const smoothstepFalloffDefinition: SdfFalloffDefinition = {
  id: 'smoothstep',
  name: 'Smoothstep falloff',
  description: '1 inside d <= edge0, 0 beyond d >= edge1, Hermite-smooth in between.',
  formulaLatex: String.raw`t = \operatorname{clamp}\!\left(\frac{d - e_0}{e_1 - e_0}, 0, 1\right),\quad w(d) = 1 - t^2 (3 - 2t)`,
  args: ['d', 'edge0', 'edge1'],
  glslFunctionName: 'smoothstepFalloff',
  glsl: GLSL_SMOOTHSTEP_FALLOFF,
  eval: (d = NaN, edge0 = NaN, edge1 = NaN) => smoothstepFalloff(d, edge0, edge1),
};

export const linearClampFalloffDefinition: SdfFalloffDefinition = {
  id: 'linearClamp',
  name: 'Linear clamp falloff',
  description: '1 inside d <= innerRadius, 0 beyond d >= outerRadius, linear in between.',
  formulaLatex: String.raw`w(d) = 1 - \operatorname{clamp}\!\left(\frac{d - r_{\mathrm{in}}}{r_{\mathrm{out}} - r_{\mathrm{in}}}, 0, 1\right)`,
  args: ['d', 'innerRadius', 'outerRadius'],
  glslFunctionName: 'linearClampFalloff',
  glsl: GLSL_LINEAR_CLAMP_FALLOFF,
  eval: (d = NaN, innerRadius = NaN, outerRadius = NaN) => linearClampFalloff(d, innerRadius, outerRadius),
};
