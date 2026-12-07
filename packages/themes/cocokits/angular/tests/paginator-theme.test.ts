import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckPaginatorImports } from '@cocokits/angular/paginator';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { describe, expect, it } from 'vitest';
import { CckPaginatorTheme, type CckPaginatorSize } from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckPaginatorImports, CckPaginatorTheme],
  template: `<cck-paginator [length]="237" [pageSizeOptions]="[10, 25, 50]" [size]="size()" />`,
})
class Host {
  readonly size = signal<CckPaginatorSize | null | undefined>(undefined);
}

@Component({
  imports: [CckPaginatorImports, CckPaginatorTheme],
  template: `<cck-paginator [length]="237" [pageSizeOptions]="options" size="md" />`,
})
class Fixed {
  protected readonly options = [10, 25, 50];
}

const themed = { providers };
const select = (container: Element, selector: string): Element => {
  const element = container.querySelector(selector);
  if (!element) throw new Error(`no ${selector}`);
  return element;
};
const root = (container: Element): Element => select(container, '.cck-paginator');
const innerSelect = (container: Element): Element => select(container, '.cck-select');

describe('theme directive on the paginator', () => {
  it('renders the config default on the root and gives the Select the same size', async () => {
    const { container } = await render(Host, themed);
    expect(root(container).getAttribute('data-size')).toBe('sm');
    expect(innerSelect(container).getAttribute('data-size')).toBe('sm');
  });

  it.each(cocokitsThemeConfig.components.paginator.size.values)(
    'size %s reaches the root and the Select',
    async (value) => {
      const { container, fixture } = await render(Host, themed);
      fixture.componentInstance.size.set(value);
      await fixture.whenStable();
      expect(root(container).getAttribute('data-size')).toBe(value);
      expect(innerSelect(container).getAttribute('data-size')).toBe(value);
    },
  );

  it('gives the page-size part no paginator attribute and the Select wrapper no second size', async () => {
    const { container } = await render(Host, themed);
    expect(select(container, '.cck-paginator__page-size').hasAttribute('data-size')).toBe(false);
    expect(container.querySelectorAll('[data-size]')).toHaveLength(2);
  });

  it('removes the root attribute with null and restores it with undefined', async () => {
    const { container, fixture } = await render(Host, themed);
    fixture.componentInstance.size.set(null);
    await fixture.whenStable();
    expect(root(container).hasAttribute('data-size')).toBe(false);
    expect(innerSelect(container).hasAttribute('data-size')).toBe(false);
    fixture.componentInstance.size.set(undefined);
    await fixture.whenStable();
    expect(root(container).getAttribute('data-size')).toBe('sm');
  });

  const overrides = { providers: [provideCckTheme(cocokitsThemeConfig, { paginator: { size: 'md' } })] };

  it('lets a provider override win over the default, for the root and the Select', async () => {
    const { container } = await render(Host, overrides);
    expect(root(container).getAttribute('data-size')).toBe('md');
    expect(innerSelect(container).getAttribute('data-size')).toBe('md');
  });

  it('lets the own input win over a provider override', async () => {
    const { container } = await render(Fixed, {
      providers: [provideCckTheme(cocokitsThemeConfig, { paginator: { size: 'sm' } })],
    });
    expect(root(container).getAttribute('data-size')).toBe('md');
    expect(innerSelect(container).getAttribute('data-size')).toBe('md');
  });

  it('renders no theme data-* without a theme provider', async () => {
    const { container } = await render(Host);
    expect(container.querySelectorAll('[data-size]')).toHaveLength(0);
  });
});
