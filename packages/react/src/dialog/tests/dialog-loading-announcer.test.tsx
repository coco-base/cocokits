// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { StrictMode, useRef, type ReactElement } from 'react';
import { useLoadingAnnouncer } from '@cocokits/react-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from '../index';
import { content, stubTopLayer } from './fixtures';

const FRAME = 16;

/** A control that is loading from its first render. */
function City(): ReactElement {
  const ref = useRef<HTMLInputElement>(null);
  const described = useLoadingAnnouncer({
    ref,
    loading: true,
    descriptionId: 'city-loading',
    description: 'Loading…',
    announcement: (name) => `${name}: loading`,
  });
  return (
    <label>
      City
      <input ref={ref} aria-busy="true" aria-describedby={described ? 'city-loading' : undefined} />
    </label>
  );
}

const tree = (
  <Dialog.Root defaultOpen>
    <Dialog.Content>
      <Dialog.Title>Address</Dialog.Title>
      <City />
    </Dialog.Content>
  </Dialog.Root>
);

function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** The loading descriptions and live regions of the page that are not in the dialog. */
const outside = (): Element[] =>
  Array.from(document.querySelectorAll('#city-loading, [aria-live]')).filter(
    (element) => !content()?.contains(element),
  );

beforeEach(() => {
  vi.useFakeTimers();
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

describe('a loading control in an open Dialog', () => {
  it.each([
    { name: 'plain', node: tree },
    { name: 'StrictMode', node: <StrictMode>{tree}</StrictMode> },
  ])('has its description and its live region in the dialog, and speaks there ($name)', ({ node }) => {
    render(node);
    expect(content()?.matches(':modal')).toBe(true);
    wait(FRAME);
    const dialog = content();
    const input = screen.getByLabelText('City');
    expect(dialog?.querySelector('#city-loading')?.textContent).toBe('Loading…');
    expect(dialog?.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
    expect(dialog?.querySelector('[aria-live="polite"]')?.textContent).toBe('');
    expect(outside()).toEqual([]);
    expect(input.getAttribute('aria-describedby')).toBe('city-loading');

    act(() => {
      input.focus();
    });
    expect(document.activeElement).toBe(input);
    wait(1000);
    expect(dialog?.querySelector('[aria-live="polite"]')?.textContent).toBe('City: loading');
    expect(outside()).toEqual([]);
  });
});
