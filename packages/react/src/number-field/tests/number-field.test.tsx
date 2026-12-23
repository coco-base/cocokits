// @vitest-environment jsdom
import { act, cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import type { NumberFieldChangeDetails } from '../index';
import { decrease, Field, group, increase, must, spin } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** A field whose parent takes every change. */
function Controlled({
  initial = null,
  ...rest
}: { readonly initial?: number | null } & Record<string, unknown>): ReactElement {
  const [value, setValue] = useState<number | null>(initial);
  return (
    <>
      <Field
        {...rest}
        value={value}
        onValueChange={(next) => {
          setValue(next);
        }}
      />
      <output data-testid="out">{String(value)}</output>
    </>
  );
}

describe('NumberField text and commit', () => {
  it('shows the number in the format of the locale and an empty text for null', () => {
    const { unmount } = render(<Field defaultValue={1234.5} locale="de-DE" />);
    expect(spin().value).toBe('1.234,5');
    unmount();
    render(<Field />);
    expect(spin().value).toBe('');
  });

  it('shows a currency and a percent', () => {
    const { unmount } = render(<Field defaultValue={1234.5} formatOptions={{ style: 'currency', currency: 'EUR' }} />);
    expect(spin().value).toBe('€1,234.50');
    unmount();
    render(<Field defaultValue={0.5} formatOptions={{ style: 'percent' }} />);
    expect(spin().value).toBe('50%');
  });

  it('does not change the value while typing and commits on blur with the reason input-blur', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field onValueChange={onValueChange} />);
    await user.type(spin(), '12');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(spin().getAttribute('aria-valuenow')).toBeNull();
    await user.tab();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(12, expect.objectContaining({ reason: 'input-blur' }));
    expect(spin().value).toBe('12');
    expect(spin().getAttribute('aria-valuenow')).toBe('12');
  });

  it('becomes dirty by the change of the value, not by typing', async () => {
    const user = userEvent.setup();
    render(
      <FormField>
        <Field />
      </FormField>,
    );
    const formField = must(document.querySelector('.cck-form-field'));
    await user.type(spin(), '7');
    expect(group().hasAttribute('data-dirty')).toBe(false);
    expect(formField.hasAttribute('data-dirty')).toBe(false);
    await user.tab();
    expect(group().hasAttribute('data-dirty')).toBe(true);
    expect(formField.hasAttribute('data-dirty')).toBe(true);
  });

  it('commits on Enter with the reason keyboard and keeps the default of the key', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: number | null, details: NumberFieldChangeDetails) => void>();
    render(<Field onValueChange={onValueChange} />);
    await user.type(spin(), '7');
    const keydown = createEvent.keyDown(spin(), { key: 'Enter' });
    fireEvent(spin(), keydown);
    expect(keydown.defaultPrevented).toBe(false);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(7, expect.objectContaining({ reason: 'keyboard' }));
  });

  it('refuses a letter and a second decimal separator, and a minus when min is not below 0', async () => {
    const user = userEvent.setup();
    render(<Field min={0} />);
    await user.type(spin(), '12a.5.3-');
    expect(spin().value).toBe('12.53');
  });

  it('accepts a minus without min', async () => {
    const user = userEvent.setup();
    render(<Field />);
    await user.type(spin(), '-5');
    expect(spin().value).toBe('-5');
  });

  it('refuses a pasted text that is no number and accepts one that is', async () => {
    const user = userEvent.setup();
    render(<Field />);
    await user.click(spin());
    await user.paste('abc');
    expect(spin().value).toBe('');
    await user.paste('1,234.5');
    expect(spin().value).toBe('1,234.5');
  });

  it('lets an IME composition through', () => {
    render(<Field />);
    const event = new InputEvent('beforeinput', {
      inputType: 'insertCompositionText',
      data: 'x',
      isComposing: true,
      cancelable: true,
      bubbles: true,
    });
    spin().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('never refuses a deletion', async () => {
    const user = userEvent.setup();
    render(<Field defaultValue={123} />);
    await user.click(spin());
    await user.keyboard('{Backspace}{Backspace}');
    expect(spin().value).toBe('1');
  });

  it('clamps a typed number to the range and shows the limit', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field min={1} max={10} onValueChange={onValueChange} />);
    await user.type(spin(), '500');
    await user.tab();
    expect(spin().value).toBe('10');
    expect(onValueChange).toHaveBeenCalledWith(10, expect.anything());
  });

  it('rounds to the number the format shows', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field onValueChange={onValueChange} />);
    await user.type(spin(), '1.23456');
    await user.tab();
    expect(onValueChange).toHaveBeenCalledWith(1.235, expect.anything());
    expect(spin().value).toBe('1.235');
  });

  it('gives null for an empty text and emits it once', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field defaultValue={3} onValueChange={onValueChange} />);
    await user.clear(spin());
    await user.tab();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null, expect.objectContaining({ reason: 'input-blur' }));
    expect(spin().value).toBe('');
  });

  it('keeps the value and shows its text again for text with no number', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field defaultValue={3} onValueChange={onValueChange} />);
    await user.clear(spin());
    await user.type(spin(), '-');
    await user.tab();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(spin().value).toBe('3');
  });

  it('reports no change for an unchanged text', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field defaultValue={3} onValueChange={onValueChange} />);
    await user.click(spin());
    await user.tab();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('reads the digits of the locale', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field locale="fa-IR" onValueChange={onValueChange} />);
    await user.type(spin(), '۱۲');
    await user.tab();
    expect(onValueChange).toHaveBeenCalledWith(12, expect.anything());
  });
});

describe('NumberField keys and steps', () => {
  it('steps with the arrows, Shift and the Page keys, with the reason keyboard', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field defaultValue={5} onValueChange={onValueChange} />);
    await user.click(spin());
    await user.keyboard('{ArrowUp}');
    expect(spin().value).toBe('6');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(spin().value).toBe('4');
    await user.keyboard('{Shift>}{ArrowUp}{/Shift}');
    expect(spin().value).toBe('14');
    await user.keyboard('{PageDown}');
    expect(spin().value).toBe('4');
    await user.keyboard('{PageUp}');
    expect(spin().value).toBe('14');
    expect(onValueChange).toHaveBeenLastCalledWith(14, expect.objectContaining({ reason: 'keyboard' }));
  });

  it('commits the pending text first, then steps', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field defaultValue={5} onValueChange={onValueChange} />);
    await user.clear(spin());
    await user.type(spin(), '20{ArrowUp}');
    expect(spin().value).toBe('21');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(21, expect.objectContaining({ reason: 'keyboard' }));
  });

  it('steps from null to min, else 0, in both directions', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Field min={3} />);
    await user.click(spin());
    await user.keyboard('{ArrowDown}');
    expect(spin().value).toBe('3');
    unmount();
    render(<Field />);
    await user.click(spin());
    await user.keyboard('{ArrowUp}');
    expect(spin().value).toBe('0');
  });

  it('stops at the limits and sets them with Home and End', async () => {
    const user = userEvent.setup();
    render(<Field defaultValue={5} min={1} max={9} />);
    await user.click(spin());
    await user.keyboard('{End}');
    expect(spin().value).toBe('9');
    await user.keyboard('{ArrowUp}');
    expect(spin().value).toBe('9');
    await user.keyboard('{Home}');
    expect(spin().value).toBe('1');
  });

  it('leaves Home and End to the caret without a limit', () => {
    render(<Field defaultValue={5} />);
    const home = createEvent.keyDown(spin(), { key: 'Home' });
    fireEvent(spin(), home);
    expect(home.defaultPrevented).toBe(false);
    expect(spin().value).toBe('5');
  });

  it('keeps 0.1 plus 0.2 at 0.3 and does not snap to multiples of the step', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Field defaultValue={0.1} step={0.1} formatOptions={{ maximumFractionDigits: 2 }} />);
    await user.click(spin());
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(spin().value).toBe('0.3');
    unmount();
    render(<Field defaultValue={3} step={5} />);
    await user.click(spin());
    await user.keyboard('{ArrowUp}');
    expect(spin().value).toBe('8');
  });

  it('does not step while read-only, and keeps the focus', async () => {
    const user = userEvent.setup();
    render(<Field defaultValue={5} readOnly />);
    await user.click(spin());
    await user.keyboard('{ArrowUp}');
    expect(spin().value).toBe('5');
    expect(document.activeElement).toBe(spin());
  });

  it('does not step while disabled, by a button or a key', () => {
    const onValueChange = vi.fn();
    render(<Field defaultValue={5} disabled onValueChange={onValueChange} />);
    for (const stepper of [increase(), decrease()]) {
      expect(stepper.disabled).toBe(true);
      act(() => {
        stepper.click();
      });
    }
    fireEvent.keyDown(spin(), { key: 'ArrowUp' });
    expect(spin().value).toBe('5');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('steps with the buttons: a mouse press steps at once and leaves the focus in the input', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field defaultValue={5} onValueChange={onValueChange} />);
    await user.pointer({ keys: '[MouseLeft>]', target: increase() });
    await user.pointer({ keys: '[/MouseLeft]', target: increase() });
    expect(spin().value).toBe('6');
    expect(document.activeElement).toBe(spin());
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(6, expect.objectContaining({ reason: 'increment-press' }));
    await user.pointer({ keys: '[MouseLeft>]', target: decrease() });
    await user.pointer({ keys: '[/MouseLeft]', target: decrease() });
    expect(spin().value).toBe('5');
    expect(onValueChange).toHaveBeenLastCalledWith(5, expect.objectContaining({ reason: 'decrement-press' }));
  });

  it('steps once for a click without a pointer press', () => {
    render(<Field defaultValue={5} />);
    act(() => {
      increase().click();
    });
    expect(spin().value).toBe('6');
  });

  it('commits the pending text before a button step', async () => {
    const user = userEvent.setup();
    render(<Field defaultValue={5} />);
    await user.clear(spin());
    await user.type(spin(), '20');
    await user.pointer({ keys: '[MouseLeft>]', target: increase() });
    await user.pointer({ keys: '[/MouseLeft]', target: increase() });
    expect(spin().value).toBe('21');
  });
});

describe('NumberField controlled and uncontrolled', () => {
  it('takes every change of a controlled parent', async () => {
    const user = userEvent.setup();
    render(<Controlled initial={2} />);
    await user.click(spin());
    await user.keyboard('{ArrowUp}');
    expect(screen.getByTestId('out').textContent).toBe('3');
    expect(spin().value).toBe('3');
  });

  it('keeps the old number when a controlled parent does not take the change', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Field value={2} onValueChange={onValueChange} />);
    await user.click(spin());
    await user.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(spin().value).toBe('2');
  });

  it('shows a null value as empty and an outside write as it is, without a callback or a clamp', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Field value={null} max={10} onValueChange={onValueChange} />);
    expect(spin().value).toBe('');
    rerender(<Field value={50} max={10} onValueChange={onValueChange} />);
    expect(spin().value).toBe('50');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(group().hasAttribute('data-invalid')).toBe(true);
  });

  it('survives StrictMode without a double emit', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <StrictMode>
        <Field defaultValue={1} onValueChange={onValueChange} />
      </StrictMode>,
    );
    await user.click(spin());
    await user.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenCalledOnce();
  });
});
