// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Popover } from '../index';
import { nextFrame, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

it.each([
  { mode: 'open', modal: true, end: 'first', start: 'last' },
  { mode: 'open', modal: false, end: 'after', start: 'Share' },
  { mode: 'closed', modal: true, end: 'first', start: 'last' },
  { mode: 'closed', modal: false, end: 'after', start: 'Share' },
] as const)('Tab leaves the guards in the shadow root: $mode, modal $modal', async ({ mode, modal, end, start }) => {
  const container = document.createElement('div');
  const root = document.body.appendChild(document.createElement('div')).attachShadow({ mode });
  root.append(container);
  render(
    <>
      <Popover.Root modal={modal}>
        <Popover.Trigger>Share</Popover.Trigger>
        <Popover.Content aria-label="Share link">
          <button>first</button>
          <button>last</button>
        </Popover.Content>
      </Popover.Root>
      <button>after</button>
    </>,
    { container },
  );
  const button = (name: string): HTMLElement | undefined =>
    [...root.querySelectorAll('button')].find((element) => element.textContent === name);
  for (const [from, side, to] of [
    ['last', 'nextElementSibling', end],
    ['first', 'previousElementSibling', start],
  ] as const) {
    const share = button('Share');
    if (share && !root.querySelector('[role=dialog]')) fireEvent.click(share);
    await nextFrame();
    await nextFrame();
    button(from)?.focus();
    const guard = root.querySelector('[role=dialog]')?.[side] as HTMLElement;
    expect(guard.tabIndex).toBe(0);
    guard.focus();
    expect(root.activeElement?.textContent).toBe(to);
    await nextFrame();
    await nextFrame();
    // The focus left the popover inside the shadow root, so it closes as in the page.
    if (to === 'after') expect(root.querySelector('[role=dialog]')).toBeNull();
  }
});
