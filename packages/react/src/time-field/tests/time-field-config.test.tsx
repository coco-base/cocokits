// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { useTimeFieldConfig } from '../../internal/time-field-config';
import { TimeFieldConfigProvider, type TimeFieldConfig } from '../index';
import { Clock, shown, types } from './fixtures';

afterEach(cleanup);

interface Levels {
  readonly app?: TimeFieldConfig;
  readonly outer?: TimeFieldConfig;
  readonly nearest?: TimeFieldConfig;
  readonly instance?: TimeFieldConfig;
}

/** A block in another folder that reads the config through the internal reader. */
function Reader({ instance }: { readonly instance?: TimeFieldConfig }): ReactElement {
  const { hourCycle, granularity, labels } = useTimeFieldConfig(instance);
  return <output data-testid="read">{JSON.stringify({ hourCycle, granularity, labels })}</output>;
}

function Tree({ levels, children }: { readonly levels: Levels; readonly children: ReactElement }): ReactElement {
  return (
    <ConfigProvider timeField={levels.app} locale="en-US">
      <TimeFieldConfigProvider {...levels.outer}>
        <TimeFieldConfigProvider {...levels.nearest}>{children}</TimeFieldConfigProvider>
      </TimeFieldConfigProvider>
    </ConfigProvider>
  );
}

const levels: Levels = {
  app: { hourCycle: 12, granularity: 'hour', labels: { hourPlaceholder: 'app', minutePlaceholder: 'app' } },
  outer: { granularity: 'second', labels: { hourPlaceholder: 'outer' } },
  nearest: { hourCycle: 24 },
};

describe('TimeField config', () => {
  it('uses the defaults: the minute, the locale hour cycle and the dashes', () => {
    render(
      <Tree levels={{}}>
        <Clock locale={undefined} />
      </Tree>,
    );
    expect(types()).toEqual(['hour', 'minute', 'dayPeriod']);
    expect(shown().slice(0, 2)).toEqual(['––', '––']);
  });

  it('merges app-wide, outer and nearest providers key by key', () => {
    render(
      <Tree levels={levels}>
        <Clock locale={undefined} />
      </Tree>,
    );
    expect(types()).toEqual(['hour', 'minute', 'second']);
    expect(shown()).toEqual(['outer', 'app', '––']);
  });

  it('lets the props of the instance win over every level', () => {
    render(
      <Tree levels={levels}>
        <Clock locale={undefined} hourCycle={12} granularity="minute" labels={{ hourPlaceholder: 'mine' }} />
      </Tree>,
    );
    expect(types()).toEqual(['hour', 'minute', 'dayPeriod']);
    expect(shown().slice(0, 2)).toEqual(['mine', 'app']);
  });

  it('gives a block in another folder the same merged config as the field beside it', () => {
    const { getByTestId } = render(
      <Tree levels={levels}>
        <Reader instance={{ labels: { minutePlaceholder: 'mine' } }} />
      </Tree>,
    );
    expect(JSON.parse(getByTestId('read').textContent)).toEqual({
      hourCycle: 24,
      granularity: 'second',
      labels: { hourPlaceholder: 'outer', minutePlaceholder: 'mine' },
    });
  });
});
