// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { DateFieldConfigProvider, type DateFieldConfig } from '../index';
import { Day, shown } from './fixtures';

afterEach(cleanup);

/** The levels a Date field reads its texts from, from the outside in; a missing level sets nothing. */
interface Levels {
  readonly app?: DateFieldConfig;
  readonly outer?: DateFieldConfig;
  readonly nearest?: DateFieldConfig;
  readonly instance?: DateFieldConfig['labels'];
}

function Tree({ levels }: { readonly levels: Levels }): React.ReactElement {
  return (
    <ConfigProvider dateField={levels.app} locale="en-US">
      <DateFieldConfigProvider {...levels.outer}>
        <DateFieldConfigProvider {...levels.nearest}>
          <Day locale={undefined} labels={levels.instance} />
        </DateFieldConfigProvider>
      </DateFieldConfigProvider>
    </ConfigProvider>
  );
}

describe('DateField config', () => {
  it('uses the defaults without any level', () => {
    render(<Tree levels={{}} />);
    expect(shown()).toEqual(['mm', 'dd', 'yyyy']);
  });

  it('takes a text from the app-wide key', () => {
    render(<Tree levels={{ app: { labels: { yearPlaceholder: 'JJJJ' } } }} />);
    expect(shown()).toEqual(['mm', 'dd', 'JJJJ']);
  });

  it('lets a provider win over the app-wide key, and the nearest over the outer, per text', () => {
    render(
      <Tree
        levels={{
          app: { labels: { yearPlaceholder: 'app', dayPlaceholder: 'app', monthPlaceholder: 'app' } },
          outer: { labels: { yearPlaceholder: 'outer', dayPlaceholder: 'outer' } },
          nearest: { labels: { yearPlaceholder: 'nearest' } },
        }}
      />,
    );
    expect(shown()).toEqual(['app', 'outer', 'nearest']);
  });

  it('lets the labels of the instance win over every level', () => {
    render(
      <Tree
        levels={{
          nearest: { labels: { yearPlaceholder: 'nearest', dayPlaceholder: 'nearest' } },
          instance: { yearPlaceholder: 'mine' },
        }}
      />,
    );
    expect(shown()).toEqual(['mm', 'nearest', 'mine']);
  });

  it('takes the locale from the app-wide config', () => {
    render(
      <ConfigProvider locale="de-DE">
        <Day locale={undefined} />
      </ConfigProvider>,
    );
    expect(screen.getAllByRole('spinbutton').map((element) => element.dataset.type)).toEqual(['day', 'month', 'year']);
  });
});
