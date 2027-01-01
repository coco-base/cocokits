// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { numberFieldMeta } from '@cocokits/machines/number-field';
import { mountView } from '../../internal/tests/mount-helpers';
import { NumberFieldIncrement, NumberFieldInput, NumberFieldRoot } from '../index';
import { bound, decrement, increment, inField, input, numberField, root } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

// Parts with the props the cases below need.
const NumberFieldIncrementOwn = { render: () => h(NumberFieldIncrement, { disabled: true }) };
const NumberFieldIncrementText = { render: () => h(NumberFieldIncrement, null, () => 'More') };

describe('NumberField anatomy', () => {
  it('renders a group, a spinbutton input and two buttons', () => {
    mountView(() => numberField({ defaultValue: 5, min: 1, max: 10 }));
    expect(root().tagName).toBe('DIV');
    expect(root().getAttribute('role')).toBe('group');
    expect(input().tagName).toBe('INPUT');
    expect(input().className).toBe('cck-number-field__input');
    expect(input().type).toBe('text');
    expect(input().getAttribute('autocomplete')).toBe('off');
    expect(input().hasAttribute('name')).toBe(false);
    expect(input().value).toBe('5');
    expect(input().getAttribute('aria-valuenow')).toBe('5');
    expect(input().getAttribute('aria-valuemin')).toBe('1');
    expect(input().getAttribute('aria-valuemax')).toBe('10');
    expect(input().getAttribute('aria-valuetext')).toBe('5');
    for (const button of [increment(), decrement()]) {
      expect(button?.tagName).toBe('BUTTON');
      expect(button?.getAttribute('type')).toBe('button');
      expect(button?.getAttribute('tabindex')).toBe('-1');
      expect(button?.querySelector('svg')).not.toBeNull();
    }
    expect(increment()?.getAttribute('aria-label')).toBe('Increase');
    expect(decrement()?.getAttribute('aria-label')).toBe('Decrease');
  });

  it('has no value attributes for null and shows an empty input', () => {
    mountView(() => numberField());
    expect(input().value).toBe('');
    expect(input().hasAttribute('aria-valuenow')).toBe(false);
    expect(input().hasAttribute('aria-valuetext')).toBe(false);
    expect(root().hasAttribute('data-filled')).toBe(false);
  });

  it('emits only data attributes that the meta lists', () => {
    mountView(() => numberField({ defaultValue: 1, required: true, invalid: true, touched: true, dirty: true }));
    const names = [...root().attributes].map((a) => a.name).filter((n) => n.startsWith('data-'));
    for (const name of names) expect(numberFieldMeta.dataAttrs.root, name).toContain(name);
    expect(names).toEqual(expect.arrayContaining(['data-required', 'data-invalid', 'data-filled']));
  });

  it('shows a currency in the locale format and its text in aria-valuetext', () => {
    mountView(() =>
      numberField({ defaultValue: 1234.5, locale: 'de-DE', formatOptions: { style: 'currency', currency: 'EUR' } }),
    );
    expect(input().value).toBe('1.234,50\u00a0€');
    expect(input().getAttribute('aria-valuetext')).toBe('1.234,50\u00a0€');
    expect(input().getAttribute('aria-valuenow')).toBe('1234.5');
  });

  it('sets the inputmode by the rule and lets the author win', () => {
    const modes = ['numeric', 'decimal', 'text', 'text'];
    const cases: Record<string, unknown>[] = [
      { min: 0, formatOptions: { maximumFractionDigits: 0 } },
      { min: 0 },
      {},
      { min: -5 },
    ];
    cases.forEach((props, index) => {
      mountView(() => numberField(props));
      expect(input().getAttribute('inputmode')).toBe(modes[index]);
      cleanup();
    });
    mountView(() => numberField({}, { inputmode: 'numeric' }));
    expect(input().getAttribute('inputmode')).toBe('numeric');
  });

  it('puts the author ids first in aria-describedby and passes other attributes to their part', () => {
    mountView(() =>
      numberField({ class: 'extra', 'data-testid': 'r' }, { ariaDescribedby: 'mine', placeholder: '0', id: 'ignored' }),
    );
    expect(input().getAttribute('aria-describedby')).toBe('mine');
    expect(input().placeholder).toBe('0');
    expect(input().id).toBe('');
    expect(root().classList.contains('extra')).toBe(true);
    expect(root().getAttribute('data-testid')).toBe('r');
  });

  it('puts the ids of the root after the ids of the input in aria-describedby, and none on the root', () => {
    mountView(() => numberField({ ariaDescribedby: 'from-root' }, { ariaDescribedby: 'mine' }));
    expect(input().getAttribute('aria-describedby')).toBe('mine from-root');
    expect(root().hasAttribute('aria-describedby')).toBe(false);
  });

  it('gives the root id to the input', () => {
    mountView(() => numberField({ id: 'qty' }));
    expect(input().id).toBe('qty');
  });

  it('renders as another tag and merges onto a child with asChild', () => {
    mountView(() => h(NumberFieldRoot, { as: 'section' }, () => h(NumberFieldInput, { 'aria-label': 'Q' })));
    expect(root().tagName).toBe('SECTION');
    cleanup();
    mountView(() =>
      h(NumberFieldRoot, { asChild: true }, () => h('fieldset', [h(NumberFieldInput, { 'aria-label': 'Q' })])),
    );
    expect(root().tagName).toBe('FIELDSET');
    expect(input()).toBeInstanceOf(HTMLInputElement);
  });

  it('throws a clear error for a part outside a root', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() => mountView(() => h(NumberFieldInput))).toThrow(/NumberFieldInput> must be placed within/);
  });
});

describe('NumberField commit', () => {
  it('commits typed text on blur and emits once, never while typing', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ defaultValue: 1, 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(input());
    await userEvent.clear(input());
    await userEvent.type(input(), '42');
    expect(onUpdate).not.toHaveBeenCalled();
    expect(input().value).toBe('42');
    await userEvent.tab();
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith(42);
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(root().hasAttribute('data-dirty')).toBe(true);
  });

  it('becomes dirty by the change of the value, not by typing', async () => {
    mountView(() => inField());
    const formField = document.querySelector('[data-testid="field"]');
    await userEvent.type(input(), '7');
    expect(root().hasAttribute('data-dirty')).toBe(false);
    expect(formField?.hasAttribute('data-dirty')).toBe(false);
    await userEvent.tab();
    expect(root().hasAttribute('data-dirty')).toBe(true);
    expect(formField?.hasAttribute('data-dirty')).toBe(true);
  });

  it('commits on Enter without preventing the default, and clamps', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ defaultValue: 1, max: 10, 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(input());
    await userEvent.clear(input());
    await userEvent.type(input(), '500');
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    input().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(onUpdate).toHaveBeenCalledWith(10);
    await nextTick();
    expect(input().value).toBe('10');
  });

  it('empty text gives null; an unparsable text keeps the value', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ defaultValue: 3, 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(input());
    await userEvent.clear(input());
    await userEvent.type(input(), '-');
    await userEvent.tab();
    expect(onUpdate).not.toHaveBeenCalled();
    expect(input().value).toBe('3');
    await userEvent.click(input());
    await userEvent.clear(input());
    await userEvent.tab();
    expect(onUpdate).toHaveBeenCalledWith(null);
    expect(input().value).toBe('');
  });

  it('reports no change for unchanged text', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ defaultValue: 3, 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(input());
    await userEvent.tab();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('refuses a letter and a second decimal separator', async () => {
    mountView(() => numberField());
    await userEvent.click(input());
    await userEvent.type(input(), '12a');
    expect(input().value).toBe('12');
    await userEvent.type(input(), '.5.');
    expect(input().value).toBe('12.5');
  });

  it('accepts a minus only without a non-negative min', async () => {
    mountView(() => numberField({ min: 0 }));
    await userEvent.click(input());
    await userEvent.type(input(), '-');
    expect(input().value).toBe('');
    cleanup();
    mountView(() => numberField());
    await userEvent.click(input());
    await userEvent.type(input(), '-');
    expect(input().value).toBe('-');
  });

  it('reads the typed text in the locale of the field', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ locale: 'de-DE', 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(input());
    await userEvent.type(input(), '1.234,5');
    await userEvent.tab();
    expect(onUpdate).toHaveBeenCalledWith(1234.5);
    expect(input().value).toBe('1.234,5');
  });

  it('shows a change at once over a number the parent keeps', async () => {
    mountView(() => numberField({ modelValue: 3, 'onUpdate:modelValue': () => undefined }));
    await userEvent.click(input());
    await userEvent.clear(input());
    await userEvent.type(input(), '8');
    await userEvent.tab();
    expect(input().value).toBe('8');
  });

  it('follows a bound value and emits nothing for an outside write', async () => {
    const onUpdate = vi.fn();
    const parent = bound(2);
    mountView(() => numberField({ ...parent.props(), min: 0, max: 5, 'onUpdate:modelValue': onUpdate }));
    parent.value.value = 9;
    await nextTick();
    expect(input().value).toBe('9');
    expect(root().hasAttribute('data-invalid')).toBe(true);
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

describe('NumberField stepping', () => {
  const key = async (name: string): Promise<void> => {
    await userEvent.keyboard(name);
    await nextTick();
  };

  it('steps with arrows, large step with Shift and Page keys, limits with Home and End', async () => {
    mountView(() => numberField({ defaultValue: 5, min: 0, max: 100 }));
    input().focus();
    await key('{ArrowUp}');
    expect(input().value).toBe('6');
    await key('{ArrowDown}{ArrowDown}');
    expect(input().value).toBe('4');
    await key('{Shift>}{ArrowUp}{/Shift}');
    expect(input().value).toBe('14');
    await key('{PageDown}');
    expect(input().value).toBe('4');
    await key('{PageUp}');
    expect(input().value).toBe('14');
    await key('{Home}');
    expect(input().value).toBe('0');
    await key('{End}');
    expect(input().value).toBe('100');
  });

  it('leaves Home and End native without a limit', () => {
    mountView(() => numberField({ defaultValue: 5 }));
    input().focus();
    const event = new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true });
    input().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(input().value).toBe('5');
  });

  it('steps from null to min, else to 0, and does not snap', async () => {
    mountView(() => numberField({ min: 3 }));
    input().focus();
    await key('{ArrowDown}');
    expect(input().value).toBe('3');
    cleanup();
    mountView(() => numberField());
    input().focus();
    await key('{ArrowUp}');
    expect(input().value).toBe('0');
    cleanup();
    mountView(() => numberField({ defaultValue: 3, step: 5 }));
    input().focus();
    await key('{ArrowUp}');
    expect(input().value).toBe('8');
  });

  it('rounds float noise: 0.1, 0.2, 0.3', async () => {
    mountView(() => numberField({ defaultValue: 0, step: 0.1 }));
    input().focus();
    await key('{ArrowUp}');
    expect(input().value).toBe('0.1');
    await key('{ArrowUp}');
    expect(input().value).toBe('0.2');
    await key('{ArrowUp}');
    expect(input().value).toBe('0.3');
  });

  it('commits pending text before it steps', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ defaultValue: 1, 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(input());
    await userEvent.clear(input());
    await userEvent.type(input(), '20');
    await key('{ArrowUp}');
    expect(input().value).toBe('21');
    expect(onUpdate).toHaveBeenLastCalledWith(21);
  });

  it('does not step while read-only', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ defaultValue: 5, readonly: true, 'onUpdate:modelValue': onUpdate }));
    input().focus();
    await key('{ArrowUp}');
    expect(input().value).toBe('5');
    expect(input().readOnly).toBe(true);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('does not step while disabled, by a button or a key', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ defaultValue: 5, disabled: true, 'onUpdate:modelValue': onUpdate }));
    for (const button of [increment(), decrement()]) {
      expect(button?.disabled).toBe(true);
      button?.click();
    }
    await fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(input().value).toBe('5');
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('steps with a press of the buttons and a click without a pointer', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ defaultValue: 5, 'onUpdate:modelValue': onUpdate }));
    increment()?.click();
    await nextTick();
    expect(input().value).toBe('6');
    decrement()?.click();
    decrement()?.click();
    await nextTick();
    expect(input().value).toBe('4');
    expect(onUpdate).toHaveBeenCalledTimes(3);
  });

  it('keeps the focus in the input on a mouse press, and steps at the press', async () => {
    mountView(() => numberField({ defaultValue: 5 }));
    const button = increment();
    if (!button) throw new Error('No button');
    const down = new Event('pointerdown', { bubbles: true, cancelable: true });
    Object.assign(down, { button: 0, pointerType: 'mouse' });
    button.dispatchEvent(down);
    document.dispatchEvent(new Event('pointerup'));
    await nextTick();
    expect(down.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(input());
    expect(input().value).toBe('6');
  });

  it('repeats while held, with the machine timings, and stops on release and removal', async () => {
    vi.useFakeTimers();
    const onUpdate = vi.fn();
    mountView(() => numberField({ defaultValue: 0, 'onUpdate:modelValue': onUpdate }));
    const button = increment();
    if (!button) throw new Error('No button');
    const down = new Event('pointerdown', { bubbles: true, cancelable: true });
    Object.assign(down, { button: 0, pointerType: 'mouse' });
    button.dispatchEvent(down);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(399);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1 + 120);
    expect(onUpdate).toHaveBeenCalledTimes(4);
    document.dispatchEvent(new Event('pointerup'));
    await vi.advanceTimersByTimeAsync(600);
    expect(onUpdate).toHaveBeenCalledTimes(4);
    button.dispatchEvent(down);
    cleanup();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops a hold at the limit', async () => {
    vi.useFakeTimers();
    mountView(() => numberField({ defaultValue: 8, max: 10 }));
    const button = increment();
    if (!button) throw new Error('No button');
    const down = new Event('pointerdown', { bubbles: true, cancelable: true });
    Object.assign(down, { button: 0, pointerType: 'mouse' });
    button.dispatchEvent(down);
    await vi.advanceTimersByTimeAsync(2000);
    expect(input().value).toBe('10');
    expect(button.disabled).toBe(true);
    expect(button.hasAttribute('data-disabled')).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('NumberField steppers', () => {
  it('disables a stepper at its limit, with the field, and by its own prop', () => {
    mountView(() => numberField({ defaultValue: 10, min: 1, max: 10 }));
    expect(increment()?.disabled).toBe(true);
    expect(decrement()?.disabled).toBe(false);
    cleanup();
    mountView(() => numberField({ defaultValue: 5, disabled: true }));
    expect(increment()?.disabled).toBe(true);
    expect(decrement()?.disabled).toBe(true);
    expect(input().disabled).toBe(true);
    cleanup();
    mountView(() => numberField({ defaultValue: 5, readonly: true }));
    expect(increment()?.hasAttribute('data-disabled')).toBe(true);
    cleanup();
    mountView(() =>
      h(NumberFieldRoot, null, () => [h(NumberFieldInput, { 'aria-label': 'Q' }), h(NumberFieldIncrementOwn)]),
    );
    expect(increment()?.disabled).toBe(true);
    expect(decrement()).toBeNull();
  });

  it('shows the content of the author instead of the icon', () => {
    mountView(() =>
      h(NumberFieldRoot, null, () => [h(NumberFieldInput, { 'aria-label': 'Q' }), h(NumberFieldIncrementText)]),
    );
    expect(increment()?.textContent).toBe('More');
    expect(increment()?.querySelector('svg')).toBeNull();
  });

  it('works without any stepper part', async () => {
    mountView(() => h(NumberFieldRoot, { defaultValue: 1 }, () => h(NumberFieldInput, { 'aria-label': 'Q' })));
    input().focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(input().value).toBe('2');
  });

  it('exposes focus() and reset()', async () => {
    const handle = ref<{ focus: () => void; reset: () => void; element: Element | null } | null>(null);
    mountView(() =>
      h(NumberFieldRoot, { ref: handle, invalid: true }, () => h(NumberFieldInput, { 'aria-label': 'Q' })),
    );
    handle.value?.focus();
    expect(document.activeElement).toBe(input());
    await userEvent.tab();
    expect(input().getAttribute('aria-invalid')).toBe('true');
    handle.value?.reset();
    await nextTick();
    expect(input().hasAttribute('aria-invalid')).toBe(false);
    expect(handle.value?.element).toBe(root());
  });

  it('tracks focus on the root', async () => {
    mountView(() => numberField());
    await fireEvent.focus(input());
    expect(root().hasAttribute('data-focused')).toBe(true);
    await fireEvent.blur(input());
    expect(root().hasAttribute('data-focused')).toBe(false);
  });
});
