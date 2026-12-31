import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckCheckboxGroupImports } from '@cocokits/angular/checkbox-group';
import { CckChipListImports } from '@cocokits/angular/chip-list';
import { CckFileUploadImports } from '@cocokits/angular/file-upload';
import { CckInputImports } from '@cocokits/angular/input';
import { CckNumberFieldImports } from '@cocokits/angular/number-field';
import { CckRadioImports } from '@cocokits/angular/radio';
import { CckRadioGroupImports } from '@cocokits/angular/radio-group';
import { CckSelectImports } from '@cocokits/angular/select';
import { CckSliderImports } from '@cocokits/angular/slider';
import { CckSwitchImports } from '@cocokits/angular/switch';
import { CckTextareaImports } from '@cocokits/angular/textarea';
import { CckToggleImports } from '@cocokits/angular/toggle';
import { CckToggleGroupImports } from '@cocokits/angular/toggle-group';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const imports = [
  ...CckAutocompleteImports,
  ...CckCheckboxImports,
  ...CckCheckboxGroupImports,
  ...CckChipListImports,
  ...CckFileUploadImports,
  ...CckInputImports,
  ...CckNumberFieldImports,
  ...CckRadioImports,
  ...CckRadioGroupImports,
  ...CckSelectImports,
  ...CckSliderImports,
  ...CckSwitchImports,
  ...CckTextareaImports,
  ...CckToggleImports,
  ...CckToggleGroupImports,
];

const select = '<cck-select-option value="a">a</cck-select-option><cck-select-option value="b">b</cck-select-option>';
const panel = (multiple: string): string =>
  `<cck-autocomplete #panel="cckAutocomplete" ${multiple}></cck-autocomplete>`;
const VALUE = '[(value)]="value" (valueChangeDetails)="tell($event.value)"';
const CHECKED = '[(checked)]="value" (checkedChangeDetails)="tell($event.value)"';
const PICKED = '[(value)]="value" (selectionChange)="tell($event.value)"';
/** The Autocomplete has no output with details: its model is the only event. */
const MODEL = '[value]="value()" (valueChange)="value.set($event); tell($event)"';

/** Name, markup with `$` for the bindings, the bindings, the value at the start, another value. */
type Row = readonly [string, string, string, unknown, unknown];
const rows: readonly Row[] = [
  ['input', '<input cckInput $ />', VALUE, 'a', 'b'],
  ['textarea', '<textarea cckTextarea $></textarea>', VALUE, 'a', 'b'],
  ['checkbox', '<cck-checkbox $>x</cck-checkbox>', CHECKED, false, true],
  ['switch', '<cck-switch $>x</cck-switch>', CHECKED, false, true],
  ['radio', '<cck-radio $>x</cck-radio>', CHECKED, false, true],
  [
    'radio group',
    '<cck-radio-group $><cck-radio submitValue="a">a</cck-radio><cck-radio submitValue="b">b</cck-radio></cck-radio-group>',
    VALUE,
    'a',
    'b',
  ],
  [
    'checkbox group',
    '<cck-checkbox-group $><cck-checkbox submitValue="a">a</cck-checkbox><cck-checkbox submitValue="b">b</cck-checkbox></cck-checkbox-group>',
    VALUE,
    ['a'],
    ['b'],
  ],
  [
    'toggle group',
    '<cck-toggle-group $><button cckToggle value="a">a</button><button cckToggle value="b">b</button></cck-toggle-group>',
    VALUE,
    'a',
    'b',
  ],
  [
    'toggle group, several values',
    '<cck-toggle-group multiple $><button cckToggle value="a">a</button><button cckToggle value="b">b</button></cck-toggle-group>',
    VALUE,
    ['a'],
    ['b'],
  ],
  ['select', `<cck-select $>${select}</cck-select>`, PICKED, 'a', 'b'],
  ['select, several values', `<cck-select multiple $>${select}</cck-select>`, PICKED, ['a'], ['b']],
  ['autocomplete', `<input [cckAutocomplete]="panel" $ />${panel('')}`, MODEL, 'a', 'b'],
  ['autocomplete, several values', `<input [cckAutocomplete]="panel" $ />${panel('multiple')}`, MODEL, ['a'], ['b']],
  ['chip list', '<cck-chip-list $ />', VALUE, ['a'], ['b']],
  ['number field', '<cck-number-field $><input cckNumberFieldInput /></cck-number-field>', VALUE, 1, 2],
  ['slider', '<cck-slider $><input cckSliderThumb aria-label="x" /></cck-slider>', VALUE, 1, 2],
];

async function setup(markup: string, bindings: string, start?: unknown) {
  const value = signal(start);
  const reports: unknown[] = [];
  const tell = (next: unknown): void => {
    reports.push(next);
  };
  const { container, fixture } = await render(
    `<form>${markup.replace('$', () => `aria-label="x" ${bindings}`)}</form>`,
    { imports, componentProperties: { value, tell } },
  );
  await fixture.whenStable();
  const reset = async (): Promise<unknown[]> => {
    container.querySelector('form')?.reset();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    return reports.splice(0);
  };
  const write = async (next: unknown): Promise<void> => {
    value.set(next);
    await fixture.whenStable();
  };
  return { reset, write };
}

describe.each(rows)('a form reset of the %s', (_name, markup, bindings, start, other) => {
  it.each([
    ['a value', start],
    ['no value', undefined],
    ['null', null],
  ])('reports the change once, from %s at the start', async (_start, first) => {
    const { reset, write } = await setup(markup, bindings, first);
    expect(await reset()).toEqual([]);
    await write(other);
    expect(await reset()).toHaveLength(1);
    expect(await reset()).toEqual([]);
  });
});

it('a form reset of an empty file upload reports nothing', async () => {
  const { reset } = await setup(
    '<cck-file-upload $><button cckFileUploadTrigger>x</button></cck-file-upload>',
    '(valueChangeDetails)="tell($event.value)"',
  );
  expect(await reset()).toEqual([]);
});
