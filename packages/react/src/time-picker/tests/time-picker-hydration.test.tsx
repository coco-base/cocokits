// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimePicker } from '../index';
import { stubTopLayer } from './fixtures';

const cases: readonly [string, ReactElement][] = [
  ['empty', <TimePicker.Root aria-label="Start" locale="en-US" />],
  ['en-US with a value', <TimePicker.Root aria-label="Start" locale="en-US" defaultValue="2026-12-05T14:35" />],
  [
    'de-DE with seconds and a name',
    <TimePicker.Root aria-label="Start" locale="de-DE" granularity="second" name="t" />,
  ],
  ['fa-IR', <TimePicker.Root aria-label="Start" locale="fa-IR" defaultValue="2026-12-05T14:35" />],
  ['open at start', <TimePicker.Root aria-label="Start" locale="en-US" defaultOpen min="09:00" max="10:00" />],
];

beforeEach(() => {
  stubTopLayer();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('TimePicker hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', async (name, ui) => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{ui}</StrictMode>);
    const picker = (): string | undefined => host.querySelector('.cck-time-picker')?.outerHTML;
    const before = picker();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<StrictMode>{ui}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    expect(before).toBeDefined();
    if (name === 'open at start') {
      expect((await screen.findByRole('listbox')).querySelectorAll('[role="option"]')).toHaveLength(3);
    } else {
      expect(picker()).toBe(before);
    }
  });
});
