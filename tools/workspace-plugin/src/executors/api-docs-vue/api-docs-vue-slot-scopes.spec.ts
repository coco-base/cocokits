import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { REPO, scratchArea } from '../api-docs-common/testing/scratch';
import type { ApiSlotJson } from '../api-docs-common/types';
import { extractVueApiDocs } from './extract';

const fixture = (name: string): string =>
  readFileSync(join(import.meta.dirname, 'fixtures', `slot-scopes-${name}.txt`), 'utf8');
const area = scratchArea('api-docs-vue-slot-scopes');

const same = (text: string): string => text;

function slots(
  name: string,
  changeVue: (text: string) => string = same,
  changeTypes: (text: string) => string = same,
): Record<string, ApiSlotJson> {
  const { project, tsConfig } = area.create(
    name,
    {
      'src/thing/Thing.vue': changeVue(fixture('Thing.vue')),
      'src/thing/thing.types.ts': changeTypes(fixture('thing.types.ts')),
      'src/state.ts': fixture('state.ts'),
      'src/thing/index.ts':
        "export { default as Thing } from './Thing.vue';\nexport type { ThingProps } from './thing.types';\n",
    },
    { compilerOptions: { strict: true, types: [], noEmit: true, paths: {} }, include: ['**/*.ts', '**/*.vue'] },
  );
  const found = extractVueApiDocs(REPO, project, tsConfig)[0]?.parts[0]?.slots ?? [];
  return Object.fromEntries(found.map((slot) => [slot.name, slot]));
}

afterEach(() => {
  area.clean();
});

describe('extractVueApiDocs: a slot typed by a named type', () => {
  it('writes the fields of a type imported from another module, with the name and the type of the argument', () => {
    const { cell } = slots('named');
    expect(cell).toMatchObject({
      letName: 'cell',
      letType: 'CellState',
      scope: [
        { name: 'text', type: 'string', description: 'The text of the cell.' },
        { name: 'selected', type: 'boolean', description: 'Whether the cell is chosen.' },
      ],
    });
    expect(cell).not.toHaveProperty('typeParams');
  });

  it('reads a type that the types file exports again, under the name the script gives it', () => {
    expect(slots('again')['head']).toMatchObject({
      letName: 'head',
      letType: 'Head',
      scope: [{ name: 'label', type: 'string', description: 'The label of the head.' }],
    });
  });

  it('writes the type argument in the fields of a generic type', () => {
    expect(slots('generic')['row']).toMatchObject({
      letName: 'row',
      letType: 'RowState<T>',
      scope: [{ name: 'values', type: 'readonly T[]' }],
      typeParams: [{ name: 'T', constraint: 'Record<string, unknown>', description: 'The type of one item.' }],
    });
  });

  it('keeps the fields of an object type without a name, with no letName', () => {
    const { list } = slots('literal');
    expect(list?.scope).toEqual([{ name: 'nodes', type: 'readonly T[]', description: 'The items to draw.' }]);
    expect(list).not.toHaveProperty('letName');
    expect(list?.typeParams?.map((param) => param.name)).toEqual(['T']);
  });

  it('says where you write a type parameter that has no @typeParam text', () => {
    const { list } = slots('no-tag', same, (text) => text.replace(' * @typeParam T - The type of one item.\n', ''));
    expect(list?.typeParams?.[0]?.description).toBe(
      'the type you write in its place in `ThingProps<T>`. It must be a `Record<string, unknown>`.',
    );
  });

  it('reads a type parameter that only the generic attribute names', () => {
    const { list } = slots('attribute', (text) =>
      text.replace(/generic="[^"]*"/, 'generic="U extends Record<string, unknown>"').replace(/\bT\b/g, 'U'),
    );
    expect(list?.scope?.[0]?.type).toBe('readonly U[]');
    expect(list?.typeParams).toEqual([
      {
        name: 'U',
        constraint: 'Record<string, unknown>',
        description: 'the type you write in its place in `Thing<U>`. It must be a `Record<string, unknown>`.',
      },
    ]);
  });

  it('fails on a parameter called props', () => {
    expect(() => slots('props', (text) => text.replace('cell?(cell: CellState)', 'cell?(props: CellState)'))).toThrow(
      /Thing\.cell: name the parameter "props" for what it holds/,
    );
  });

  it('fails on a type it cannot read', () => {
    expect(() => slots('unknown', (text) => text.replace('import type { CellState, ', 'import type { '))).toThrow(
      /Thing\.cell: the fields of the slot type "CellState" cannot be read/,
    );
  });
});
