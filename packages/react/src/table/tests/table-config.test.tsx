// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { TableConfigProvider, type TableConfig } from '../index';
import { Example, sortFacts } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Levels {
  readonly app?: TableConfig;
  readonly outer?: TableConfig;
  readonly nearest?: TableConfig;
  readonly instance?: TableConfig;
}

function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  return (
    <ConfigProvider table={levels.app}>
      <TableConfigProvider {...levels.outer}>
        <TableConfigProvider {...levels.nearest}>
          <Example {...levels.instance} />
        </TableConfigProvider>
      </TableConfigProvider>
    </ConfigProvider>
  );
}

const rows: readonly { readonly name: string; readonly levels: (value: unknown) => Levels }[] = [
  { name: 'the app-wide key', levels: (value) => ({ app: value as TableConfig }) },
  { name: 'the outer provider', levels: (value) => ({ outer: value as TableConfig, nearest: {} }) },
  {
    name: 'the nearest provider over the app-wide key',
    levels: (value) => ({
      app: { sortStart: 'ascending', sortDisableClear: false, labels: { expandTrigger: 'App' } },
      nearest: value as TableConfig,
    }),
  },
  { name: 'the instance over a provider', levels: (value) => ({ nearest: {}, instance: value as TableConfig }) },
];

describe('Table config, key by key', () => {
  it('has the built-in defaults: ascending start, clear on, the English expand label', async () => {
    render(<Tree levels={{}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(sortFacts()[0]).toBe('ascending/ascending');
    expect(screen.getAllByRole('button', { name: 'Toggle details' })).toHaveLength(2);
  });

  it.each(rows)('reads sortStart from $name', async ({ levels }) => {
    render(<Tree levels={levels({ sortStart: 'descending' })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(sortFacts()[0]).toBe('descending/descending');
  });

  it.each(rows)('reads sortDisableClear from $name', async ({ levels }) => {
    render(<Tree levels={levels({ sortDisableClear: true })} />);
    const name = screen.getByRole('button', { name: 'Name' });
    await userEvent.click(name);
    await userEvent.click(name);
    await userEvent.click(name);
    expect(sortFacts()[0]).toBe('ascending/ascending');
  });

  it.each(rows)('reads labels.expandTrigger from $name', ({ levels }) => {
    render(<Tree levels={levels({ labels: { expandTrigger: 'Show' } })} />);
    expect(screen.getAllByRole('button', { name: 'Show' })).toHaveLength(2);
  });

  it.each(rows)('reads rowConfig from $name', ({ levels }) => {
    render(<Tree levels={levels({ rowConfig: () => ({ description: 'noted' }) })} />);
    expect(document.querySelector('.cck-table__row')?.getAttribute('aria-description')).toBe('noted');
  });

  it('lets the instance win over the nearest provider, which wins over the app-wide key', async () => {
    render(
      <Tree
        levels={{
          app: { sortStart: 'descending' },
          nearest: { sortStart: 'ascending' },
          instance: { sortStart: 'descending' },
        }}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(sortFacts()[0]).toBe('descending/descending');
  });

  it('lets the own aria-description of a row win over rowConfig, and follows it when it changes or goes away', () => {
    const rowConfig = (): { description: string } => ({ description: 'config' });
    const described = (own: string | undefined, config = true): string | null => {
      view.rerender(<Example {...(config ? { rowConfig } : {})} secondRow={{ value: 'b', 'aria-description': own }} />);
      return document.querySelectorAll('.cck-table__row')[1].getAttribute('aria-description');
    };
    const view = render(<Example rowConfig={rowConfig} />);
    expect(described('own')).toBe('own');
    expect(document.querySelector('.cck-table__row')?.getAttribute('aria-description')).toBe('config');
    expect(described('changed')).toBe('changed');
    expect(described(undefined)).toBe('config');
    expect(described('alone', false)).toBe('alone');
  });
});
