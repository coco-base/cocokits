// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { DatePicker, DateRangePicker } from '../index';
import { stubTopLayer } from './fixtures';

/** Renders the control and gives the name warnings of the next frames. */
const warningsOf = async (ui: ReactElement): Promise<string[]> => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  render(ui);
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  return warn.mock.calls.map((call) => String(call[0])).filter((text) => text.includes('no accessible name'));
};

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('the name warning of the date pickers', () => {
  it.each<[string, ReactElement]>([
    ['a Date picker with an aria-label', <DatePicker.Root key="a" aria-label="Visit" />],
    [
      'a Date picker in a Form field with a Label',
      <FormField key="b" label={<Label>Visit</Label>}>
        <DatePicker.Root />
      </FormField>,
    ],
    ['a Date range picker with an aria-label', <DateRangePicker.Root key="c" aria-label="Trip" />],
  ])('does not come for %s', async (_name, ui) => {
    expect(await warningsOf(ui)).toEqual([]);
  });

  it.each<[string, ReactElement]>([
    ['Date picker', <DatePicker.Root key="a" />],
    ['Date range picker', <DateRangePicker.Root key="b" />],
  ])('comes once for a %s without a name', async (_name, ui) => {
    const warnings = await warningsOf(ui);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('Put the picker in a FormField');
  });
});
