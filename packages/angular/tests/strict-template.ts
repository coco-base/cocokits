import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/**
 * Compiles one host file with the Angular compiler and `strictTemplates`, in a scratch folder below an ignored
 * `tmp/` folder. Tests use it to detect template type errors. Each case removes its scratch folder, so test files can run side by side.
 */
const REPO = resolve(import.meta.dirname, '..', '..', '..');
const TMP = join(REPO, 'tmp', 'angular-strict-template');

/** Each case runs the Angular compiler on a scratch project, which takes seconds and more under load. */
export const COMPILE_TIMEOUT = 120_000;

const posix = (path: string): string => path.split('\\').join('/');

export function compileStrictTemplate(name: string, hostText: string): { ok: boolean; output: string } {
  const dir = join(TMP, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'host.ts'), hostText);
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({
      extends: posix(join(REPO, 'tsconfig.base.json')),
      compilerOptions: {
        strict: true,
        types: [],
        skipLibCheck: true,
        noEmit: true,
        experimentalDecorators: true,
        rootDir: posix(REPO),
      },
      include: ['host.ts'],
      angularCompilerOptions: { strictTemplates: true, strictInjectionParameters: true },
    }),
  );
  const script = join(REPO, 'node_modules', '@angular', 'compiler-cli', 'bundles', 'src', 'bin', 'ngc.js');
  const result = spawnSync(process.execPath, [script, '-p', join(dir, 'tsconfig.json')], {
    cwd: dirname(join(dir, 'tsconfig.json')),
    encoding: 'utf8',
  });
  rmSync(dir, { recursive: true, force: true });
  return { ok: result.status === 0, output: `${result.stdout}${result.stderr}` };
}
