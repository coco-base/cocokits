// @vitest-environment jsdom
import { act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubTopLayer } from '../../time-picker/tests/fixtures';
import { dateTimeRows, renderInForm, type FormHost } from './date-time-fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const facts = (host: FormHost): readonly boolean[] =>
  ['data-invalid', 'data-submitted'].map((name) => host.element().hasAttribute(name));

describe.each(dateTimeRows)('a blocked submit of a required, empty $name', (row) => {
  it('shows invalid and submitted until reset(), and again after the next one', async () => {
    const host = renderInForm(row, { required: true });
    expect(facts(host)).toEqual([false, false]);
    await host.submit();
    expect(facts(host)).toEqual([true, true]);
    act(() => {
      host.element().reset();
    });
    expect(facts(host)).toEqual([false, false]);
    await host.submit();
    expect(facts(host)).toEqual([true, true]);
  });

  it('shows invalid and submitted until a form reset, and again after the next one', async () => {
    const host = renderInForm(row, { required: true });
    await host.submit();
    expect(facts(host)).toEqual([true, true]);
    await host.resetForm();
    expect(facts(host)).toEqual([false, false]);
    expect(host.onValueChange).not.toHaveBeenCalled();
    await host.submit();
    expect(facts(host)).toEqual([true, true]);
  });
});
