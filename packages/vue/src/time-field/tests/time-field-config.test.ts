// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { defineComponent, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { withLevels } from '../../internal/tests/config-levels';
import { mountView } from '../../internal/tests/mount-helpers';
import { useTimeFieldConfig } from '../../internal/time-field-config';
import { provideTimeFieldConfig, type TimeFieldConfig } from '../index';
import { clock, shown, types } from './fixtures';

afterEach(cleanup);

const app: TimeFieldConfig = {
  hourCycle: 12,
  granularity: 'hour',
  labels: { hourPlaceholder: 'app', minutePlaceholder: 'app' },
};
const provider: TimeFieldConfig = { granularity: 'second', hourCycle: 24, labels: { hourPlaceholder: 'provider' } };

const tree = (content: () => ReturnType<typeof clock>[]): (() => ReturnType<typeof clock>[]) =>
  withLevels<TimeFieldConfig>({
    componentKey: 'timeField',
    provide: provideTimeFieldConfig,
    app,
    provider,
    content,
  }) as () => ReturnType<typeof clock>[];

describe('TimeField config', () => {
  it('uses the defaults: the minute, the locale hour cycle and the dashes', () => {
    mountView(() => clock());
    expect(types()).toEqual(['hour', 'minute', 'dayPeriod']);
    expect(shown().slice(0, 2)).toEqual(['––', '––']);
  });

  it('merges the app-wide key and the provider key by key', () => {
    mountView(tree(() => [clock()]));
    expect(types()).toEqual(['hour', 'minute', 'second']);
    expect(shown()).toEqual(['provider', 'app', '––']);
  });

  it('lets the props of the instance win over every level', () => {
    mountView(tree(() => [clock({ hourCycle: 12, granularity: 'minute', labels: { hourPlaceholder: 'mine' } })]));
    expect(types()).toEqual(['hour', 'minute', 'dayPeriod']);
    expect(shown().slice(0, 2)).toEqual(['mine', 'app']);
  });

  it('gives a block in another folder the same merged config as the field beside it', async () => {
    let seen: TimeFieldConfig | undefined;
    const Probe = defineComponent({
      setup() {
        const config = useTimeFieldConfig({ labels: { minutePlaceholder: 'mine' } });
        return () => {
          seen = config.value;
          return h('i');
        };
      },
    });
    mountView(tree(() => [clock(), h(Probe)]));
    await nextTick();
    expect(seen).toEqual({
      hourCycle: 24,
      granularity: 'second',
      labels: { hourPlaceholder: 'provider', minutePlaceholder: 'mine' },
    });
  });
});
