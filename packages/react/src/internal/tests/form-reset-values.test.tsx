// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { useState, type ComponentType, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Autocomplete } from '../../autocomplete';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup } from '../../checkbox-group';
import { ChipList } from '../../chip-list';
import { Input } from '../../input';
import { NumberField } from '../../number-field';
import { Radio } from '../../radio';
import { RadioGroup } from '../../radio-group';
import { Select } from '../../select';
import { Slider } from '../../slider';
import { Switch } from '../../switch';
import { Textarea } from '../../textarea';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../../toggle-group';
import { must, nextTask, strict } from './choice-fixtures';

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const radios = [<Radio key="a" value="a" aria-label="a" />, <Radio key="b" value="b" aria-label="b" />];
const checkboxes = [<Checkbox key="a" value="a" aria-label="a" />, <Checkbox key="b" value="b" aria-label="b" />];
const toggles = [
  <Toggle key="a" value="a">
    a
  </Toggle>,
  <Toggle key="b" value="b">
    b
  </Toggle>,
];
const input = <Autocomplete.Input aria-label="x" />;
const trigger = (
  <Select.Trigger aria-label="x">
    <Select.Value />
  </Select.Trigger>
);
const several = { multiple: true };

interface Row {
  readonly name: string;
  readonly component: unknown;
  readonly props?: object;
  readonly children?: ReactNode;
  readonly start: unknown;
  readonly other: unknown;
  /** The value that stands for nothing. */
  readonly none: unknown;
}
const rows: readonly Row[] = [
  { name: 'Input', component: Input, start: 'a', other: 'b', none: '' },
  { name: 'Textarea', component: Textarea, start: 'a', other: 'b', none: '' },
  { name: 'Checkbox', component: Checkbox, start: false, other: true, none: false },
  { name: 'Switch', component: Switch, start: false, other: true, none: false },
  { name: 'Radio', component: Radio, start: false, other: true, none: false },
  { name: 'RadioGroup', component: RadioGroup, children: radios, start: 'a', other: 'b', none: null },
  { name: 'CheckboxGroup', component: CheckboxGroup, children: checkboxes, start: ['a'], other: ['b'], none: [] },
  { name: 'ToggleGroup', component: ToggleGroup, children: toggles, start: 'a', other: 'b', none: null },
  {
    name: 'ToggleGroup, several values',
    component: ToggleGroup,
    props: several,
    children: toggles,
    start: ['a'],
    other: ['b'],
    none: [],
  },
  { name: 'Select', component: Select.Root, children: trigger, start: 'a', other: 'b', none: null },
  {
    name: 'Select, several values',
    component: Select.Root,
    props: several,
    children: trigger,
    start: ['a'],
    other: ['b'],
    none: [],
  },
  { name: 'Autocomplete', component: Autocomplete.Root, children: input, start: 'a', other: 'b', none: null },
  {
    name: 'Autocomplete, several values',
    component: Autocomplete.Root,
    props: several,
    children: input,
    start: ['a'],
    other: ['b'],
    none: [],
  },
  { name: 'ChipList', component: ChipList, start: ['a'], other: ['b'], none: [] },
  { name: 'NumberField', component: NumberField.Root, children: <NumberField.Input />, start: 1, other: 2, none: null },
  { name: 'Slider', component: Slider.Root, children: <Slider.Thumb aria-label="x" />, start: 1, other: 2, none: 0 },
];

function setup(row: Row, bound: boolean, start?: unknown) {
  const Component = row.component as ComponentType<Record<string, unknown>>;
  const isCheck = typeof row.other === 'boolean';
  const reports: unknown[] = [];
  let write: (value: unknown) => void = () => undefined;
  function App(): ReactElement {
    const [value, setValue] = useState(start);
    write = setValue;
    const onChange = (next: unknown): void => {
      reports.push(next);
      setValue(next);
    };
    return (
      <form>
        <Component
          aria-label="x"
          {...row.props}
          {...(bound ? { [isCheck ? 'checked' : 'value']: value } : {})}
          {...{ [isCheck ? 'onCheckedChange' : 'onValueChange']: onChange }}
        >
          {row.children}
        </Component>
      </form>
    );
  }
  const { container } = render(strict(<App />));
  const reset = async (): Promise<unknown[]> => {
    must(container.querySelector('form')).reset();
    await act(nextTask);
    return reports.splice(0);
  };
  return {
    container,
    reset,
    write: (value: unknown) => {
      act(() => {
        write(value);
      });
    },
  };
}

describe.each(rows)('a form reset of the $name', (row) => {
  it('reports nothing when nothing was chosen or changed', async () => {
    const { reset } = setup(row, false);
    expect(await reset()).toEqual([]);
  });

  it.each([
    ['a value', row.start],
    ['nothing', row.none],
  ])('reports the change once, from %s at the start', async (_name, first) => {
    const { reset, write } = setup(row, true, first);
    expect(await reset()).toEqual([]);
    write(row.other);
    expect(await reset()).toEqual([first]);
    expect(await reset()).toEqual([]);
  });
});

it('a form reset reports the text of an uncontrolled Input that code wrote through the ref, once', async () => {
  const onValueChange = vi.fn();
  const { container } = render(
    strict(
      <form>
        <Input aria-label="x" defaultValue="start" onValueChange={onValueChange} />
      </form>,
    ),
  );
  must(container.querySelector('input')).value = 'other';
  const form = must(container.querySelector('form'));
  form.reset();
  form.reset();
  await act(nextTask);
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith('start', expect.objectContaining({ reason: 'form-reset' }));
});
