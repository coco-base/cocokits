import { provideCckConfig } from '@cocokits/angular-core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckTimePickerImports, provideCckTimePickerConfig, type CckTimePickerConfig } from '../index';
import { optionTexts, stubOverlay, trigger } from './fixtures';

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** The config of one level: an interval, a trigger text and the hour it disables. */
const config = (interval: string, text: string, disabled: number): CckTimePickerConfig => ({
  interval,
  labels: { trigger: text },
  optionConfig: (option) => ({ disabled: option.value.getHours() === disabled }),
});

describe('Time picker config precedence', () => {
  it.each([
    { level: 'the default', app: false, provider: false, own: false, count: 5, text: 'Choose time', disabled: [] },
    { level: 'the app', app: true, provider: false, own: false, count: 3, text: 'App', disabled: ['9:00 AM'] },
    {
      level: 'a provider',
      app: true,
      provider: true,
      own: false,
      count: 9,
      text: 'Provided',
      disabled: ['10:00 AM', '10:15 AM', '10:30 AM', '10:45 AM'],
    },
    { level: 'the instance', app: true, provider: true, own: true, count: 2, text: 'Own', disabled: ['11:00 AM'] },
  ])(
    'takes interval, trigger text and optionConfig from $level',
    async ({ app, provider, own, count, text, disabled }) => {
      const appConfig = app ? config('1h', 'App', 9) : {};
      const instance = config('2h', 'Own', 11);
      await render(
        own
          ? `<cck-time-picker aria-label="x" min="09:00" max="11:00" [interval]="set.interval" [labels]="set.labels" [optionConfig]="set.optionConfig" />`
          : `<cck-time-picker aria-label="x" min="09:00" max="11:00" />`,
        {
          imports: [...CckTimePickerImports],
          componentProperties: { set: instance },
          providers: [
            provideCckConfig({ locale: 'en-US', timePicker: appConfig }),
            ...(provider ? [provideCckTimePickerConfig(config('15m', 'Provided', 10))] : []),
          ],
        },
      );
      expect(trigger().getAttribute('aria-label')).toBe(`${text}, x`);
      await userEvent.click(trigger());
      await screen.findByRole('listbox');
      expect(optionTexts()).toHaveLength(count);
      expect(
        screen
          .getAllByRole('option')
          .filter((option) => option.getAttribute('aria-disabled') === 'true')
          .map((option) => option.textContent.trim()),
      ).toEqual(disabled);
    },
  );
});
