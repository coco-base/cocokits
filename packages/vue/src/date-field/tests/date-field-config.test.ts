// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { defineComponent, h, nextTick } from 'vue';
import { provideConfig } from '@cocokits/vue-core';
import { afterEach, describe, expect, it } from 'vitest';
import { LEVELS, providing, setAt, withLevels } from '../../internal/tests/config-levels';
import { mountView } from '../../internal/tests/mount-helpers';
import { useDateFieldConfig } from '../../internal/date-field-config';
import { provideDateFieldConfig, type DateFieldConfig } from '../index';
import { day, shown } from './fixtures';

afterEach(cleanup);

const labels = (yearPlaceholder: string, dayPlaceholder?: string): DateFieldConfig => ({
  labels: { yearPlaceholder, ...(dayPlaceholder === undefined ? {} : { dayPlaceholder }) },
});

describe('DateField config levels', () => {
  const values = { app: 'app', provider: 'provider', instance: 'instance' };
  const expected = { default: 'yyyy', 'app-wide': 'app', 'per-component': 'provider', instance: 'instance' };

  it.each(LEVELS)('reads the year placeholder of the %s level', (level) => {
    const set = setAt(level, values);
    mountView(
      withLevels<DateFieldConfig>({
        componentKey: 'dateField',
        provide: provideDateFieldConfig,
        app: set.app === undefined ? undefined : labels(set.app),
        provider: set.provider === undefined ? undefined : labels(set.provider),
        content: () => day(set.instance === undefined ? {} : { labels: { yearPlaceholder: set.instance } }),
      }),
    );
    expect(shown()[2]).toBe(expected[level]);
  });

  it('merges the labels one text at a time, the nearest provider first', () => {
    mountView(
      withLevels<DateFieldConfig>({
        componentKey: 'dateField',
        provide: provideDateFieldConfig,
        app: labels('app', 'app'),
        provider: labels('provider'),
        content: () => day({ labels: { monthPlaceholder: 'mine' } }),
      }),
    );
    expect(shown()).toEqual(['mine', 'app', 'provider']);
  });

  it('takes the locale from the app-wide config', () => {
    mountView(() =>
      providing(
        () => {
          provideConfig({ locale: 'de-DE' });
        },
        () => day({ locale: undefined }),
      ),
    );
    expect(shown()).toEqual(['dd', 'mm', 'yyyy']);
  });

  it('reads the same config from another entry through the internal reader', async () => {
    let seen: DateFieldConfig | undefined;
    const Probe = defineComponent({
      setup() {
        const config = useDateFieldConfig({ labels: { monthPlaceholder: 'mine' } });
        return () => {
          seen = config.value;
          return h('i');
        };
      },
    });
    mountView(
      withLevels<DateFieldConfig>({
        componentKey: 'dateField',
        provide: provideDateFieldConfig,
        app: labels('app', 'app'),
        provider: labels('provider'),
        content: () => [day(), h(Probe)],
      }),
    );
    await nextTick();
    expect(seen?.labels).toMatchObject({
      monthPlaceholder: 'mine',
      dayPlaceholder: 'app',
      yearPlaceholder: 'provider',
    });
    expect(shown()).toEqual(['mm', 'app', 'provider']);
  });
});
