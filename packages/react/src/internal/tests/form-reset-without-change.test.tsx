// @vitest-environment jsdom
import { act, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubTopLayer } from '../../time-picker/tests/fixtures';
import { must } from './choice-fixtures';
import { dateTimeRows, renderInForm, shown, spinbuttons } from './date-time-fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const focusFirst = (): void => {
  act(() => {
    must(spinbuttons()[0]).focus();
  });
};

describe.each(dateTimeRows)('a form reset of the $name', (row) => {
  it('reports nothing when the value did not change', async () => {
    const host = renderInForm(row, { defaultValue: row.first() });
    await host.resetForm();
    expect(host.onValueChange).not.toHaveBeenCalled();
  });

  it('reports the value at mount once after a change, with the reset event', async () => {
    const user = userEvent.setup();
    const host = renderInForm(row, { defaultValue: row.first() });
    const before = shown();
    focusFirst();
    await user.keyboard('{ArrowUp}');
    expect(host.onValueChange).toHaveBeenCalledTimes(1);
    host.onValueChange.mockClear();
    await host.resetForm();
    expect(host.onValueChange).toHaveBeenCalledExactlyOnceWith(row.first(), {
      reason: 'form-reset',
      event: expect.objectContaining({ type: 'reset' }) as unknown,
    });
    expect(shown()).toEqual(before);
    expect(host.element().hasAttribute('data-dirty')).toBe(false);
  });

  it('reports nothing when the parent bound an equal but other date', async () => {
    const host = renderInForm(row, { value: row.first() });
    host.setValue(row.first());
    await host.resetForm();
    expect(host.onValueChange).not.toHaveBeenCalled();
  });

  it('shows the value again over a half-typed segment and reports nothing', async () => {
    const user = userEvent.setup();
    const host = renderInForm(row, { defaultValue: row.first() });
    const before = shown();
    // One key empties a segment with one digit, so no other value is reported on the way.
    act(() => {
      must(spinbuttons().find((element) => /^\d$/.test(element.textContent))).focus();
    });
    await user.keyboard('{Delete}');
    expect(shown()).not.toEqual(before);
    await host.resetForm();
    expect(shown()).toEqual(before);
    expect(host.onValueChange).not.toHaveBeenCalled();
  });

  it.each([
    ['without a value', {}],
    ['with a bound empty value', { value: null }],
  ])('clears a half-typed segment of an empty control %s and reports nothing', async (_, props) => {
    const user = userEvent.setup();
    const host = renderInForm(row, props);
    const before = shown();
    focusFirst();
    await user.keyboard('1');
    expect(shown()).not.toEqual(before);
    await host.resetForm();
    expect(shown()).toEqual(before);
    expect(host.onValueChange).not.toHaveBeenCalled();
  });
});
