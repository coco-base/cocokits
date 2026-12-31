import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import executor from './executor';

let dir = '';

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'docs-data-values-'));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

function write(path: string, content: string): void {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), content);
}

interface Case {
  readonly attrName?: string;
  readonly values?: readonly (string | boolean)[];
  /** The doc comment of the option in the declaration file. */
  readonly doc?: string;
}

/** Runs the target for a fake built theme with one option, `button.look`, and gives the option it wrote, or the error. */
async function run({ attrName = 'look', values = ['a', 'b'], doc = '' }: Case): Promise<unknown> {
  write(
    'packages/t/package.json',
    JSON.stringify({ type: 'module', exports: { '.': { types: './dist/index.d.ts', default: './dist/index.js' } } }),
  );
  const option = JSON.stringify({ attrName, values, default: null });
  write(
    'packages/t/dist/index.js',
    `export const moodThemeConfig = { name: 'mood', components: { button: { look: ${option} } } };\nexport const modeCollections = [];\n`,
  );
  write('packages/t/dist/index.d.ts', `export { moodThemeConfig } from './config.js';\n`);
  write(
    'packages/t/dist/config.d.ts',
    `type ButtonOptions = Readonly<{\n${doc}\nlook: { attrName: string } }>;\n` +
      `export declare const moodThemeConfig: { name: 'mood'; components: { button: ButtonOptions } };\n`,
  );
  const context = {
    root: dir,
    projectName: 'theme-mood',
    projectsConfigurations: { projects: { 'theme-mood': { root: 'packages/t' } } },
  } as never;
  if (!(await executor({ source: 'theme' }, context)).success) return vi.mocked(console.error).mock.calls.join('\n');
  const written = JSON.parse(readFileSync(join(dir, 'dist/docs-data/theme-mood/theme.json'), 'utf8')) as {
    components: { button: { look: unknown } };
  };
  return written.components.button.look;
}

const DOC = '/**\n * @cckValue a - A full fill.\n * @cckValue b - A border.\n */';

describe('docs-data: the text of each value of a theme option', () => {
  it('reads the texts from the doc comment of the option', async () => {
    expect(await run({ doc: DOC })).toEqual({
      attrName: 'look',
      values: ['a', 'b'],
      default: null,
      valueTexts: [
        { value: 'a', description: 'A full fill.' },
        { value: 'b', description: 'A border.' },
      ],
    });
  });

  it.each<[string, Case, string]>([
    ['a value has no text', { doc: '/** @cckValue a - A full fill. */' }, 'button.look: no @cckValue for "b"'],
    ['true and false have none next to a word', { values: [true, 'a'] }, 'button.look: no @cckValue for "true", "a"'],
    ['a text names no value', { values: ['a'], doc: DOC }, 'button.look: @cckValue "b" is not one of the values'],
    ['a tag has another shape', { values: ['a'], doc: '/** @cckValue a */' }, 'needs the shape'],
    [
      'a text breaks the text rules',
      { values: ['a'], doc: '/** @cckValue a - It is simply a. */' },
      '"simply" is not allowed',
    ],
  ])('fails when %s', async (_name, option, message) => {
    expect(await run(option)).toContain(message);
  });

  it.each<[string, Case]>([
    ['a size', { attrName: 'size' }],
    ['a width', { attrName: 'width' }],
    ['a color family', { attrName: 'cck-color' }],
    ['true and false', { values: [true, false] }],
  ])('needs no text for %s', async (_name, option) => {
    expect(await run(option)).not.toHaveProperty('valueTexts');
  });
});
