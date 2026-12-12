import { describe, expect, it } from 'vitest';
import {
  SDF_FALLOFFS,
  SDF_OPERATIONS,
  SDF_PRIMITIVES,
  buildGlslLibrary,
  evaluateSdf,
  getDefaultParams,
  yUpToZUp,
  zUpToYUp,
} from '../src/index.js';
import type { Vec3 } from '../src/index.js';

/** Extracts "float NAME(type name, ...)" argument list from GLSL. */
function glslSignature(glsl: string, name: string): { type: string; name: string }[] {
  const m = new RegExp('float\\s+' + name + '\\s*\\(([^)]*)\\)\\s*\\{').exec(glsl);
  if (!m) throw new Error('signature for ' + name + ' not found');
  return m[1]!.split(',').map((s) => {
    const [type, argName] = s.trim().split(/\s+/);
    return { type: type!, name: argName! };
  });
}

/** Integer literals like "2" (GLSL ES 3.00 has no implicit int->float conversion). */
function integerLiterals(glsl: string): string[] {
  const code = glsl.replace(/\/\/.*$/gm, '');
  return code.match(/(?<![\w.])\d+(?![\w.])/g) ?? [];
}

const RESERVED = ['input', 'output', 'sample', 'smooth', 'flat', 'centroid', 'filter', 'active', 'common', 'partition', 'texture', 'precision', 'half', 'fixed', 'long', 'short', 'double', 'cast', 'namespace', 'using', 'inline', 'noinline', 'public', 'static', 'extern', 'external', 'interface', 'superp', 'sizeof', 'union', 'enum', 'typedef', 'template', 'this', 'packed', 'goto', 'volatile', 'asm', 'class', 'resource'];

describe('primitive metadata schema', () => {
  it.each(SDF_PRIMITIVES.map((d) => [d.id, d] as const))('%s is complete and self-consistent', (_id, def) => {
    expect(typeof def.id).toBe('string');
    expect(def.name.length).toBeGreaterThan(0);
    expect(def.description.length).toBeGreaterThan(0);
    expect(def.coordinateSystem).toBe('Y-UP-RH');
    expect(typeof def.isExact).toBe('boolean');
    expect(def.formulaLatex.length).toBeGreaterThan(10);
    expect(def.formulaLatex).toContain('f');
    expect(Array.isArray(def.constraints)).toBe(true);
    expect(def.params.length).toBeGreaterThan(0);
    const keys = new Set<string>();
    for (const meta of def.params) {
      expect(keys.has(meta.key)).toBe(false);
      keys.add(meta.key);
      expect(['float', 'vec3']).toContain(meta.type);
      expect(meta.label.length).toBeGreaterThan(0);
      expect(meta.description.length).toBeGreaterThan(0);
      expect(meta.step).toBeGreaterThan(0);
      expect(meta.max).toBeGreaterThan(meta.min);
      const values = meta.type === 'vec3' ? [...meta.default] : [meta.default];
      expect(values.length).toBe(meta.type === 'vec3' ? 3 : 1);
      for (const v of values) {
        expect(v).toBeGreaterThanOrEqual(meta.min);
        expect(v).toBeLessThanOrEqual(meta.max);
      }
      expect(/^(position|pos|offset|center|centre|rotation|rot|scale|translation|matrix|quat)/i.test(meta.key)).toBe(false);
    }
  });

  it.each(SDF_PRIMITIVES.map((d) => [d.id, d] as const))('%s GLSL signature matches params (names, order, types)', (_id, def) => {
    const sig = glslSignature(def.glsl, def.glslFunctionName);
    expect(sig[0]).toEqual({ type: 'vec3', name: 'p' });
    expect(sig.slice(1)).toEqual(def.params.map((m) => ({ type: m.type, name: m.key })));
    expect(def.glslFunctionName).toMatch(/^sd[A-Z]/);
  });

  it.each(SDF_PRIMITIVES.map((d) => [d.id, d] as const))('%s GLSL uses float literals, no reserved words, no clamping to [0,1]', (_id, def) => {
    expect(integerLiterals(def.glsl)).toEqual([]);
    expect(def.glsl).not.toMatch(/#version|precision /);
    for (const word of RESERVED) expect(def.glsl).not.toMatch(new RegExp('\\b' + word + '\\b'));
    expect(def.glsl).not.toMatch(/return\s+clamp\(|return\s+saturate\(/);
    const opens = (def.glsl.match(/\{/g) ?? []).length;
    const closes = (def.glsl.match(/\}/g) ?? []).length;
    expect(opens).toBe(closes);
    const po = (def.glsl.match(/\(/g) ?? []).length;
    const pc = (def.glsl.match(/\)/g) ?? []).length;
    expect(po).toBe(pc);
  });

  it('getDefaultParams / evaluateSdf build params from metadata', () => {
    for (const def of SDF_PRIMITIVES) {
      const params = getDefaultParams(def);
      expect(Object.keys(params)).toEqual(def.params.map((m) => m.key));
      expect(evaluateSdf(def, [0.1, 0.2, 0.3])).toBe(def.eval([0.1, 0.2, 0.3], params));
    }
  });
});

describe('operation and falloff metadata', () => {
  it.each([...SDF_OPERATIONS, ...SDF_FALLOFFS].map((d) => [d.id, d] as const))('%s GLSL signature matches args', (_id, def) => {
    const sig = glslSignature(def.glsl, def.glslFunctionName);
    expect(sig).toEqual(def.args.map((a) => ({ type: 'float', name: a })));
    expect(integerLiterals(def.glsl)).toEqual([]);
    expect(def.formulaLatex.length).toBeGreaterThan(5);
  });
});

describe('GLSL library builder', () => {
  it('concatenates everything with unique function names', () => {
    const lib = buildGlslLibrary();
    const names = [...lib.matchAll(/^float\s+(\w+)\s*\(/gm)].map((m) => m[1]);
    expect(new Set(names).size).toBe(names.length);
    for (const def of SDF_PRIMITIVES) expect(lib).toContain(def.glsl);
    expect(names).toContain('opSmoothUnion');
    expect(names).toContain('gaussianFalloff');
  });

  it('respects subsets and rejects unknown ids', () => {
    const lib = buildGlslLibrary({ primitives: ['sphere'], operations: false, falloff: false });
    expect(lib).toContain('sdSphere');
    expect(lib).not.toContain('sdBox');
    expect(lib).not.toContain('opUnion');
    expect(() => buildGlslLibrary({ primitives: ['nope'] })).toThrow();
  });
});

describe('Z-up interop', () => {
  it('zUpToYUp is (x, z, -y) and round-trips', () => {
    const p: Vec3 = [1, 2, 3];
    expect(zUpToYUp(p)).toEqual([1, 3, -2]);
    expect(yUpToZUp(zUpToYUp(p))).toEqual([1, 2, 3]);
    // Z-up "up" (0,0,1) becomes Y-up "up" (0,1,0); Z-up "forward" +Y becomes -Z (away from viewer)
    expect(zUpToYUp([0, 0, 1])).toEqual([0, 1, -0]);
    expect(zUpToYUp([0, 1, 0])).toEqual([0, 0, -1]);
  });
});
