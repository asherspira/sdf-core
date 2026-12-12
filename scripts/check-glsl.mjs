#!/usr/bin/env node
// Compiles every sdf-core GLSL snippet as a GLSL ES 3.00 fragment shader with glslangValidator
// (Khronos reference compiler). Requires a prior `npm run build` and glslangValidator on PATH
// (e.g. `apt install glslang-tools`). Exits non-zero on any compile error.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SDF_FALLOFFS, SDF_OPERATIONS, SDF_PRIMITIVES, buildGlslLibrary } from '../dist/index.js';

const dir = mkdtempSync(join(tmpdir(), 'sdf-core-glsl-'));
const header = '#version 300 es\nprecision highp float;\nout vec4 fragColor;\n';

function compile(name, body, mainExpr) {
  const file = join(dir, name + '.frag');
  writeFileSync(file, header + body + '\nvoid main() {\n  vec3 p = vec3(gl_FragCoord.xy * 0.01, 0.25);\n  fragColor = vec4(' + mainExpr + ');\n}\n');
  execFileSync('glslangValidator', [file], { stdio: 'pipe' });
}

let failures = 0;
const run = (name, body, expr) => {
  try {
    compile(name, body, expr);
    console.log('ok   ' + name);
  } catch (err) {
    failures++;
    console.error('FAIL ' + name + '\n' + String(err.stdout ?? err));
  }
};

for (const def of SDF_PRIMITIVES) {
  const lit = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
  const args = def.params.map((m) => (m.type === 'vec3' ? 'vec3(' + m.default.map(lit).join(', ') + ')' : lit(m.default)));
  run(def.id, def.glsl, def.glslFunctionName + '(p, ' + args.join(', ') + ')');
}
const opsGlsl = SDF_OPERATIONS.map((o) => o.glsl).join('\n');
for (const op of SDF_OPERATIONS) run('op-' + op.id, opsGlsl, op.glslFunctionName + '(' + op.args.map(() => 'p.x').join(', ') + ')');
for (const fo of SDF_FALLOFFS) run('falloff-' + fo.id, fo.glsl, fo.glslFunctionName + '(p.x, ' + fo.args.slice(1).map((_, i) => String(i + 1) + '.0').join(', ') + ')');
run('full-library', buildGlslLibrary(), 'sdSphere(p, 1.0)');

if (failures) {
  console.error(failures + ' GLSL compile failure(s)');
  process.exit(1);
}
console.log('All GLSL snippets compile as GLSL ES 3.00.');
