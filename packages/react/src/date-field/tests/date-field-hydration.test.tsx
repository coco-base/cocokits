// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { DateField } from '../index';

const cases: readonly [string, ReactElement][] = [
  ['empty', <DateField.Root aria-label="Day" locale="en-US" />],
  ['with a value', <DateField.Root aria-label="Day" locale="en-US" name="d" defaultValue="2026-12-05" />],
  ['de-DE', <DateField.Root aria-label="Day" locale="de-DE" defaultValue="2026-12-05" />],
  ['fa-IR', <DateField.Root aria-label="Day" locale="fa-IR" defaultValue="2026-12-05" />],
  ['required and empty', <DateField.Root aria-label="Day" name="d" required />],
];
const inField = (
  <FormField id="f" label={<Label>Birthday</Label>}>
    <DateField.Root defaultValue="2026-12-05" />
  </FormField>
);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DateField hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', (_name, ui) => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{ui}</StrictMode>);
    const field = (): string | undefined => host.querySelector('.cck-date-field')?.outerHTML;
    const before = field();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<StrictMode>{ui}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    expect(field()).toBe(before);
    expect(before).toBeDefined();
  });
});

describe('DateField hydration in a FormField', () => {
  it('hydrates without a mismatch and names the group by the Label once it has mounted', () => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{inField}</StrictMode>);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<StrictMode>{inField}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    expect(host.querySelector('.cck-date-field')?.getAttribute('aria-labelledby')).toBe('f-label');
  });
});
