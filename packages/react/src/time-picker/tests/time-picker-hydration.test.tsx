// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimePicker, type TimePickerRootProps } from '../index';
import { stubTopLayer } from './fixtures';

interface HydrationCase {
  readonly name: string;
  readonly ui: ReactElement;
  /** The number of options the list has after hydration, when the model starts open. */
  readonly options?: number;
}

const cases: readonly HydrationCase[] = [
  { name: 'empty', ui: <TimePicker.Root aria-label="Start" locale="en-US" /> },
  {
    name: 'en-US with a value',
    ui: <TimePicker.Root aria-label="Start" locale="en-US" defaultValue="2026-12-05T14:35" />,
  },
  {
    name: 'de-DE with seconds and a name',
    ui: <TimePicker.Root aria-label="Start" locale="de-DE" granularity="second" name="t" />,
  },
  { name: 'fa-IR', ui: <TimePicker.Root aria-label="Start" locale="fa-IR" defaultValue="2026-12-05T14:35" /> },
  {
    name: 'open at start',
    ui: <TimePicker.Root aria-label="Start" locale="en-US" defaultOpen min="09:00" max="10:00" />,
    options: 3,
  },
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
  it.each(cases)('hydrates the server HTML without a mismatch: $name', async ({ ui, options }) => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{ui}</StrictMode>);
    const picker = (): string | undefined => host.querySelector('.cck-time-picker')?.outerHTML;
    const before = picker();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<StrictMode>{ui}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    expect(before).toBeDefined();
    if (options !== undefined) {
      expect((await screen.findByRole('listbox')).querySelectorAll('[role="option"]')).toHaveLength(options);
    } else {
      expect(picker()).toBe(before);
    }
  });

  it.each([
    { name: 'a bound open', open: { open: true } },
    { name: 'defaultOpen', open: { defaultOpen: true } },
  ])('is closed in the server HTML and in every client render with no option: $name', ({ open }) => {
    const states: unknown[] = [];
    const seen: TimePickerRootProps['render'] = (props) => {
      states.push((props as { 'data-state'?: string })['data-state']);
      return <div {...props} />;
    };
    const ui = <TimePicker.Root aria-label="Start" locale="en-US" options={[]} render={seen} {...open} />;
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(ui);
    const before = host.innerHTML;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(ui, { container: host, hydrate: true });
    // Only the picker's own message about the empty options, and no mismatch.
    expect(error.mock.calls).toEqual([[expect.stringMatching(/^CocoKits: .* empty `options` list/)]]);
    expect(host.innerHTML).toBe(before);
    expect(new Set(states)).toEqual(new Set(['closed']));
  });
});
