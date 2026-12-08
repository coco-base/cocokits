// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { BreadcrumbConfigProvider, type BreadcrumbConfig } from '../index';
import { Trail } from './fixtures';

afterEach(cleanup);

interface Levels {
  readonly app?: BreadcrumbConfig;
  readonly outer?: BreadcrumbConfig;
  readonly nearest?: BreadcrumbConfig;
  readonly instance?: string;
  readonly ariaLabel?: string;
}

function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  const { app, outer, nearest, instance, ariaLabel } = levels;
  return (
    <ConfigProvider breadcrumb={app}>
      <BreadcrumbConfigProvider {...outer}>
        <BreadcrumbConfigProvider {...nearest}>
          <Trail
            {...(instance === undefined ? {} : { labels: { root: instance } })}
            {...(ariaLabel === undefined ? {} : { 'aria-label': ariaLabel })}
          />
        </BreadcrumbConfigProvider>
      </BreadcrumbConfigProvider>
    </ConfigProvider>
  );
}

describe('Breadcrumb labels.root by level', () => {
  const rows: readonly [string, Levels, string][] = [
    ['the default', {}, 'Breadcrumb'],
    ['the app-wide key', { app: { labels: { root: 'Fil' } } }, 'Fil'],
    [
      'a provider over the app-wide key',
      { app: { labels: { root: 'Fil' } }, nearest: { labels: { root: 'Brot' } } },
      'Brot',
    ],
    [
      'the nearest provider over an outer one',
      { outer: { labels: { root: 'Out' } }, nearest: { labels: { root: 'Near' } } },
      'Near',
    ],
    ['an outer provider when the nearest sets nothing', { outer: { labels: { root: 'Out' } }, nearest: {} }, 'Out'],
    ['the root labels over providers', { nearest: { labels: { root: 'Brot' } }, instance: 'Mine' }, 'Mine'],
    [
      'the author aria-label over all',
      { nearest: { labels: { root: 'Brot' } }, instance: 'Mine', ariaLabel: 'Own' },
      'Own',
    ],
  ];

  it.each(rows)('%s', (_name, levels, expected) => {
    render(<Tree levels={levels} />);
    expect(screen.getByRole('navigation').getAttribute('aria-label')).toBe(expected);
  });

  it('follows a changed provider value', () => {
    const { rerender } = render(<Tree levels={{ nearest: { labels: { root: 'A' } } }} />);
    rerender(<Tree levels={{ nearest: { labels: { root: 'B' } } }} />);
    expect(screen.getByRole('navigation').getAttribute('aria-label')).toBe('B');
  });
});
