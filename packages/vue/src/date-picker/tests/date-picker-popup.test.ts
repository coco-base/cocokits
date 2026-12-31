// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { stubLayout } from '../../internal/tests/stub-layout';
import { providing } from '../../internal/tests/config-levels';
import type { PopoverConfig } from '../../popover';
import { DatePickerContent, DatePickerField, DatePickerTrigger, type DateRange } from '../index';
import {
  content,
  dayButton,
  mountView,
  picker,
  rangePicker,
  root,
  segment,
  settle,
  stubTopLayer,
  trigger,
} from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type Listener = (event: Event) => void;

const kinds = [
  { kind: 'Date picker', make: picker, ends: [undefined], value: '2026-12-05' },
  {
    kind: 'Date range picker',
    make: rangePicker,
    ends: ['start', 'end'],
    value: { start: '2026-12-05', end: '2026-12-08' },
  },
] as const;

describe.each(kinds)('the popup of a $kind', ({ make, ends, value }) => {
  /** The picker with its parts written out, so the popup can take props. */
  const withContent = (contentProps: Record<string, unknown>, props: Record<string, unknown> = {}): VNode =>
    make({ defaultValue: value, ...props }, () => [
      ...ends.map((position) => h(DatePickerField, position === undefined ? {} : { position })),
      h(DatePickerTrigger),
      h(DatePickerContent, contentProps),
    ]);
  const open = async (view: () => VNode | VNode[]): Promise<ReturnType<typeof userEvent.setup>> => {
    const user = userEvent.setup();
    mountView(view);
    await user.click(trigger());
    await settle();
    return user;
  };
  const inConfig =
    (popover: PopoverConfig, contentProps: Record<string, unknown> = {}) =>
    (): VNode | VNode[] =>
      providing(
        () => {
          provideConfig({ locale: 'en-US', popover });
        },
        () => withContent(contentProps),
      );
  const placed = (): readonly (string | null | undefined)[] => [
    content()?.getAttribute('data-side'),
    content()?.getAttribute('data-align'),
  ];

  it('opens on the side of the app-wide Popover config', async () => {
    await open(inConfig({ side: 'top' }));
    expect(placed()).toEqual(['top', 'start']);
  });

  it('opens on its own side, which wins over the Popover config', async () => {
    stubLayout(() => document.querySelector('.cck-date-picker'));
    await open(inConfig({ side: 'top' }, { side: 'right' }));
    expect(placed()).toEqual(['right', 'start']);
  });

  it('opens at the bottom without a side and without a config', async () => {
    await open(() => withContent({}));
    expect(placed()).toEqual(['bottom', 'start']);
  });

  it('stays at the start edge whatever the align of the Popover config is', async () => {
    await open(inConfig({ align: 'end' }));
    expect(placed()).toEqual(['bottom', 'start']);
  });

  it.each<{ name: string; prop: string; act: (user: ReturnType<typeof userEvent.setup>) => Promise<void> }>([
    { name: 'Escape', prop: 'onEscapeKeyDown', act: (user) => user.keyboard('{Escape}') },
    { name: 'a press outside', prop: 'onPointerDownOutside', act: (user) => user.click(document.body) },
  ])('stays open with no open change when $name is refused', async ({ prop, act }) => {
    const opens: boolean[] = [];
    const refuse = vi.fn<Listener>((event) => {
      event.preventDefault();
    });
    const user = await open(() =>
      withContent({ [prop]: refuse }, { 'onUpdate:open': (next: boolean) => opens.push(next) }),
    );
    expect(opens).toEqual([true]);
    await act(user);
    await settle();
    expect(refuse).toHaveBeenCalledTimes(1);
    expect(content()).not.toBeNull();
    expect(opens).toEqual([true]);
  });
});

describe('DatePicker blocked days', () => {
  it('is invalid after the user typed a blocked date and left', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultValue: '2026-12-05', isDateUnavailable: (date: Date) => date.getDate() === 9 }));
    segment('day').focus();
    await user.keyboard('9');
    await user.click(document.body);
    await settle();
    expect(root().hasAttribute('data-invalid')).toBe(true);
    segment('day').focus();
    await user.keyboard('8');
    await user.click(document.body);
    await settle();
    expect(root().hasAttribute('data-invalid')).toBe(false);
  });

  it.each([
    { allow: true, reported: [[8, 12]] },
    { allow: false, reported: [] },
  ])('with allowNonContiguousRanges $allow, a pick over a blocked day reports $reported', async (row) => {
    const user = userEvent.setup();
    const reported: number[][] = [];
    mountView(() =>
      rangePicker({
        defaultFocusedValue: '2026-12-01',
        isDateUnavailable: (date: Date) => date.getDate() === 10,
        allowNonContiguousRanges: row.allow,
        'onUpdate:modelValue': ({ start, end }: DateRange) => reported.push([start.getDate(), end.getDate()]),
      }),
    );
    await user.click(trigger());
    await settle();
    await user.click(dayButton('2026-12-08'));
    await user.click(dayButton('2026-12-12'));
    expect(reported).toEqual(row.reported);
  });
});
