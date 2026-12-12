import type { Vec3 } from '../src/index.js';

/** Hand-picked points (for DEFAULT params) with analytically known classification. */
export interface PrimitiveFixture {
  readonly surface: readonly Vec3[];
  readonly interior: readonly Vec3[];
  readonly exterior: readonly Vec3[];
  /** Half size of the cube used for random sampling. */
  readonly extent: number;
}

const S3 = Math.sqrt(3);
const SQ2 = Math.SQRT1_2;
const dsA = (1 - 0.75 * 0.75 + 0.9 * 0.9) / (2 * 0.9);
const dsB = Math.sqrt(1 - dsA * dsA);
const stE = Math.pow(2, -0.5 * 0.55);
const stOuterS = (1 + stE * 0.32) * stE;
const stInnerS = (1 - stE * 0.32) * stE;
const stMidS = stE;
const stY = stE * 0.32;
const gemPhi = Math.PI / 8;
const gemCircum = 0.9 / Math.cos(gemPhi);

export const FIXTURES: Record<string, PrimitiveFixture> = {
  sphere: { surface: [[1, 0, 0], [0, -1, 0], [0, 0, 1], [0.6, 0.8, 0]], interior: [[0, 0, 0], [0.5, 0.2, 0.1]], exterior: [[1.5, 0, 0], [0, 0, -2]], extent: 2 },
  box: { surface: [[1, 0, 0], [0, 0.5, 0], [0, 0, -0.75], [1, 0.5, 0.75], [-1, -0.2, 0.3]], interior: [[0, 0, 0], [0.9, 0.4, 0.6]], exterior: [[1.1, 0, 0], [0, 0.6, 0], [2, 2, 2]], extent: 2 },
  roundedBox: { surface: [[1, 0, 0], [0, 0.5, 0], [0, 0, 0.75], [0.8 + 0.2 / S3, 0.3 + 0.2 / S3, 0.55 + 0.2 / S3]], interior: [[0, 0, 0], [0.9, 0.4, 0.6]], exterior: [[1, 0.5, 0.75], [1.1, 0, 0]], extent: 2 },
  torus: { surface: [[1.25, 0, 0], [0, 0, 0.75], [1, 0.25, 0], [-1, -0.25, 0]], interior: [[1, 0, 0], [0, 0.1, -1]], exterior: [[0, 0, 0], [0, 1, 0], [1.3, 0, 0]], extent: 1.8 },
  capsule: { surface: [[0.3, 0, 0], [0, 0.8, 0], [0, -0.8, 0], [0, 0, 0.3], [0.3, 0.5, 0]], interior: [[0, 0, 0], [0, 0.7, 0]], exterior: [[0, 0.9, 0], [0.4, 0, 0]], extent: 1.5 },
  cylinder: { surface: [[0.5, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -0.5], [0.5, 1, 0]], interior: [[0, 0, 0], [0, 0.9, 0], [0.4, -0.9, 0]], exterior: [[0.6, 0, 0], [0, 1.1, 0], [0.5, 1.1, 0]], extent: 1.6 },
  cone: { surface: [[0, -0.8, 0], [0, 0.8, 0], [0.6, -0.8, 0], [0.3, 0, 0], [0, 0, -0.3]], interior: [[0, 0, 0], [0, 0.7, 0], [0.5, -0.75, 0]], exterior: [[0, 0.9, 0], [0, -0.9, 0], [0.35, 0, 0]], extent: 1.5 },
  octahedron: { surface: [[1, 0, 0], [0, -1, 0], [1 / 3, 1 / 3, 1 / 3], [0.5, 0, -0.5]], interior: [[0, 0, 0], [0.3, 0.3, 0.3]], exterior: [[0.5, 0.5, 0.5], [1.1, 0, 0]], extent: 1.6 },
  parallelepiped: { surface: [[0.3, 0.6, 0.15], [-0.3, -0.6, -0.15], [0.8, 0, 0], [1.1, 0.6, 0.65], [0, 0, 0.5]], interior: [[0, 0, 0], [0.27, 0.54, 0.135], [-0.5, -0.5, -0.1]], exterior: [[0, 0.7, 0], [0.9, 0, 0], [0, 0, 0.6], [-0.6, 0.6, 0]], extent: 1.8 },
  hemisphere: { surface: [[0, 0.5, 0], [0, -0.5, 0], [1, -0.5, 0], [0.6, 0.3, 0], [0.3, -0.5, -0.3]], interior: [[0, 0, 0], [0, 0.4, 0], [0.9, -0.45, 0]], exterior: [[0, -0.6, 0], [0, 0.6, 0], [0.9, 0, 0]], extent: 1.6 },
  cutSphere: { surface: [[0, 1, 0], [0, -0.4, 0], [Math.sqrt(0.84), -0.4, 0], [1, 0, 0]], interior: [[0, 0, 0], [0, -0.35, 0]], exterior: [[0, -0.5, 0], [0, 1.1, 0], [0.95, -0.45, 0]], extent: 1.6 },
  cutHollowSphere: { surface: [[0, -1.05, 0], [0, -0.95, 0], [1.05, 0, 0], [0.95, 0, 0], [Math.sqrt(0.75), 0.55, 0]], interior: [[0, -1, 0], [1, 0, 0], [-0.8, -0.6, 0]], exterior: [[0, 0, 0], [0, 1, 0], [0, -1.2, 0]], extent: 1.6 },
  tube: { surface: [[0.8, 0, 0], [0.6, 0, 0], [0, 0.3, 0.7], [0.7, -0.3, 0]], interior: [[0.7, 0, 0], [0, 0, -0.7]], exterior: [[0, 0, 0], [0, 0.5, 0], [0.9, 0, 0], [0.7, 0.4, 0]], extent: 1.3 },
  cappedTorus: { surface: [[0, 0, 1.2], [0, 0, 0.8], [0, 0.2, 1], [Math.sin(2) + 0.2 * Math.cos(2), 0, Math.cos(2) - 0.2 * Math.sin(2)]], interior: [[0, 0, 1], [Math.sin(1), 0, Math.cos(1)], [-Math.sin(1.9), 0.05, Math.cos(1.9)]], exterior: [[0, 0, -1], [0, 0, 0], [0, 0.25, 1]], extent: 1.6 },
  cappedCone: { surface: [[0, 0.8, 0], [0, -0.8, 0], [0.45, 0, 0], [0.3, 0.8, 0], [0.6, -0.8, 0]], interior: [[0, 0, 0], [0.4, -0.7, 0]], exterior: [[0.5, 0, 0], [0, 0.9, 0], [0.35, 0.8, 0]], extent: 1.5 },
  roundCone: { surface: [[0, -1, 0], [0, 0.7, 0], [0.5, -0.5, 0]], interior: [[0, 0, 0], [0, 0.6, 0]], exterior: [[0, 0.75, 0], [0, -1.05, 0], [0.6, -0.5, 0]], extent: 1.5 },
  roundedCylinder: { surface: [[0.6, 0, 0], [0, 0.8, 0], [0, -0.8, 0], [0.45 + 0.15 * SQ2, 0.65 + 0.15 * SQ2, 0]], interior: [[0, 0, 0], [0.55, 0.7, 0]], exterior: [[0.6, 0.8, 0], [0.7, 0, 0]], extent: 1.5 },
  boxFrame: { surface: [[1, 0.8, 0], [1, 0, 0.6], [0.9, 0.8, 0], [0, 0.8, 0.6]], interior: [[0.95, 0.75, 0], [0.95, 0, 0.55], [0, 0.75, 0.55]], exterior: [[0, 0, 0], [1, 0, 0], [1.1, 0.8, 0], [0.85, 0.7, 0]], extent: 1.5 },
  hexPrism: { surface: [[0, 0, 0.5], [0, 0.7, 0], [0, -0.7, 0.2], [1 / (2 * Math.cos(Math.PI / 6)), 0, 0]], interior: [[0, 0, 0], [0.5, 0, 0], [0, 0.6, 0.45]], exterior: [[0, 0, 0.55], [0.6, 0, 0], [0, 0.75, 0]], extent: 1.3 },
  triPrism: { surface: [[0, 0, -0.5 / S3], [0, 0, 1 / S3], [0.5, 0, -0.5 / S3], [0, 0.7, 0]], interior: [[0, 0, 0], [0, 0.6, 0.4]], exterior: [[0, 0, -0.35], [0, 0, 0.6], [0, 0.75, 0], [0.4, 0, 0.2]], extent: 1.2 },
  pyramid: { surface: [[0, 0.5, 0], [0, -0.5, 0], [0.5, -0.5, 0.5], [0.25, 0, 0], [0, 0, -0.25]], interior: [[0, 0, 0], [0, -0.45, 0], [0.4, -0.45, 0.4]], exterior: [[0, 0.6, 0], [0, -0.6, 0], [0.3, 0, 0]], extent: 1.3 },
  link: { surface: [[0.62, 0, 0], [0.38, 0, 0], [0, 1.02, 0], [0.5, 0, 0.12]], interior: [[0.5, 0, 0], [0, 0.9, 0], [-0.5, -0.3, 0.05]], exterior: [[0, 0, 0], [0, 1.1, 0], [0.5, 0, 0.2]], extent: 1.5 },
  solidAngle: { surface: [[0, 1, 0], [0, 0, 0], [0.5 * Math.sin(0.6), 0.5 * Math.cos(0.6), 0], [0, 0.8, -0.8 * Math.tan(0.6)]], interior: [[0, 0.5, 0], [0.3, 0.6, 0]], exterior: [[0, -0.5, 0], [0.5, 0.3, 0], [0, 1.1, 0]], extent: 1.5 },
  ellipsoid: { surface: [[1, 0, 0], [0, 0.6, 0], [0, 0, -0.4], [0.6, 0.48, 0]], interior: [[0, 0, 0], [0.5, 0.2, 0.1]], exterior: [[1.1, 0, 0], [0, 0.7, 0], [0, 0, 0.5]], extent: 1.5 },
  bicone: { surface: [[0, 0.9, 0], [0, -0.9, 0], [0.6, 0, 0], [0, 0, -0.6], [0.3, 0.45, 0]], interior: [[0, 0, 0], [0.1, 0.2, 0]], exterior: [[0, 1.1, 0], [0.8, 0, 0], [0.5, 0.6, 0]], extent: 1.6 },
  deathStar: { surface: [[0, -1, 0], [1, 0, 0], [0, 0, -1], [0, 0.15, 0], [dsB, dsA, 0]], interior: [[0, 0, 0], [0, -0.3, 0]], exterior: [[0, 1.4, 0], [1.3, 0, 0], [0, 0.95, 0]], extent: 1.8 },
  rhombicPrism: { surface: [[0.96, 0, 0], [-0.96, 0, 0], [0, 0, 0.61], [0, 0.6, 0], [0, -0.6, 0], [0.96, 0.6, 0]], interior: [[0, 0, 0], [0.2, 0.1, 0.1]], exterior: [[1.3, 0, 0], [0, 0.8, 0], [0, 0, 0.9]], extent: 1.6 },
  starPrism: { surface: [[0, 0, 0.85], [0.85 * Math.sin((2 * Math.PI) / 5), 0, 0.85 * Math.cos((2 * Math.PI) / 5)], [0, 0.55, 0], [0, -0.55, 0]], interior: [[0, 0, 0], [0, 0.2, 0.2]], exterior: [[0, 0, 1.1], [0, 0.8, 0], [1.2, 0, 0]], extent: 1.4 },
  facetedGem: { surface: [[0, 0.55, 0], [0, -0.55, 0], [0, 0.23, 0.9], [0, 0.55, 0.5], [gemCircum * Math.sin(gemPhi), 0.23, gemCircum * Math.cos(gemPhi)]], interior: [[0, 0, 0], [0, 0.3, 0.15]], exterior: [[0, 0.8, 0], [0, -0.8, 0], [0, 0.23, 1.3]], extent: 1.5 },
  spurGear: { surface: [[0, 0, 1], [0, 0, 0.28], [0, 0.26, 0.5], [0.7 * Math.sin(Math.PI / 10), 0, 0.7 * Math.cos(Math.PI / 10)]], interior: [[0, 0, 0.5], [0, 0.1, 0.85]], exterior: [[0, 0, 0], [0, 0, 1.35], [0, 0.5, 0.5]], extent: 1.25 },
  supertoroid: { surface: [[stOuterS, stY, stOuterS], [stInnerS, stY, stInnerS], [stMidS, 0.32, stMidS], [stOuterS, -stY, stOuterS]], interior: [[stMidS, 0, stMidS], [stMidS, 0.05, stMidS]], exterior: [[0, 0, 0], [0, 1.2, 0], [1.7, 0, 0]], extent: 1.8 },
};
