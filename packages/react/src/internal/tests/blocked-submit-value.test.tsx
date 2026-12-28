// @vitest-environment jsdom
import { act, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubTopLayer } from '../../time-picker/tests/fixtures';
import { must } from './choice-fixtures';
import { dateTimeRows, renderInForm, spinbuttons, type FormHost } from './date-time-fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const facts = (host: FormHost): readonly boolean[] =>
  ['data-invalid', 'data-submitted'].map((name) => host.element().hasAttribute(name));

describe.each(dateTimeRows)('the look of a blocked submit of the $name', (row) => {
  it('goes when the parent writes a value', async () => {
    const host = renderInForm(row, { value: null, required: true });
    await host.submit();
    expect(facts(host)).toEqual([true, true]);
    host.setValue(row.first());
    expect(facts(host)).toEqual([false, false]);
  });

  it('goes when the user fills the control', async () => {
    const user = userEvent.setup();
    const host = renderInForm(row, { required: true });
    await host.submit();
    act(() => {
      must(spinbuttons()[0]).focus();
    });
    await user.keyboard(row.keys);
    expect(host.onValueChange).toHaveBeenCalled();
    expect(facts(host)).toEqual([false, false]);
  });

  it('stays when the parent writes null again', async () => {
    const host = renderInForm(row, { value: null, required: true });
    await host.submit();
    host.setValue(null);
    expect(facts(host)).toEqual([true, true]);
  });

  it('stays when the parent writes an equal but other date', async () => {
    const host = renderInForm(row, { value: row.first() });
    must(document.querySelector<HTMLInputElement>('input[aria-hidden="true"]')).setCustomValidity('Taken');
    await host.submit();
    expect(facts(host)).toEqual([true, true]);
    host.setValue(row.first());
    expect(facts(host)).toEqual([true, true]);
    host.setValue(row.second());
    expect(facts(host)).toEqual([false, false]);
  });

  it('goes, but a new value outside max is still invalid', async () => {
    const host = renderInForm(row, { value: null, required: true, touched: true, max: row.max });
    await host.submit();
    host.setValue(row.second());
    expect(facts(host)).toEqual([true, false]);
    host.setValue(row.first());
    expect(facts(host)).toEqual([false, false]);
  });

  it('does not come back when the value is cleared again, until the next submit', async () => {
    const host = renderInForm(row, { value: null, required: true });
    await host.submit();
    host.setValue(row.first());
    host.setValue(null);
    expect(facts(host)).toEqual([false, false]);
    await host.submit();
    expect(facts(host)).toEqual([true, true]);
  });
});
