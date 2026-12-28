// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { provideCalendarConfig } from '../../calendar';
import { provideDateFieldConfig } from '../../date-field';
import { providing } from '../../internal/tests/config-levels';
import { DatePickerContent, DatePickerTrigger, provideDatePickerConfig, type DatePickerConfig } from '../index';
import { content, dayButton, mountView, picker, settle, shown, stubTopLayer, trigger } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

interface Levels {
  readonly app?: DatePickerConfig;
  readonly outer?: DatePickerConfig;
  readonly nearest?: DatePickerConfig;
  readonly instance?: Record<string, unknown>;
}

/** The picker below the app-wide key and two per-component providers. */
const tree = (levels: Levels): VNode | VNode[] =>
  providing(
    () => {
      provideConfig({ locale: 'en-US', datePicker: levels.app });
    },
    () =>
      providing(
        () => {
          provideDatePickerConfig({ ...levels.outer });
        },
        () =>
          providing(
            () => {
              provideDatePickerConfig({ ...levels.nearest });
            },
            () => picker({ locale: undefined, defaultValue: '2026-12-05', ...levels.instance }),
          ),
      ),
  );

const picked = async (): Promise<boolean> => {
  const user = userEvent.setup();
  await user.click(trigger());
  await settle();
  await user.click(dayButton('2026-12-10'));
  await settle();
  return content() === null;
};

describe('DatePicker config', () => {
  it('closeOnSelect comes from each level, the nearest first, and the instance wins', async () => {
    const cases: readonly [Levels, boolean][] = [
      [{}, true],
      [{ app: { closeOnSelect: false } }, false],
      [{ app: { closeOnSelect: false }, outer: { closeOnSelect: true } }, true],
      [{ outer: { closeOnSelect: true }, nearest: { closeOnSelect: false } }, false],
      [{ nearest: { closeOnSelect: false }, instance: { closeOnSelect: true } }, true],
    ];
    for (const [levels, closes] of cases) {
      mountView(() => tree(levels));
      expect(await picked()).toBe(closes);
      cleanup();
    }
  });

  it('labels merge one text at a time over the levels, and name the trigger and the popup', async () => {
    const user = userEvent.setup();
    mountView(() =>
      tree({
        app: { labels: { openCalendar: 'App open', calendar: 'App calendar' } },
        outer: { labels: { openCalendar: 'Outer open' } },
        instance: { labels: { calendar: 'Instance calendar' } },
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Outer open' }));
    await settle();
    expect(screen.getByRole('dialog', { name: 'Instance calendar' })).toBeTruthy();
  });

  it('gives the calendar config to the inner calendar and the date field config to the segments', async () => {
    const user = userEvent.setup();
    mountView(() =>
      providing(
        () => {
          provideConfig({ locale: 'en-US' });
          provideDateFieldConfig({ labels: { yearPlaceholder: 'jjjj' } });
          provideCalendarConfig({ firstDayOfWeek: 1 });
        },
        () => picker({ locale: undefined }),
      ),
    );
    expect(shown()).toEqual(['mm', 'dd', 'jjjj']);
    await user.click(trigger());
    await settle();
    const heads = [...document.querySelectorAll('.cck-calendar__head-cell')].map((cell) => cell.textContent);
    // Narrow weekday names: the week starts on Monday, not on Sunday.
    expect(heads[0]).toBe('M');
  });

  it('wins with the dayConfig of the picker over the one of the Calendar config', async () => {
    const user = userEvent.setup();
    mountView(() =>
      providing(
        () => {
          provideCalendarConfig({
            dayConfig: (day) => (day.iso === '2026-12-09' ? { unavailable: true } : undefined),
          });
        },
        () =>
          picker({
            defaultValue: '2026-12-05',
            dayConfig: (day: { iso: string }) => (day.iso === '2026-12-11' ? { unavailable: true } : undefined),
          }),
      ),
    );
    await user.click(trigger());
    await settle();
    expect(dayButton('2026-12-11').hasAttribute('data-unavailable')).toBe(true);
    expect(dayButton('2026-12-09').hasAttribute('data-unavailable')).toBe(false);
  });

  it('lets the own aria-label of the trigger and the popup win over labels, and takes labels again without it', async () => {
    const user = userEvent.setup();
    const own = ref<string | null | undefined>('own');
    mountView(() =>
      picker({ labels: { openCalendar: 'Open it', calendar: 'Days' } }, () => [
        h(DatePickerTrigger, { 'aria-label': own.value }),
        h(DatePickerContent, { 'aria-label': own.value }),
      ]),
    );
    const names = (): (string | null | undefined)[] =>
      [document.querySelector('.cck-date-picker__trigger'), content()].map((element) =>
        element?.getAttribute('aria-label'),
      );
    await user.click(screen.getByRole('button', { name: 'own' }));
    await settle();
    expect(names()).toEqual(['own', 'own']);
    own.value = 'changed';
    await nextTick();
    expect(names()).toEqual(['changed', 'changed']);
    own.value = undefined;
    await nextTick();
    expect(names()).toEqual(['Open it', 'Days']);
    for (const none of ['', null]) {
      own.value = none;
      await nextTick();
      expect(names()).toEqual(['Open it', 'Days']);
    }
  });
});
