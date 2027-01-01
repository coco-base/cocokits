import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { REPO, scratchArea } from '../api-docs-common/testing/scratch';
import type { ApiDocJson, ApiSlotJson } from '../api-docs-common/types';
import { extractAngularApiDocs } from './extract';

const FIXTURE = readFileSync(join(import.meta.dirname, 'fixtures', 'template-slots.ts.txt'), 'utf8');
const area = scratchArea('api-docs-angular-slot-scopes');

function extract(name: string, change: (text: string) => string = (text) => text): ApiDocJson {
  const text = change(FIXTURE);
  if (name !== 'plain' && text === FIXTURE) throw new Error(`${name}: the change did not match the fixture`);
  const { project, tsConfig } = area.create(
    name,
    { 'thing/index.ts': text, 'thing/ng-package.json': '{ "lib": { "entryFile": "index.ts" } }\n' },
    {
      compilerOptions: { experimentalDecorators: true, strict: true, types: [], noEmit: true, paths: {} },
      angularCompilerOptions: { strictTemplates: true },
      include: ['**/*.ts'],
    },
  );
  const [doc] = extractAngularApiDocs(REPO, project, tsConfig);
  if (doc === undefined) throw new Error('no ApiDoc');
  return doc;
}

const slotOf = (doc: ApiDocJson, name: string): ApiSlotJson | undefined =>
  doc.parts[0]?.slots.find((slot) => slot.name === name);

afterAll(() => {
  area.clean();
});

describe('extractAngularApiDocs: the scope of a template slot', () => {
  // One extraction serves the cases that read the fixture as it is: the Angular compiler is slow to start.
  let cached: ApiDocJson | undefined;
  const slot = (name: string): ApiSlotJson | undefined => slotOf((cached ??= extract('plain')), name);

  it('writes an object $implicit of a named context as its fields, with its name and its type', () => {
    expect(slot('cell')).toMatchObject({
      letName: 'cell',
      letType: 'CellState',
      scope: [
        { name: 'text', type: 'string', description: 'The text of the cell.' },
        { name: 'selected', type: 'boolean', description: 'Whether the cell is chosen.' },
      ],
    });
    expect(slot('cell')).not.toHaveProperty('typeParams');
  });

  it('reads the named members of a context that is an alias of an object type, with no letName', () => {
    expect(slot('trigger')?.scope).toEqual([
      { name: 'label', type: 'string', description: 'The label of the trigger.' },
    ]);
    expect(slot('trigger')).not.toHaveProperty('letName');
  });

  it('writes the type arguments of a generic context, and lists the type parameter with its @typeParam text', () => {
    expect(slot('list')?.scope).toEqual([
      { name: 'values', type: 'readonly T[]', description: 'The values of the list.' },
      { name: 'count', type: 'number', description: 'The count of the values.' },
    ]);
    expect(slot('list')?.typeParams).toEqual([{ name: 'T', description: 'The type of a value.' }]);
  });

  it('writes an $implicit that is no object as one field with its name, and no letType', () => {
    expect(slot('title')).toMatchObject({
      letName: 'title',
      scope: [{ name: 'title', type: 'string', description: 'The title of the thing.' }],
    });
    expect(slot('title')).not.toHaveProperty('letType');
  });

  it('keeps the named members beside an $implicit as the fields, with letName and no letType', () => {
    expect(slot('row')).toMatchObject({
      letName: 'row',
      scope: [{ name: 'index', type: 'number', description: 'The position of the row.' }],
    });
    expect(slot('row')).not.toHaveProperty('letType');
  });

  it('writes the part that the own-attribute input of the template takes', () => {
    expect(slot('option')?.reference).toEqual({
      input: 'thingOption',
      part: 'thing.panel',
      description: 'The panel the option is in. It gives the option its type.',
    });
    expect(slot('cell')).not.toHaveProperty('reference');
  });

  it('says where you write a type parameter that has no @typeParam text', () => {
    expect(slot('option')?.scope?.[0]).toMatchObject({ name: 'item', type: 'T' });
    expect(slot('option')?.typeParams).toEqual([
      {
        name: 'T',
        description: 'the type you write in its place in `ThingOption<T>`. When not set, it is `string`.',
      },
    ]);
  });
});

describe('extractAngularApiDocs: problems of a template slot', () => {
  it('fails on an $implicit without @cckLet, and on one whose name is no name', () => {
    const missing = /Thing\.cell: the "\$implicit" of the context needs a "@cckLet <name>" tag/;
    expect(() => extract('no-let', (text) => text.replace('   * @cckLet cell\n', ''))).toThrow(missing);
    expect(() => extract('bad-let', (text) => text.replace('@cckLet cell', '@cckLet the cell'))).toThrow(missing);
  });

  it('fails on an own-attribute input typed by a class that is no part', () => {
    expect(() =>
      extract('no-part', (text) => text.replace("input<ThingPanel<T> | ''>('')", "input<ThingStore | ''>('')")),
    ).toThrow(/Thing\.option: the input "thingOption" takes the class "ThingStore", which is no part of "thing"/);
  });

  it('reads no reference from an own-attribute input that takes no class', () => {
    const doc = extract('plain-input', (text) => text.replace("input<ThingPanel<T> | ''>('')", "input<T | ''>('')"));
    expect(slotOf(doc, 'option')).not.toHaveProperty('reference');
  });
});

describe('extractAngularApiDocs: the name of an output', () => {
  const problem =
    /Thing: output "labelChange" pairs with the input "label"; a reason output is named for the value that changed, never after an input or model \(signals-and-inputs\.md\)/;

  const reasonOutput = (text: string): string =>
    text.replace('textChange = output<string>()', "labelChange = output<{ value: string; reason: 'user' }>()");

  it('fails on a reason output <x>Change beside an input x', () => {
    expect(() => extract('output-input', reasonOutput)).toThrow(problem);
  });

  it('accepts the output of a model, and a plain output that sends the value of its input for [(x)]', () => {
    expect(() =>
      extract('output-model', (text) => text.replace("readonly label = input('');", "readonly label = model('');")),
    ).not.toThrow();
    const pair = extract('output-pair', (text) => text.replace('textChange', 'labelChange'));
    expect(pair.parts[0]?.events.map((event) => event.name)).toEqual(['labelChange']);
  });
});
