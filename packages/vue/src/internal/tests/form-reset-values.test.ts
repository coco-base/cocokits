// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, shallowRef, type Component } from 'vue';
import { AutocompleteInput, AutocompleteRoot } from '../../autocomplete';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup } from '../../checkbox-group';
import { ChipList } from '../../chip-list';
import { FileUploadRoot, FileUploadTrigger } from '../../file-upload';
import { Input } from '../../input';
import { NumberFieldInput, NumberFieldRoot } from '../../number-field';
import { Radio } from '../../radio';
import { RadioGroup } from '../../radio-group';
import { SelectRoot, SelectTrigger, SelectValue } from '../../select';
import { SliderRoot, SliderThumb } from '../../slider';
import { Switch } from '../../switch';
import { Textarea } from '../../textarea';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../../toggle-group';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const children =
  (tag: unknown): (() => unknown[]) =>
  () =>
    ['a', 'b'].map((value) => h(tag as Component, { value, 'aria-label': value }));
const autocomplete = (): unknown[] => [h(AutocompleteInput, { 'aria-label': 'x' })];
const select = (): unknown[] => [h(SelectTrigger, { 'aria-label': 'x' }, () => [h(SelectValue)])];

/** Name, component, props, children, the value at the start, another value. */
type Row = readonly [string, unknown, object, (() => unknown[]) | undefined, unknown, unknown];
const rows: readonly Row[] = [
  ['Input', Input, {}, undefined, 'a', 'b'],
  ['Textarea', Textarea, {}, undefined, 'a', 'b'],
  ['Checkbox', Checkbox, {}, () => ['x'], false, true],
  ['Switch', Switch, {}, () => ['x'], false, true],
  ['Radio', Radio, {}, () => ['x'], false, true],
  ['RadioGroup', RadioGroup, {}, children(Radio), 'a', 'b'],
  ['CheckboxGroup', CheckboxGroup, {}, children(Checkbox), ['a'], ['b']],
  ['ToggleGroup', ToggleGroup, {}, children(Toggle), 'a', 'b'],
  ['ToggleGroup, several values', ToggleGroup, { multiple: true }, children(Toggle), ['a'], ['b']],
  ['Select', SelectRoot, {}, select, 'a', 'b'],
  ['Select, several values', SelectRoot, { multiple: true }, select, ['a'], ['b']],
  ['Autocomplete', AutocompleteRoot, {}, autocomplete, 'a', 'b'],
  ['Autocomplete, several values', AutocompleteRoot, { multiple: true }, autocomplete, ['a'], ['b']],
  ['ChipList', ChipList, {}, undefined, ['a'], ['b']],
  ['NumberField', NumberFieldRoot, {}, () => [h(NumberFieldInput)], 1, 2],
  ['Slider', SliderRoot, {}, () => [h(SliderThumb, { 'aria-label': 'x' })], 1, 2],
];

function setup([, component, props, slot]: Row, bound: boolean, start?: unknown) {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const value = shallowRef(start);
  const reports: unknown[] = [];
  const onUpdate = (next: unknown): void => {
    reports.push(next);
    value.value = next;
  };
  const { container } = render(() =>
    h('form', [
      h(
        component as Component,
        { 'aria-label': 'x', ...props, ...(bound ? { modelValue: value.value } : {}), 'onUpdate:modelValue': onUpdate },
        slot,
      ),
    ]),
  );
  const reset = async (): Promise<unknown[]> => {
    container.querySelector('form')?.reset();
    await new Promise((resolve) => setTimeout(resolve));
    await nextTick();
    return reports.splice(0);
  };
  return { value, reset };
}

describe.each(rows)('a form reset of the %s', (...row) => {
  const [, , , , start, other] = row;

  it('reports nothing when nothing was chosen or changed', async () => {
    const { reset } = setup(row, false);
    await nextTick();
    expect(await reset()).toEqual([]);
  });

  it.each([
    ['a value', start],
    ['no value', undefined],
  ])('reports the change once, from %s at the start', async (_name, first) => {
    const { value, reset } = setup(row, true, first);
    await nextTick();
    expect(await reset()).toEqual([]);
    value.value = other;
    await nextTick();
    expect(await reset()).toHaveLength(1);
    expect(await reset()).toEqual([]);
  });
});

it('a form reset of an empty FileUpload reports nothing', async () => {
  const row: Row = ['', FileUploadRoot, {}, () => [h(FileUploadTrigger, () => 'x')], undefined, undefined];
  const { reset } = setup(row, false);
  await nextTick();
  expect(await reset()).toEqual([]);
});
