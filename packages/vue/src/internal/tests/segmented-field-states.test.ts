// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateFieldRoot } from '../../date-field';
import { DatePickerRoot } from '../../date-picker';
import { FormField } from '../../form-field';
import { TimeFieldRoot } from '../../time-field';
import { TimePickerRoot } from '../../time-picker';
import { mountView } from './mount-helpers';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const value = new Date(2026, 11, 5, 10, 30);

describe('a read-only FormField', () => {
  it.each<{ name: string; ui: (props: Record<string, unknown>) => VNode }>([
    { name: 'the Date field', ui: (props) => h(DateFieldRoot, props) },
    { name: 'the Time field', ui: (props) => h(TimeFieldRoot, props) },
    { name: 'the Time picker', ui: (props) => h(TimePickerRoot, props) },
    { name: 'the Date picker', ui: (props) => h(DatePickerRoot, props) },
  ])('keeps the value of $name on ArrowUp and Backspace', async ({ ui }) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    mountView(() =>
      h(FormField, { readonly: true }, () =>
        ui({ 'aria-label': 'Start', locale: 'en-US', modelValue: value, 'onUpdate:modelValue': onChange }),
      ),
    );
    await nextTick();
    const segment = screen.getAllByRole('spinbutton')[0];
    const text = segment.textContent;
    await user.click(segment);
    expect(document.activeElement).toBe(segment);
    await user.keyboard('{ArrowUp}{Backspace}');
    expect(onChange).not.toHaveBeenCalled();
    expect(segment.textContent).toBe(text);
  });
});
