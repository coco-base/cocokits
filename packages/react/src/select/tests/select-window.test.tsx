// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Select } from '../index';
import { must, nextTask, Opt, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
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
  render(
    <Select.Root
      filter={filter}
      onValueChange={(value) => log.push(`value ${String(value)}`)}
      onOpenChange={(open) => log.push(`open ${String(open)}`)}
    >
      <Select.Trigger aria-label="Dish">
        <Select.Value />
      </Select.Trigger>
      <Select.Content>
        <Select.Header>{filter && <Select.Search />}</Select.Header>
        <Opt value="Pizza">Pizza</Opt>
      </Select.Content>
    </Select.Root>,
    { container },
  );
  const trigger = must(container.querySelector('button'));
  fireEvent.click(trigger);
  await act(nextTask);
  const focused = must(root.activeElement);
  expect(focused.localName).toBe(filter ? 'input' : 'button');
  log.length = 0;
  fireEvent.focusOut(focused, { relatedTarget: null });
  await act(nextTask);
  expect(log).toEqual([]);
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
});
