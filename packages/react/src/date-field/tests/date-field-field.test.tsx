// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { DateField } from '../index';
import { Day, group, segment, spinbuttons } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Field(own: Record<string, unknown>): React.ReactElement {
  return (
    <StrictMode>
      <FormField
        id="birth"
        data-testid="field"
        label={<Label>Birthday</Label>}
        hint={<Hint>Day, month and year.</Hint>}
        error={<FieldError>Pick a date.</FieldError>}
        {...own}
      >
        <DateField.Root locale="en-US" />
      </FormField>
    </StrictMode>
  );
}

describe('DateField in a FormField', () => {
  it('names the group with the Label, which has no for', () => {
    render(<Field />);
    expect(screen.getByRole('group', { name: 'Birthday' })).toBe(group());
    expect(screen.getByText('Birthday').hasAttribute('for')).toBe(false);
    expect(group().id).toBe('birth-control');
    expect(segment('month').getAttribute('aria-label')).toBe('month');
    expect(segment('month').getAttribute('aria-labelledby')).toBe('birth-control-month birth-label');
  });

  it('describes the first segment by the hint, and every segment while the invalid state shows', async () => {
    const user = userEvent.setup();
    render(<Field invalid />);
    const [first, second] = spinbuttons();
    expect(first.getAttribute('aria-describedby')).toContain('birth-hint-1');
    expect(second.hasAttribute('aria-describedby')).toBe(false);
    await user.click(segment('month'));
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(second.getAttribute('aria-describedby')).toContain('birth-hint-1');
    expect(first.getAttribute('aria-invalid')).toBe('true');
  });

  it('focuses the first segment on a press on the box outside a segment', async () => {
    const user = userEvent.setup();
    render(<Field />);
    const box = must(document.querySelector<HTMLElement>('.cck-form-field__input-wrapper'));
    await user.click(box);
    expect(document.activeElement).toBe(segment('month'));
  });

  it('shows the focus of a read-only segment after a press on the box', async () => {
    const user = userEvent.setup();
    render(<Field readOnly />);
    const focus = vi.spyOn(segment('month'), 'focus');
    await user.click(must(document.querySelector<HTMLElement>('.cck-form-field__input-wrapper')));
    expect(document.activeElement).toBe(segment('month'));
    expect(focus.mock.calls).toEqual([[{ focusVisible: true }]]);
  });

  it('keeps the focus on the segment that is pressed', async () => {
    const user = userEvent.setup();
    render(<Field />);
    await user.click(segment('year'));
    expect(document.activeElement).toBe(segment('year'));
  });

  it('takes the facts of the field: disabled and required reach the root', () => {
    render(<Field disabled required />);
    expect(group().hasAttribute('data-disabled')).toBe(true);
    expect(group().hasAttribute('data-required')).toBe(true);
  });
});

describe('the focus visits of a DateField', () => {
  it('reports one focus and one blur, also when a focusout keeps the focus', async () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(<Day onFocus={onFocus} onBlur={onBlur} />);
    act(() => {
      segment('day').focus();
    });
    // The browser window loses the focus and gets it back: the segment stays the active element.
    await act(async () => {
      fireEvent.focusOut(segment('day'));
      await Promise.resolve();
    });
    fireEvent.focusIn(segment('day'));
    expect(onFocus).toHaveBeenCalledOnce();
    expect(onBlur).not.toHaveBeenCalled();
    expect(group().hasAttribute('data-touched')).toBe(false);
    await act(async () => {
      segment('day').blur();
      await Promise.resolve();
    });
    expect(onBlur).toHaveBeenCalledOnce();
    expect(group().hasAttribute('data-touched')).toBe(true);
    act(() => {
      segment('day').focus();
    });
    expect(onFocus).toHaveBeenCalledTimes(2);
  });
});

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected the element to exist.');
  return value;
}
