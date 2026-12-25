// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateField } from '../../date-field';
import { DatePicker } from '../../date-picker';
import { FormField } from '../../form-field';
import { TimeField } from '../../time-field';
import { TimePicker } from '../../time-picker';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

const value = new Date(2026, 11, 5, 14, 35);

const fields: readonly { readonly name: string; readonly ui: (onValueChange: () => void) => ReactElement }[] = [
  {
    name: 'the Date field',
    ui: (spy) => <DateField.Root aria-label="Day" defaultValue={value} onValueChange={spy} />,
  },
  {
    name: 'the Time field',
    ui: (spy) => <TimeField.Root aria-label="Time" defaultValue={value} onValueChange={spy} />,
  },
  {
    name: 'the Time picker',
    ui: (spy) => <TimePicker.Root aria-label="Time" defaultValue={value} onValueChange={spy} />,
  },
  {
    name: 'the Date picker',
    ui: (spy) => <DatePicker.Root aria-label="Day" defaultValue={value} onValueChange={spy} />,
  },
];

describe.each(fields)('$name in a read-only FormField', ({ ui }) => {
  it.each(['{ArrowUp}', '{Backspace}'])('changes nothing on %s', async (key) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<FormField readOnly>{ui(onValueChange)}</FormField>);
    const [first] = screen.getAllByRole('spinbutton');
    const text = first.textContent;
    first.focus();
    await user.keyboard(key);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(first.textContent).toBe(text);
  });
});
