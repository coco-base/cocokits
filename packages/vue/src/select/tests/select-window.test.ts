// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SelectHeader, SelectSearch } from '../index';
import { item, must, selectRoot, settle, stubOverlayBrowser, view } from './fixtures';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

it.each([
  ['open', true],
  ['open', false],
  ['closed', true],
  ['closed', false],
] as const)('keeps its value and its list when the window is left, %s shadow root, filter %s', async (mode, filter) => {
  const log: string[] = [];
  const root = document.body.appendChild(document.createElement('div')).attachShadow({ mode });
  const container = root.appendChild(document.createElement('div'));
  const props = {
    filter,
    'onUpdate:modelValue': (value: unknown) => log.push(`value ${String(value)}`),
    'onUpdate:open': (open: boolean) => log.push(`open ${String(open)}`),
  };
  const items = () => [h(SelectHeader, null, () => (filter ? h(SelectSearch) : [])), item('Pizza')];
  render(
    view(() => selectRoot(props, { items })),
    { container },
  );
  const trigger = must(container.querySelector('button'));
  await fireEvent.click(trigger);
  await settle();
  const focused = must(root.activeElement);
  expect(focused.localName).toBe(filter ? 'input' : 'button');
  log.length = 0;
  await fireEvent.blur(focused);
  await fireEvent.focusOut(focused, { relatedTarget: null });
  await settle();
  expect(log).toEqual([]);
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
});
