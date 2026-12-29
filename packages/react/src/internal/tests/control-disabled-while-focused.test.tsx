// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubTopLayer } from '../../autocomplete/tests/fixtures';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup } from '../../checkbox-group';
import { Chip } from '../../chip';
import { ChipList } from '../../chip-list';
import { Input } from '../../input';
import { NumberField } from '../../number-field';
import { Radio } from '../../radio';
import { RadioGroup } from '../../radio-group';
import { Slider } from '../../slider';
import { Switch } from '../../switch';
import { Textarea } from '../../textarea';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../../toggle-group';
import { must, nextFrame, nextTask, strict } from './choice-fixtures';
import { rows as fieldRows, sources, tree, type Row, type Source } from './disabled-while-focused-fixtures';
import { BlurInCommit, loseFocusUnheard } from './focus-fixtures';

const onFocus = vi.fn();
const onBlur = vi.fn();

beforeEach(() => {
  stubTopLayer();
  onFocus.mockClear();
  onBlur.mockClear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** What a control has on its own: a group shows no `data-focused`, a Radio and a Toggle also track no touched. */
interface VisitRow extends Row {
  readonly showsFocus: boolean;
  readonly tracksTouched: boolean;
}

const chips = [
  { value: 'a', selected: false },
  { value: 'b', removable: false },
] as const;

/** Every form control, and the groups with the focus in an item. */
const rows: readonly VisitRow[] = [
  ...fieldRows.map((row) => ({ ...row, showsFocus: true, tracksTouched: true })),
  {
    name: 'ChipList, content button of a chip',
    target: '.cck-chip button',
    control: ({ disabled }) => <ChipList disabled={disabled} defaultValue={chips} />,
    showsFocus: true,
    tracksTouched: true,
  },
  {
    name: 'Radio',
    target: 'input',
    control: ({ disabled }) => <Radio value="a" name="plan" disabled={disabled} />,
    showsFocus: false,
    tracksTouched: false,
  },
  {
    name: 'Toggle',
    target: 'button',
    control: ({ disabled }) => <Toggle disabled={disabled}>Bold</Toggle>,
    showsFocus: false,
    tracksTouched: false,
  },
  {
    name: 'RadioGroup',
    target: 'input',
    control: ({ disabled }) => (
      <RadioGroup disabled={disabled}>
        <Radio value="a">A</Radio>
        <Radio value="b">B</Radio>
      </RadioGroup>
    ),
    showsFocus: false,
    tracksTouched: true,
  },
  {
    name: 'CheckboxGroup',
    target: 'input',
    control: ({ disabled }) => (
      <CheckboxGroup disabled={disabled}>
        <Checkbox value="a">A</Checkbox>
        <Checkbox value="b">B</Checkbox>
      </CheckboxGroup>
    ),
    // Only the Checkbox shows it, not the FormField.
    showsFocus: true,
    tracksTouched: true,
  },
  {
    name: 'ToggleGroup',
    target: 'button',
    control: ({ disabled }) => (
      <ToggleGroup disabled={disabled}>
        <Toggle value="a">A</Toggle>
        <Toggle value="b">B</Toggle>
      </ToggleGroup>
    ),
    showsFocus: false,
    tracksTouched: true,
  },
];

/** A Radio and a Toggle alone take nothing from a FormField. */
const table = rows.flatMap((row) =>
  sources
    .filter((source) => row.tracksTouched || source !== 'FormField')
    .map((source): VisitRow & { readonly source: Source } => ({ ...row, source })),
);

/** Counts the focus and blur events of React that leave the control, whatever element sends them. */
const page = (control: ReactNode): ReactElement => (
  <>
    <div onFocus={onFocus} onBlur={onBlur}>
      {control}
    </div>
    <button type="button">after</button>
  </>
);

const field = (): HTMLElement => screen.getByTestId('field');
const target = (row: Row): HTMLElement => must(field().querySelector<HTMLElement>(row.target));
const marks = (): number => document.querySelectorAll('[data-focused]').length;
const focusOn = (element: HTMLElement): void => {
  act(() => {
    element.focus();
  });
};
/** The control hears of its fieldset from a mutation observer; a browser takes the focus with the next frame. */
async function settle(): Promise<void> {
  await act(nextTask);
  await act(async () => {
    for (let frame = 0; frame < 3; frame++) await nextFrame();
  });
}

/** Renders the row with the focus on its target. */
function setup(row: VisitRow, source: Source): (disabled: boolean) => void {
  const view = render(page(tree(row, source, false)));
  focusOn(target(row));
  expect(onFocus).toHaveBeenCalledTimes(1);
  if (row.showsFocus) expect(marks()).toBeGreaterThan(0);
  return (disabled) => {
    view.rerender(page(tree(row, source, disabled)));
  };
}

function expectVisits(row: VisitRow, visits: { readonly started: number; readonly ended: number }): void {
  expect({ started: onFocus.mock.calls.length, ended: onBlur.mock.calls.length }).toEqual(visits);
  if (row.tracksTouched) expect(field().hasAttribute('data-touched')).toBe(visits.ended > 0);
  if (visits.started === visits.ended || !row.showsFocus) expect(marks()).toBe(0);
  else expect(marks()).toBeGreaterThan(0);
}

/** A new visit of the enabled control: one focus and one blur. */
async function expectNextVisit(row: VisitRow): Promise<void> {
  focusOn(target(row));
  await settle();
  expectVisits(row, { started: 2, ended: 1 });
  focusOn(screen.getByText('after'));
  await settle();
  expectVisits(row, { started: 2, ended: 2 });
}

describe('a form control that is disabled while it has the focus', () => {
  it.each(table)('$name, $source: the browser keeps the focus, and the blur comes later', async (row) => {
    const setDisabled = setup(row, row.source);
    setDisabled(true);
    await settle();
    expect(document.activeElement).toBe(target(row));
    expect(marks()).toBe(0);
    expect(onBlur).not.toHaveBeenCalled();
    focusOn(screen.getByText('after'));
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    setDisabled(false);
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    await expectNextVisit(row);
  });

  it.each(table)('$name, $source: the browser drops the focus and sends no event', async (row) => {
    const setDisabled = setup(row, row.source);
    setDisabled(true);
    loseFocusUnheard();
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    setDisabled(false);
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    await expectNextVisit(row);
  });

  it.each(table)('$name, $source: a new visit starts right after a loss without an event', async (row) => {
    const setDisabled = setup(row, row.source);
    setDisabled(true);
    await act(nextTask);
    loseFocusUnheard();
    setDisabled(false);
    await act(nextTask);
    await expectNextVisit(row);
  });

  it.each(table)('$name, $source: the visit goes on when it is enabled before the focus is lost', async (row) => {
    const setDisabled = setup(row, row.source);
    setDisabled(true);
    await act(nextTask);
    setDisabled(false);
    await settle();
    expectVisits(row, { started: 1, ended: 0 });
    focusOn(screen.getByText('after'));
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
  });

  it.each(rows)('$name: a blur that the browser sends inside the commit is reported once', async (row) => {
    const ui = (disabled: boolean): ReactElement => (
      <>
        {page(tree(row, 'fieldset', disabled))}
        <BlurInCommit when={disabled} />
      </>
    );
    const { rerender } = render(ui(false));
    focusOn(target(row));
    rerender(ui(true));
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    rerender(ui(false));
    await settle();
    await expectNextVisit(row);
  });
});

describe('a control that becomes read-only while it has the focus', () => {
  type Lockable = Omit<VisitRow, 'control'> & { readonly control: (readOnly: boolean) => ReactElement };
  const lockable = (name: string, css: string, control: Lockable['control']): Lockable => ({
    name,
    target: css,
    control,
    showsFocus: true,
    tracksTouched: true,
  });
  const readOnlyRows: readonly Lockable[] = [
    lockable('Input', 'input', (readOnly) => <Input readOnly={readOnly} />),
    lockable('Textarea', 'textarea', (readOnly) => <Textarea readOnly={readOnly} />),
    lockable('Checkbox', 'input', (readOnly) => <Checkbox readOnly={readOnly} />),
    lockable('Switch', 'input', (readOnly) => <Switch readOnly={readOnly} />),
    lockable('ChipList', 'input[type="text"]', (readOnly) => <ChipList readOnly={readOnly} />),
    lockable('NumberField', 'input', (readOnly) => (
      <NumberField.Root readOnly={readOnly}>
        <NumberField.Input />
      </NumberField.Root>
    )),
    lockable('Slider', 'input', (readOnly) => (
      <Slider.Root readOnly={readOnly}>
        <Slider.Track>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>
    )),
  ];

  it.each(readOnlyRows)('$name: keeps the focus and reports nothing', async ({ control, ...rest }) => {
    const row = (readOnly: boolean): VisitRow => ({ ...rest, control: () => control(readOnly) });
    const view = render(page(tree(row(false), 'own prop', false)));
    focusOn(target(row(false)));
    for (const readOnly of [true, false]) {
      view.rerender(page(tree(row(readOnly), 'own prop', false)));
      await settle();
      expect(document.activeElement).toBe(target(row(readOnly)));
      expectVisits(row(readOnly), { started: 1, ended: 0 });
    }
  });
});

describe('one item of a group that is disabled while it has the focus', () => {
  const items: readonly VisitRow[] = [
    {
      name: 'RadioGroup',
      target: 'input',
      control: ({ disabled }) => (
        <RadioGroup>
          <Radio value="a" disabled={disabled}>
            A
          </Radio>
          <Radio value="b">B</Radio>
        </RadioGroup>
      ),
      showsFocus: false,
      tracksTouched: true,
    },
    {
      name: 'CheckboxGroup',
      target: 'input',
      control: ({ disabled }) => (
        <CheckboxGroup>
          <Checkbox value="a" disabled={disabled}>
            A
          </Checkbox>
          <Checkbox value="b">B</Checkbox>
        </CheckboxGroup>
      ),
      showsFocus: true,
      tracksTouched: true,
    },
    {
      name: 'ToggleGroup',
      target: 'button',
      control: ({ disabled }) => (
        <ToggleGroup>
          <Toggle value="a" disabled={disabled}>
            A
          </Toggle>
          <Toggle value="b">B</Toggle>
        </ToggleGroup>
      ),
      showsFocus: false,
      tracksTouched: true,
    },
    {
      name: 'ChipList, content button of a written chip',
      target: '.cck-chip button',
      control: ({ disabled }) => (
        <ChipList defaultValue={['a']}>
          <Chip selected={false} disabled={disabled}>
            a
          </Chip>
        </ChipList>
      ),
      showsFocus: true,
      tracksTouched: true,
    },
  ];

  it.each(items)('$name: the browser drops the focus and sends no event', async (row) => {
    const setDisabled = setup(row, 'own prop');
    setDisabled(true);
    loseFocusUnheard();
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    setDisabled(false);
    await settle();
    await expectNextVisit(row);
  });
});

describe('a Chip list with the focus on a remove button', () => {
  const row: VisitRow = {
    name: 'ChipList',
    target: '.cck-chip__remove',
    control: ({ disabled }) => <ChipList disabled={disabled} defaultValue={['a']} />,
    showsFocus: true,
    tracksTouched: true,
  };

  it.each(sources)('the list is disabled by its %s: one blur, touched, no focus', async (source) => {
    const setDisabled = setup(row, source);
    setDisabled(true);
    await settle();
    // The button is gone, and the text box is disabled.
    expect(document.activeElement).toBe(document.body);
    expectVisits(row, { started: 1, ended: 1 });
    setDisabled(false);
    await settle();
    expect(document.activeElement).toBe(document.body);
    await expectNextVisit(row);
  });

  it.each(sources)('the browser sends the blur inside the commit, disabled by its %s', async (source) => {
    const ui = (disabled: boolean): ReactElement => (
      <>
        <BlurInCommit when={disabled} />
        {page(tree(row, source, disabled))}
      </>
    );
    const { rerender } = render(ui(false));
    focusOn(target(row));
    rerender(ui(true));
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    rerender(ui(false));
    await settle();
    await expectNextVisit(row);
  });

  it('the last chip alone is disabled: the text box takes the focus and the visit goes on', async () => {
    const list = (disabled: boolean): ReactElement =>
      page(
        strict(
          <ChipList aria-label="Tags" value={['a']}>
            <Chip removable={!disabled} disabled={disabled}>
              a
            </Chip>
          </ChipList>,
        ),
      );
    const { rerender } = render(list(false));
    focusOn(screen.getByRole('button', { name: 'Remove a' }));
    rerender(list(true));
    await settle();
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
    expect(marks()).toBe(1);
    expect(onBlur).not.toHaveBeenCalled();
    focusOn(screen.getByText('after'));
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(marks()).toBe(0);
  });
});
