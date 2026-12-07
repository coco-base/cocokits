import { signal } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { provideCckCalendarConfig } from '@cocokits/angular/calendar';
import { provideCckDateFieldConfig } from '@cocokits/angular/date-field';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CCK_DATE_PICKER_CONFIG, CckDatePickerImports, provideCckDatePickerConfig } from '../index';
import { content, dayButton, frames, must, segment, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports];
const day = (iso: string) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8)));

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const pickAndRead = async (
  attrs: string,
  providers: Parameters<typeof render>[1] extends infer O ? (O extends { providers?: infer P } ? P : never) : never,
) => {
  const user = userEvent.setup();
  await render(`<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" ${attrs} />`, {
    imports,
    providers,
    componentProperties: { v: day('2026-12-05') },
  });
  await user.click(trigger());
  await user.click(dayButton('2026-12-10'));
  await frames();
  return content() === null;
};

describe('DatePicker config by level', () => {
  it('closes on select by default', async () => {
    expect(await pickAndRead('', [])).toBe(true);
  });

  it.each([
    ['the app-wide key', '', [provideCckConfig({ datePicker: { closeOnSelect: false } })], false],
    ['a provider', '', [provideCckDatePickerConfig({ closeOnSelect: false })], false],
    ['a raw token', '', [{ provide: CCK_DATE_PICKER_CONFIG, useValue: { closeOnSelect: false } }], false],
    [
      'the input over a provider',
      '[closeOnSelect]="true"',
      [provideCckDatePickerConfig({ closeOnSelect: false })],
      true,
    ],
    [
      'the provider over the app key',
      '',
      [provideCckConfig({ datePicker: { closeOnSelect: false } }), provideCckDatePickerConfig({ closeOnSelect: true })],
      true,
    ],
  ])('closeOnSelect from %s', async (_name, attrs, providers, closes) => {
    expect(await pickAndRead(attrs, providers)).toBe(closes);
  });

  it('merges labels one text at a time: instance, provider, app-wide key', async () => {
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" [labels]="{ openCalendar: 'inst' }" />`, {
      imports,
      providers: [
        provideCckConfig({ datePicker: { labels: { openCalendar: 'app', calendar: 'app-cal' } } }),
        provideCckDatePickerConfig({ labels: { calendar: 'prov-cal' } }),
      ],
    });
    const button = must(document.querySelector<HTMLElement>('.cck-date-picker__trigger'));
    expect(button.getAttribute('aria-label')).toBe('inst');
    await userEvent.click(button);
    expect(content()?.getAttribute('aria-label')).toBe('prov-cal');
  });

  it('takes the Date field texts for the segments and the Calendar config for the calendar', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" />`, {
      imports,
      providers: [
        provideCckDateFieldConfig({ labels: { yearPlaceholder: 'jjjj' } }),
        provideCckCalendarConfig({ firstDayOfWeek: 1 }),
      ],
    });
    expect(segment('year').textContent).toBe('jjjj');
    await user.click(trigger());
    const firstHead = document.querySelector('.cck-calendar__head-cell');
    expect(firstHead?.getAttribute('abbr')).toMatch(/monday/i);
  });

  it('lets dayConfig on the picker win over the one of the Calendar config', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" [dayConfig]="own" />`, {
      imports,
      providers: [
        provideCckCalendarConfig({ dayConfig: (d) => (d.date.getDate() === 9 ? { unavailable: true } : undefined) }),
      ],
      componentProperties: {
        v: day('2026-12-05'),
        own: (d: { date: Date }) => (d.date.getDate() === 11 ? { unavailable: true } : undefined),
      },
    });
    await user.click(trigger());
    expect(
      dayButton('2026-12-11').hasAttribute('data-unavailable') ||
        dayButton('2026-12-11').closest('[data-unavailable]') !== null,
    ).toBe(true);
    expect(dayButton('2026-12-09').closest('[data-unavailable]')).toBeNull();
  });

  it('follows a signal config', async () => {
    const config = signal({ closeOnSelect: false });
    expect(await pickAndRead('', [provideCckDatePickerConfig(config)])).toBe(false);
  });
});
