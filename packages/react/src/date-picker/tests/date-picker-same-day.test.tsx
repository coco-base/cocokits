// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Calendar } from '../../calendar';
import { DatePickerConfigProvider, type DatePickerRootProps } from '../index';
import { content, dayButton, frames, must, Picker, root, segment, shown, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const DAY = new Date(2026, 11, 5, 9, 30);

/** Opens the picker and forgets the reports of the opening. */
async function open(props: Partial<DatePickerRootProps> = {}, wrap = (ui: ReactElement): ReactElement => ui) {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const onOpened = vi.fn();
  render(
    <StrictMode>
      {wrap(
        <Picker
          defaultValue={DAY}
          {...props}
          onValueChange={onValueChange}
          onOpenChange={(next, details) => {
            onOpened(next, details.reason, details.event?.type);
            props.onOpenChange?.(next, details);
          }}
        />,
      )}
    </StrictMode>,
  );
  await user.click(trigger());
  await frames();
  onOpened.mockClear();
  return { user, onValueChange, onOpened };
}

const cell = (text: string): HTMLElement =>
  must([...document.querySelectorAll<HTMLElement>('.cck-calendar__cell-trigger')].find((e) => e.textContent === text));

describe('DatePicker, a pick of the day that is selected already', () => {
  it.each(['click', '{Enter}', '{ArrowRight}{ArrowLeft} '])(
    'closes the popup and reports no value, by %s',
    async (by) => {
      const { user, onValueChange, onOpened } = await open();
      if (by === 'click') await user.click(dayButton('2026-12-05'));
      else await user.keyboard(by);
      await frames();
      expect(onOpened.mock.calls).toEqual([[false, 'select', 'click']]);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(content()).toBeNull();
      expect(root().contains(document.activeElement)).toBe(true);
      expect(root().hasAttribute('data-dirty')).toBe(false);
    },
  );

  it('closes the popup of a value that the parent holds', async () => {
    const { user, onValueChange } = await open({ value: DAY });
    await user.click(dayButton('2026-12-05'));
    await frames();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(content()).toBeNull();
  });

  it.each([
    ['month', 'Dec'],
    ['year', '2026'],
  ] as const)('closes the popup for the same %s, the smallest view', async (minView, text) => {
    const { user, onValueChange, onOpened } = await open({ minView, defaultView: minView });
    await user.click(cell(text));
    await frames();
    expect(onOpened.mock.calls).toEqual([[false, 'select', 'click']]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps the popup open for a month that only opens its days', async () => {
    const { user, onOpened } = await open({ defaultView: 'month' });
    await user.click(cell('Dec'));
    await frames();
    expect(onOpened).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
  });

  it.each([
    ['the prop', { closeOnSelect: false }, undefined],
    [
      'the config',
      {},
      (ui: ReactElement) => <DatePickerConfigProvider closeOnSelect={false}>{ui}</DatePickerConfigProvider>,
    ],
  ])('stays open with closeOnSelect off in %s', async (_name, props, wrap) => {
    const { user, onOpened } = await open(props, wrap);
    await user.click(dayButton('2026-12-05'));
    await frames();
    expect(onOpened).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
  });

  it('stays open when the app refuses the close', async () => {
    const { user, onOpened } = await open({
      onOpenChange: (next, details) => {
        if (!next) details.cancel();
      },
    });
    await user.click(dayButton('2026-12-05'));
    await frames();
    expect(onOpened).toHaveBeenCalledTimes(1);
    expect(content()).not.toBeNull();
  });

  it('stays open for a selected day that is unavailable now', async () => {
    const { user, onOpened } = await open({ isDateUnavailable: (date) => date.getDate() === 5 });
    await user.click(dayButton('2026-12-05'));
    await frames();
    expect(onOpened).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
  });

  it('shows the day again in a half-cleared field', async () => {
    const { user, onValueChange } = await open();
    await user.keyboard('{Escape}');
    await frames();
    segment('day').focus();
    await user.keyboard('{Backspace}');
    onValueChange.mockClear();
    await user.click(trigger());
    await frames();
    await user.click(dayButton('2026-12-05'));
    await frames();
    expect(content()).toBeNull();
    expect(shown()).toEqual(['12', '5', '2026']);
  });
});

describe('Calendar, a pick of the day that is selected already', () => {
  it('reports nothing on its own', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Calendar.Root aria-label="Day" locale="en-US" defaultValue={DAY} onValueChange={onValueChange} />);
    await user.click(dayButton('2026-12-05'));
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
