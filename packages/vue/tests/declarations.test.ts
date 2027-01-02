// @vitest-environment node
/// <reference types="node" />
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '..');
const repo = resolve(root, '..', '..');
const out = mkdtempSync(join(tmpdir(), 'vue-d-ts-'));

// One whole vue-tsc run: about 47 s on a busy laptop, and more while the other packages are tested.
beforeAll(emitDeclarations, 300_000);

afterAll(() => {
  rmSync(out, { recursive: true, force: true });
});

function emitDeclarations(): void {
  const bin = join(repo, 'node_modules', '.bin', process.platform === 'win32' ? 'vue-tsc.cmd' : 'vue-tsc');
  const result = spawnSync(
    bin,
    [
      '-p',
      'tsconfig.lib.json',
      '--declaration',
      '--emitDeclarationOnly',
      '--noEmit',
      'false',
      '--outDir',
      out,
      '--rootDir',
      'src',
    ],
    { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' },
  );
  expect(result.status, result.stdout + result.stderr).toBe(0);
}

describe('the declaration emit of the model components', () => {
  // The model is declared as a wide `modelValue` prop and a narrow `update:modelValue` event (`useModel`), so a
  // `ref('')` binds with `v-model` and the event hands back the type the component emits.
  it.each([
    ['input/Input', 'string'],
    ['textarea/Textarea', 'string'],
    ['checkbox/Checkbox', 'boolean'],
    ['radio/Radio', 'boolean'],
    ['switch/Switch', 'boolean'],
  ])('types the update:modelValue event of %s', (file, emitted) => {
    const declaration = readFileSync(join(out, `${file}.vue.d.ts`), 'utf8');
    expect(declaration).toMatch(new RegExp(String.raw`"update:modelValue": \(\w+: ${emitted}\) => any`));
    expect(declaration).not.toContain('unknown[]');
  });

  it('types the update:modelValue event of SliderRoot as a number or a pair', () => {
    const declaration = readFileSync(join(out, 'slider/SliderRoot.vue.d.ts'), 'utf8');
    expect(declaration).toMatch(
      /"update:modelValue": \(\w+: (?:import\("\.\/slider\.types"\)\.)?SliderValueType\) => any/,
    );
    expect(declaration).not.toContain('unknown[]');
  });
});

// vue-tsc can skip the declaration of a component (a prop type its file does not export) and still exit with 0.
describe('the declaration emit of the entry points', () => {
  it('writes a declaration for every component an index names', () => {
    const named = readdirSync(out, { recursive: true, encoding: 'utf8' })
      .filter((file) => basename(file) === 'index.d.ts')
      .flatMap((index) =>
        [...readFileSync(join(out, index), 'utf8').matchAll(/from ['"](\.{1,2}\/[^'"]*\.vue)['"]/g)].map(([, from]) =>
          join(dirname(index), `${from}.d.ts`),
        ),
      );
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((file) => !existsSync(join(out, file)))).toEqual([]);
  });
});
