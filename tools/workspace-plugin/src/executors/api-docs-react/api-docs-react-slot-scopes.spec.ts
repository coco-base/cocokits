import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { REPO, scratchArea } from '../api-docs-common/testing/scratch';
import type { ApiSlotJson } from '../api-docs-common/types';
import { extractReactApiDocs } from './extract';

const FIXTURE = readFileSync(join(import.meta.dirname, 'fixtures', 'slot-scopes.ts.txt'), 'utf8');
const area = scratchArea('api-docs-react-slot-scopes');

function slots(name: string, change: (text: string) => string = (text) => text): Record<string, ApiSlotJson> {
  const { project, tsConfig } = area.create(
    name,
    { 'src/thing/thing.ts': change(FIXTURE), 'src/thing/index.ts': "export { Thing } from './thing';\n" },
    {
      compilerOptions: { jsx: 'react-jsx', strict: true, types: [], noEmit: true, paths: {} },
      include: ['**/*.ts'],
    },
  );
  const found = extractReactApiDocs(REPO, project, tsConfig)[0]?.parts[0]?.slots ?? [];
  return Object.fromEntries(found.map((slot) => [slot.name, slot]));
}

afterEach(() => {
  area.clean();
});

describe('extractReactApiDocs: the argument of a render function slot', () => {
  it('writes an object argument as its fields, with its name and its type', () => {
    const { cell } = slots('object');
    expect(cell).toMatchObject({
      letName: 'cell',
      letType: 'CellState',
      scope: [{ name: 'text', type: 'string', description: 'The text of the cell.' }],
    });
    expect(cell).not.toHaveProperty('typeParams');
  });

  it('writes an argument that is no object as one field with its name, and no letType', () => {
    const { day } = slots('no-object');
    expect(day).toMatchObject({
      letName: 'day',
      scope: [{ name: 'day', type: 'Date', description: 'The day to draw.' }],
    });
    expect(day).not.toHaveProperty('letType');
  });

  it('keeps a type parameter and lists its @typeParam text', () => {
    const { item } = slots('type-param');
    expect(item).toMatchObject({ letName: 'item', scope: [{ name: 'item', type: 'T' }] });
    expect(item?.typeParams).toEqual([{ name: 'T', constraint: 'object', description: 'The type of one item.' }]);
  });

  it('writes the type argument in the fields of a generic argument type', () => {
    const { row } = slots('generic');
    expect(row).toMatchObject({
      letName: 'row',
      letType: 'RowState<T>',
      scope: [{ name: 'values', type: 'readonly T[]' }],
    });
    expect(row?.typeParams?.map((param) => param.name)).toEqual(['T']);
  });

  it('says where you write a type parameter that has no @typeParam text', () => {
    const { item } = slots('no-tag', (text) => text.replace(' * @typeParam T - The type of one item.\n', ''));
    expect(item?.typeParams?.[0]?.description).toBe(
      'the type you write in its place in `ThingProps<T>`. It must be a `object`.',
    );
  });

  it('writes no argument name on a slot that is a node only', () => {
    expect(slots('node')['icon']).not.toHaveProperty('letName');
  });

  it('fails on an argument that is taken apart in the type', () => {
    expect(() => slots('destructured', (text) => text.replace('(cell: CellState)', '({ text }: CellState)'))).toThrow(
      /Thing\.cell: name the parameter of the function type for what it holds/,
    );
  });
});
