// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { defineComponent, h, KeepAlive, nextTick, ref, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup } from '../../checkbox-group';
import { Chip } from '../../chip';
import { ChipList } from '../../chip-list';
import { Radio } from '../../radio';
import { RadioGroup } from '../../radio-group';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../../toggle-group';
import {
  lockableRows,
  pair,
  rows,
  sources,
  tree,
  type ControlProps,
  type Row,
  type Source,
} from './disabled-control-rows';
import { blurOnRemove, blurToPage, blurToPageInSteps, engines, loseFocusUnheard, nextTask, settle } from './lose-focus';
import { mountView, pick } from './mount-helpers';
import { stubOverlayBrowser } from './stub-overlay-browser';

/** The focus and blur events that a parent of the control hears, and the `blur` that the control reports. */
const onFocusin = vi.fn();
const onFocusout = vi.fn();
const onBlur = vi.fn();

beforeEach(() => {
  stubOverlayBrowser();
  for (const listener of [onFocusin, onFocusout, onBlur]) listener.mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** A Radio and a Toggle alone take nothing from a FormField. */
const table = rows.flatMap((row) =>
  sources.filter((source) => row.tracksTouched || source !== 'FormField').map((source) => ({ ...row, source })),
);

const field = (): HTMLElement => screen.getByTestId('field');
const fieldset = (): HTMLFieldSetElement => pick(document.body, 'fieldset') as HTMLFieldSetElement;
const target = (row: Row): HTMLElement => pick(field(), row.target);
const after = (): HTMLElement => screen.getByText('after');
const marks = (): number => document.querySelectorAll('[data-focused]').length;

/** Mounts the row, puts the focus on its target and returns the setter of the lock. */
async function setup(
  row: Row,
  source: Source,
  lock: 'disabled' | 'readonly' = 'disabled',
): Promise<(isLocked: boolean) => void> {
  const isLocked = ref(false);
  mountView((): VNode[] => [
    h('div', { onFocusin, onFocusout }, tree(row.control, source, isLocked.value, { onBlur }, lock)[0]),
    h('button', { type: 'button' }, 'after'),
  ]);
  await settle();
  target(row).focus();
  await settle();
  expectVisits(row, { started: 1, ended: 0 });
  return (next) => {
    isLocked.value = next;
  };
}

function expectVisits(row: Row, visits: { readonly started: number; readonly ended: number }): void {
  expect({
    started: onFocusin.mock.calls.length,
    ended: onFocusout.mock.calls.length,
    reported: onBlur.mock.calls.length,
  }).toEqual({ ...visits, reported: visits.ended });
  if (row.tracksTouched) expect(field().hasAttribute('data-touched')).toBe(visits.ended > 0);
  if (visits.started === visits.ended || !row.showsFocus) expect(marks()).toBe(0);
  else expect(marks()).toBeGreaterThan(0);
}

/** A new visit of the enabled control: one focus and one blur. */
async function expectNextVisit(row: Row): Promise<void> {
  target(row).focus();
  await settle();
  expectVisits(row, { started: 2, ended: 1 });
  after().focus();
  await settle();
  expectVisits(row, { started: 2, ended: 2 });
}

describe('a form control that is disabled while it has the focus', () => {
  it.each(table)('$name, $source: the browser drops the focus after the render and sends the blur', async (row) => {
    const setDisabled = await setup(row, row.source);
    setDisabled(true);
    await nextTask();
    expect(marks()).toBe(0);
    expect(onBlur).not.toHaveBeenCalled();
    blurToPage();
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    setDisabled(false);
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    await expectNextVisit(row);
  });

  it.each(table)('$name, $source: the browser drops the focus and sends no event', async (row) => {
    const setDisabled = await setup(row, row.source);
    setDisabled(true);
    await nextTask();
    loseFocusUnheard();
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    setDisabled(false);
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    await expectNextVisit(row);
  });

  it.each(table)('$name, $source: a new visit starts right after a loss without an event', async (row) => {
    const setDisabled = await setup(row, row.source);
    setDisabled(true);
    await nextTask();
    loseFocusUnheard();
    setDisabled(false);
    await nextTask();
    await expectNextVisit(row);
  });

  it.each(table)('$name, $source: the visit goes on when it is enabled before the focus is lost', async (row) => {
    const setDisabled = await setup(row, row.source);
    setDisabled(true);
    await nextTask();
    setDisabled(false);
    await settle();
    expectVisits(row, { started: 1, ended: 0 });
    after().focus();
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
  });

  it.each(table)('$name, $source: a blur handler that enables it again hears one blur', async (row) => {
    const setDisabled = await setup(row, row.source);
    onBlur.mockImplementationOnce(() => {
      setDisabled(false);
    });
    setDisabled(true);
    await nextTask();
    await blurToPageInSteps(nextTick);
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    await expectNextVisit(row);
  });

  it('a blur handler that enables it again and takes the focus back hears one blur', async () => {
    const [row] = rows;
    const setDisabled = await setup(row, 'own prop');
    setDisabled(true);
    await nextTask();
    await blurToPageInSteps(async () => {
      setDisabled(false);
      await nextTick();
      target(row).focus();
    });
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it.each(rows)('$name: a KeepAlive puts it away while it is disabled, and one blur is reported', async (row) => {
    const isAway = ref(false);
    const Kept = defineComponent({
      setup: () => () => tree(row.control, 'own prop', isAway.value, { onBlur })[0],
    });
    mountView(() => h(KeepAlive, null, () => (isAway.value ? null : h(Kept))));
    await settle();
    target(row).focus();
    await settle();
    isAway.value = true;
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    isAway.value = false;
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(marks()).toBe(0);
    if (row.tracksTouched) expect(field().hasAttribute('data-touched')).toBe(true);
  });

  it.each(rows)('$name: a blur that the browser sends while it disables the fieldset is reported once', async (row) => {
    const setDisabled = await setup(row, 'fieldset');
    fieldset().disabled = true;
    blurToPage();
    setDisabled(true);
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    setDisabled(false);
    await settle();
    await expectNextVisit(row);
  });
});

describe('a control that becomes read-only while it has the focus', () => {
  it.each(lockableRows)('$name: keeps the focus and reports nothing', async (row) => {
    const setReadonly = await setup(row, 'own prop', 'readonly');
    for (const isReadonly of [true, false]) {
      setReadonly(isReadonly);
      await settle();
      expect(document.activeElement).toBe(target(row));
      expectVisits(row, { started: 1, ended: 0 });
    }
  });
});

describe('one item of a group that is disabled while it has the focus', () => {
  /** The lock goes to the first item, and the listener to the group. */
  const grouped =
    (group: Component, item: Component) =>
    ({ onBlur: listener, ...first }: ControlProps): VNode =>
      h(group, { onBlur: listener }, () => pair(item, first));
  const items: readonly Row[] = [
    {
      name: 'RadioGroup',
      target: 'input',
      control: grouped(RadioGroup as Component, Radio as Component),
      showsFocus: false,
      tracksTouched: true,
    },
    {
      name: 'CheckboxGroup',
      target: 'input',
      control: grouped(CheckboxGroup as Component, Checkbox as Component),
      showsFocus: true,
      tracksTouched: true,
    },
    {
      name: 'ToggleGroup',
      target: 'button',
      control: grouped(ToggleGroup as Component, Toggle as Component),
      showsFocus: false,
      tracksTouched: true,
    },
    {
      name: 'ChipList, content button of a written chip',
      target: '.cck-chip button',
      control: ({ onBlur: listener, ...first }) =>
        h(ChipList as Component, { defaultValue: ['a'], onBlur: listener }, () =>
          h(Chip, { selected: false, ...first }, () => 'a'),
        ),
      showsFocus: true,
      tracksTouched: true,
    },
  ];

  it.each(items)('$name: the browser drops the focus and sends no event', async (row) => {
    const setDisabled = await setup(row, 'own prop');
    setDisabled(true);
    await nextTask();
    loseFocusUnheard();
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    setDisabled(false);
    await settle();
    await expectNextVisit(row);
  });

  it.each(items)('$name: the browser drops the focus after the render and sends the blur', async (row) => {
    const setDisabled = await setup(row, 'own prop');
    setDisabled(true);
    await nextTask();
    expect(marks()).toBe(0);
    expect(onBlur).not.toHaveBeenCalled();
    blurToPage();
    await settle();
    expect(document.activeElement).toBe(document.body);
    expectVisits(row, { started: 1, ended: 1 });
    setDisabled(false);
    await settle();
    await expectNextVisit(row);
  });
});

describe('a Chip list with the focus on a remove button', () => {
  const row: Row = {
    name: 'ChipList',
    target: '.cck-chip__remove',
    control: (props) => h(ChipList as Component, { defaultValue: ['a'], ...props }),
    showsFocus: true,
    tracksTouched: true,
  };

  it.each(sources)('the list is disabled by its %s: one blur, touched, no focus', async (source) => {
    const setDisabled = await setup(row, source);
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

  it.each(sources)('the browser sends the blur with the removal, disabled by its %s', async (source) => {
    const setDisabled = await setup(row, source);
    blurOnRemove();
    setDisabled(true);
    await settle();
    expectVisits(row, { started: 1, ended: 1 });
    setDisabled(false);
    await settle();
    await expectNextVisit(row);
  });

  it.each(engines)('the last chip alone is disabled, $engine: the text box takes the focus', async ({ prepare }) => {
    const written: Row = {
      ...row,
      control: ({ onBlur: listener, disabled }) =>
        h(ChipList as Component, { defaultValue: ['a'], onBlur: listener }, () =>
          h(Chip, { removable: disabled !== true, disabled: disabled === true }, () => 'a'),
        ),
    };
    const setDisabled = await setup(written, 'own prop');
    prepare();
    setDisabled(true);
    await settle();
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
    expect(marks()).toBeGreaterThan(0);
    expect(onBlur).not.toHaveBeenCalled();
    after().focus();
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(marks()).toBe(0);
  });
});
