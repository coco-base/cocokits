import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckConfig } from '@cocokits/angular-core';
import { describe, expect, it } from 'vitest';
import { CCK_BREADCRUMB_CONFIG, CckBreadcrumbImports, provideCckBreadcrumbConfig } from '../index';

const imports = [...CckBreadcrumbImports];
const name = (): string | null => document.querySelector('nav')?.getAttribute('aria-label') ?? null;

describe('Breadcrumb labels.root by level', () => {
  const rows: readonly { name: string; providers: unknown[]; attrs?: string; expected: string }[] = [
    { name: 'default only', providers: [], expected: 'Breadcrumb' },
    {
      name: 'app-wide key',
      providers: [provideCckConfig({ breadcrumb: { labels: { root: 'Fil' } } })],
      expected: 'Fil',
    },
    {
      name: 'provider over app-wide',
      providers: [
        provideCckConfig({ breadcrumb: { labels: { root: 'Fil' } } }),
        provideCckBreadcrumbConfig({ labels: { root: 'Brot' } }),
      ],
      expected: 'Brot',
    },
    {
      name: 'raw token value',
      providers: [{ provide: CCK_BREADCRUMB_CONFIG, useValue: { labels: { root: 'Raw' } } }],
      expected: 'Raw',
    },
    {
      name: 'labels input over providers',
      providers: [provideCckBreadcrumbConfig({ labels: { root: 'Brot' } })],
      attrs: `[labels]="{ root: 'Instance' }"`,
      expected: 'Instance',
    },
    {
      name: 'an unset text of the labels input keeps the built-in one',
      providers: [],
      attrs: `[labels]="{ root: undefined }"`,
      expected: 'Breadcrumb',
    },
    {
      name: 'author aria-label over all',
      providers: [provideCckBreadcrumbConfig({ labels: { root: 'Brot' } })],
      attrs: `aria-label="Mine" [labels]="{ root: 'Instance' }"`,
      expected: 'Mine',
    },
  ];

  it.each(rows)('$name', async ({ providers, attrs = '', expected }) => {
    await render(`<nav cckBreadcrumb ${attrs}></nav>`, { imports, providers: providers as never[] });
    expect(name()).toBe(expected);
  });

  it('the nearest provider wins over an outer one', async () => {
    @Component({
      imports,
      providers: [provideCckBreadcrumbConfig({ labels: { root: 'Inner' } })],
      selector: 'app-inner',
      template: `<nav cckBreadcrumb></nav>`,
    })
    class Inner {
      readonly ready = true;
    }
    @Component({ imports: [Inner], template: `<app-inner />` })
    class Outer {
      readonly ready = true;
    }
    await render(Outer, { providers: [provideCckBreadcrumbConfig({ labels: { root: 'Outer' } })] });
    expect(name()).toBe('Inner');
  });

  it('follows a Signal config', async () => {
    const labels = signal({ labels: { root: 'A' } });
    const { fixture } = await render(`<nav cckBreadcrumb></nav>`, {
      imports,
      providers: [provideCckBreadcrumbConfig(labels)],
    });
    labels.set({ labels: { root: 'B' } });
    fixture.detectChanges();
    expect(name()).toBe('B');
  });
});
