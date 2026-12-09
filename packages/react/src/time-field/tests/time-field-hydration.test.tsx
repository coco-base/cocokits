// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TimeField } from '../index';

const cases: readonly [string, ReactElement][] = [
  ['empty', <TimeField.Root aria-label="Start" locale="en-US" />],
  ['en-US 12-hour with a value', <TimeField.Root aria-label="Start" locale="en-US" defaultValue="2026-12-05T14:35" />],
  ['de-DE with seconds', <TimeField.Root aria-label="Start" locale="de-DE" granularity="second" name="t" />],
  ['fa-IR', <TimeField.Root aria-label="Start" locale="fa-IR" defaultValue="2026-12-05T14:35" />],
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('TimeField hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', (_name, ui) => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{ui}</StrictMode>);
    const field = (): string | undefined => host.querySelector('.cck-time-field')?.outerHTML;
    const before = field();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<StrictMode>{ui}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    expect(field()).toBe(before);
    expect(before).toBeDefined();
  });
});
