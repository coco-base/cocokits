// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';
import { Autocomplete } from '../../autocomplete';
import { stubTopLayer } from '../../autocomplete/tests/fixtures';
import { Checkbox } from '../../checkbox';
import { ChipList } from '../../chip-list';
import { FileUpload } from '../../file-upload';
import { FormField } from '../../form-field';
import { Input } from '../../input';
import { Label } from '../../label';
import { NumberField } from '../../number-field';
import { Select } from '../../select';
import { Slider } from '../../slider';
import { Switch } from '../../switch';
import { Textarea } from '../../textarea';
import { must, nextTask, strict } from './choice-fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Row {
  readonly name: string;
  /** The element inside the control that takes the focus. */
  readonly target: string;
  /** The part with `data-focused`; without it only the FormField shows the fact. */
  readonly root?: string;
  readonly control: (disabled?: boolean) => ReactElement;
}

const rows: readonly Row[] = [
  { name: 'Input', target: 'input', root: '.cck-input', control: (disabled) => <Input disabled={disabled} /> },
  {
    name: 'Textarea',
    target: 'textarea',
    root: '.cck-textarea',
    control: (disabled) => <Textarea disabled={disabled} />,
  },
  { name: 'Checkbox', target: 'input', root: '.cck-checkbox', control: (disabled) => <Checkbox disabled={disabled} /> },
  { name: 'Switch', target: 'input', root: '.cck-switch', control: (disabled) => <Switch disabled={disabled} /> },
  {
    name: 'NumberField',
    target: 'input',
    root: '.cck-number-field',
    control: (disabled) => (
      <NumberField.Root disabled={disabled}>
        <NumberField.Input />
      </NumberField.Root>
    ),
  },
  {
    name: 'ChipList',
    target: 'input[type="text"]',
    root: '.cck-chip-list',
    control: (disabled) => <ChipList disabled={disabled} />,
  },
  {
    name: 'FileUpload',
    target: 'button',
    root: '.cck-file-upload',
    control: (disabled) => (
      <FileUpload.Root disabled={disabled}>
        <FileUpload.Trigger>Choose</FileUpload.Trigger>
      </FileUpload.Root>
    ),
  },
  {
    name: 'Slider',
    target: 'input[type="range"]',
    root: '.cck-slider',
    control: (disabled) => (
      <Slider.Root disabled={disabled}>
        <Slider.Track>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>
    ),
  },
  {
    name: 'Select',
    target: 'button',
    control: (disabled) => (
      <Select.Root disabled={disabled}>
        <Select.Trigger>
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
      </Select.Root>
    ),
  },
  {
    name: 'Autocomplete',
    target: 'input',
    control: (disabled) => (
      <Autocomplete.Root disabled={disabled}>
        <Autocomplete.Input />
      </Autocomplete.Root>
    ),
  },
];

type Source = 'own prop' | 'FormField' | 'fieldset';
const sources: readonly Source[] = ['own prop', 'FormField', 'fieldset'];
const table = rows.flatMap((row) => sources.map((source) => ({ ...row, source })));

const tree = ({ control }: Row, source: Source, disabled: boolean): ReactElement =>
  strict(
    <fieldset disabled={source === 'fieldset' && disabled}>
      <FormField data-testid="field" label={<Label>Name</Label>} disabled={source === 'FormField' && disabled}>
        {control(source === 'own prop' && disabled)}
      </FormField>
    </fieldset>,
  );

/**
 * What Chromium does when a commit of React disables the focused element: the focus goes to the body while React
 * ignores events, so no handler hears of it. jsdom does not blur a disabled element, so call it just before the
 * control is disabled.
 */
function loseFocusUnheard(): void {
  const stop = (event: Event): void => {
    event.stopImmediatePropagation();
  };
  window.addEventListener('blur', stop, true);
  window.addEventListener('focusout', stop, true);
  (document.activeElement as HTMLElement).blur();
  window.removeEventListener('blur', stop, true);
  window.removeEventListener('focusout', stop, true);
  expect(document.activeElement).toBe(document.body);
}

/** Renders the row with the focus in its control. */
function setup(
  row: Row,
  source: Source,
): { marks: () => boolean[]; setDisabled: (disabled: boolean) => Promise<void> } {
  const view = render(tree(row, source, false));
  const field = screen.getByTestId('field');
  const marked = [field, ...(row.root === undefined ? [] : [must(field.querySelector(row.root))])];
  act(() => {
    must(field.querySelector<HTMLElement>(row.target)).focus();
  });
  return {
    marks: () => marked.map((element) => element.hasAttribute('data-focused')),
    setDisabled: async (disabled) => {
      view.rerender(tree(row, source, disabled));
      // The control hears of its fieldset from a mutation observer.
      await act(nextTask);
    },
  };
}

describe('data-focused of a control that is disabled while it has the focus', () => {
  it.each(table)('$name: goes away and stays away after a missed blur, disabled by its $source', async (row) => {
    const { marks, setDisabled } = setup(row, row.source);
    expect(marks()).not.toContain(false);
    loseFocusUnheard();
    await setDisabled(true);
    expect(marks()).not.toContain(true);
    await setDisabled(false);
    expect(marks()).not.toContain(true);
  });

  it.each(rows)('$name: comes back when the control is enabled again before it lost the focus', async (row) => {
    const { marks, setDisabled } = setup(row, 'own prop');
    await setDisabled(true);
    expect(marks()).not.toContain(true);
    await setDisabled(false);
    expect(marks()).not.toContain(false);
  });
});
