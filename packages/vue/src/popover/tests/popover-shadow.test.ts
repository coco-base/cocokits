// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PopoverContent, PopoverRoot, PopoverTrigger } from '../index';
import { settle, stubOverlayBrowser } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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
  const View = defineComponent(() => () => [
    h(PopoverRoot, { modal }, () => [
      h(PopoverTrigger, null, () => 'Share'),
      h(PopoverContent, { 'aria-label': 'Share link' }, () => [h('button', 'first'), h('button', 'last')]),
    ]),
    h('button', 'after'),
  ]);
  render(View, { container });
  const button = (name: string): HTMLElement | undefined =>
    [...root.querySelectorAll('button')].find((element) => element.textContent === name);
  for (const [from, side, to] of [
    ['last', 'nextElementSibling', end],
    ['first', 'previousElementSibling', start],
  ] as const) {
    if (!root.querySelector('[role=dialog]')) button('Share')?.click();
    await settle();
    button(from)?.focus();
    const guard = root.querySelector('[role=dialog]')?.[side] as HTMLElement;
    expect(guard.tabIndex).toBe(0);
    guard.focus();
    expect(root.activeElement?.textContent).toBe(to);
    await settle();
    // The focus left the popover inside the shadow root, so it closes as in the page.
    if (to === 'after') expect(root.querySelector('[role=dialog]')).toBeNull();
  }
});
