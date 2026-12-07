// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEVELS, setAt, withLevels, type KeyCase } from '../../internal/tests/config-levels';
import { mountView } from '../../internal/tests/mount-helpers';
import { provideTimeFieldConfig, type TimeFieldConfig } from '../../time-field';
import { provideTimePickerConfig, type TimePickerConfig } from '../index';
import { optionTexts, picker, segment, stubTopLayer, trigger, types } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const open = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.click(trigger());
  await screen.findByRole('listbox');
};
const pick = (key: string, value: unknown): TimePickerConfig | undefined =>
  value === undefined ? undefined : { [key]: value };

describe('TimePicker config levels', () => {
  const interval: KeyCase<string | number, number> = {
    key: 'interval',
    values: { app: '20m', provider: '15m', instance: 20 },
    // 09:00 to 10:00: 60 / step + 1 options.
    expected: { default: 3, 'app-wide': 4, 'per-component': 5, instance: 4 },
  };
  const labels: KeyCase<{ trigger: string }> = {
    key: 'labels',
    values: { app: { trigger: 'App' }, provider: { trigger: 'Provider' }, instance: { trigger: 'Instance' } },
    expected: {
      default: 'Choose time, Start',
      'app-wide': 'App, Start',
      'per-component': 'Provider, Start',
      instance: 'Instance, Start',
    },
  };

  it.each(LEVELS)('reads the interval of the %s level', async (level) => {
    const set = setAt(level, interval.values);
    const user = userEvent.setup();
    mountView(
      withLevels<TimePickerConfig>({
        componentKey: 'timePicker',
        provide: provideTimePickerConfig,
        app: pick('interval', set.app),
        provider: pick('interval', set.provider),
        content: () => [
          picker({ min: '09:00', max: '10:00', ...(set.instance === undefined ? {} : { interval: set.instance }) }),
        ],
      }),
    );
    await open(user);
    expect(optionTexts()).toHaveLength(interval.expected[level]);
  });

  it.each(LEVELS)('reads the trigger label of the %s level', (level) => {
    const set = setAt(level, labels.values);
    mountView(
      withLevels<TimePickerConfig>({
        componentKey: 'timePicker',
        provide: provideTimePickerConfig,
        app: pick('labels', set.app),
        provider: pick('labels', set.provider),
        content: () => [picker({ ...(set.instance === undefined ? {} : { labels: set.instance }) })],
      }),
    );
    expect(trigger().getAttribute('aria-label')).toBe(labels.expected[level]);
  });

  it('falls through an interval that is not set and treats a bare number as minutes', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ min: '09:00', max: '10:00', interval: 0 }));
    await open(user);
    expect(optionTexts()).toEqual(['9:00 AM', '9:30 AM', '10:00 AM']);
    cleanup();
    mountView(() => picker({ min: '09:00', max: '10:00', interval: '45' }));
    await open(user);
    expect(optionTexts()).toEqual(['9:00 AM', '9:45 AM']);
  });

  it('takes the disabled options from the config and a function replaces the one below', async () => {
    const user = userEvent.setup();
    mountView(
      withLevels<TimePickerConfig>({
        componentKey: 'timePicker',
        provide: provideTimePickerConfig,
        provider: { optionConfig: () => ({ disabled: true }) },
        content: () => [picker({ min: '09:00', max: '10:00' })],
      }),
    );
    await open(user);
    expect(screen.getAllByRole('option').every((option) => option.hasAttribute('data-disabled'))).toBe(true);
    cleanup();
    mountView(
      withLevels<TimePickerConfig>({
        componentKey: 'timePicker',
        provide: provideTimePickerConfig,
        provider: { optionConfig: () => ({ disabled: true }) },
        content: () => [picker({ min: '09:00', max: '10:00', optionConfig: () => ({ disabled: false }) })],
      }),
    );
    await open(user);
    expect(screen.getAllByRole('option').some((option) => option.hasAttribute('data-disabled'))).toBe(false);
  });

  it('takes the hour cycle, the granularity and the segment texts from the timeField config', async () => {
    const user = userEvent.setup();
    mountView(
      withLevels<TimeFieldConfig>({
        componentKey: 'timeField',
        provide: provideTimeFieldConfig,
        provider: { hourCycle: 24, granularity: 'second', labels: { hourPlaceholder: 'hh' } },
        content: () => [h('div', [picker({ min: '09:00', max: '09:01', interval: '30s' })])],
      }),
    );
    expect(types()).toEqual(['hour', 'minute', 'second']);
    expect(segment('hour').textContent).toBe('hh');
    await open(user);
    expect(optionTexts()).toEqual(['09:00:00', '09:00:30', '09:01:00']);
  });
});
