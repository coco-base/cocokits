// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CalendarRoot } from '../../calendar';
import {
  content,
  dayButton,
  mountView,
  must,
  picker,
  root,
  segment,
  settle,
  shown,
  stubTopLayer,
  trigger,
} from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const DAY = new Date(2026, 11, 5, 9, 30);

/** Opens the picker and forgets the report of the opening. */
async function open(props: Record<string, unknown> = {}) {
  const user = userEvent.setup();
  const onValue = vi.fn();
  const onOpen = vi.fn();
  mountView(() => picker({ defaultValue: DAY, 'onUpdate:modelValue': onValue, 'onUpdate:open': onOpen, ...props }));
  await user.click(trigger());
  await settle();
  onOpen.mockClear();
  return { user, onValue, onOpen };
}

const cell = (text: string): HTMLElement =>
  must(
    [...document.querySelectorAll<HTMLElement>('.cck-calendar__cell-trigger')].find(
      (element) => element.textContent.trim() === text,
    ),
  );

describe('DatePicker, a pick of the day that is selected already', () => {
  it.each(['click', '{Enter}', '{ArrowRight}{ArrowLeft} '])(
    'closes the popup and reports no value, by %s',
    async (by) => {
      const { user, onValue, onOpen } = await open();
      if (by === 'click') await user.click(dayButton('2026-12-05'));
      else await user.keyboard(by);
      await settle();
      expect(onOpen.mock.calls).toEqual([[false]]);
      expect(onValue).not.toHaveBeenCalled();
      expect(content()).toBeNull();
      expect(root().contains(document.activeElement)).toBe(true);
      expect(root().hasAttribute('data-dirty')).toBe(false);
    },
  );

  it('closes the popup of a value that the parent holds', async () => {
    const { user, onValue } = await open({ defaultValue: undefined, modelValue: DAY });
    await user.click(dayButton('2026-12-05'));
    await settle();
    expect(onValue).not.toHaveBeenCalled();
    expect(content()).toBeNull();
  });

  it.each([
    ['month', 'Dec'],
    ['year', '2026'],
  ])('closes the popup for the same %s, the smallest view', async (minView, text) => {
    const { user, onValue, onOpen } = await open({ minView, defaultView: minView });
    await user.click(cell(text));
    await settle();
    expect(onOpen.mock.calls).toEqual([[false]]);
    expect(onValue).not.toHaveBeenCalled();
  });

  it('keeps the popup open for a month that only opens its days', async () => {
    const { user, onOpen } = await open({ defaultView: 'month' });
    await user.click(cell('Dec'));
    await settle();
    expect(onOpen).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
  });

  it.each([
    ['closeOnSelect is off', { closeOnSelect: false }],
    ['the day is unavailable now', { isDateUnavailable: (date: Date) => date.getDate() === 5 }],
  ])('stays open when %s', async (_name, props) => {
    const { user, onOpen } = await open(props);
    await user.click(dayButton('2026-12-05'));
    await settle();
    expect(onOpen).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
  });

  it('shows the day again in a half-cleared field', async () => {
    const { user } = await open();
    await user.keyboard('{Escape}');
    await settle();
    segment('day').focus();
    await user.keyboard('{Backspace}');
    await user.click(trigger());
    await settle();
    await user.click(dayButton('2026-12-05'));
    await settle();
    expect(content()).toBeNull();
    expect(shown()).toEqual(['12', '5', '2026']);
  });
});

describe('Calendar, a pick of the day that is selected already', () => {
  it('reports nothing on its own', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    mountView(() =>
      h(CalendarRoot, { 'aria-label': 'Day', locale: 'en-US', defaultValue: DAY, 'onUpdate:modelValue': onValue }),
    );
    await user.click(dayButton('2026-12-05'));
    expect(onValue).not.toHaveBeenCalled();
  });
});
