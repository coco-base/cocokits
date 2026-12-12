// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { DatePicker, DateRangePicker } from '../index';
import { stubTopLayer } from './fixtures';

const cases: readonly [string, ReactElement][] = [
  ['empty', <DatePicker.Root aria-label="Visit" locale="en-US" />],
  ['with a value', <DatePicker.Root aria-label="Visit" locale="en-US" name="d" defaultValue="2026-12-05" />],
  ['de-DE', <DatePicker.Root aria-label="Visit" locale="de-DE" defaultValue="2026-12-05" />],
  ['minView month', <DatePicker.Root aria-label="Expiry" locale="en-US" minView="month" defaultValue="2026-12-05" />],
  ['minView year', <DatePicker.Root aria-label="Grad" locale="en-US" minView="year" defaultValue="2026-12-05" />],
  ['required and empty', <DatePicker.Root aria-label="Visit" name="d" required />],
  [
    'range',
    <DateRangePicker.Root aria-label="Trip" locale="en-US" defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} />,
  ],
  ['default open', <DatePicker.Root aria-label="Visit" locale="en-US" defaultOpen />],
];
const inField = (
  <FormField id="f" label={<Label>Visit</Label>}>
    <DatePicker.Root defaultValue="2026-12-05" />
  </FormField>
);

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DatePicker hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', (_name, ui) => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{ui}</StrictMode>);
    const picker = (): string | undefined => host.querySelector('.cck-date-picker')?.outerHTML;
    const before = picker();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<StrictMode>{ui}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    // A default-open popup appears after hydration, in the overlay container, so the trigger gets its `aria-controls`.
    const withoutControls = (html: string | undefined): string | undefined =>
      html?.replace(/ aria-controls="[^"]*"/, '');
    expect(withoutControls(picker())).toBe(withoutControls(before));
    expect(before).toBeDefined();
  });

  it('hydrates in a FormField and names the group by the Label once it has mounted', () => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{inField}</StrictMode>);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<StrictMode>{inField}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    expect(host.querySelector('.cck-date-picker')?.getAttribute('aria-labelledby')).toBe('f-label');
  });
});
