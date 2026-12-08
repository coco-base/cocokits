import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckDateFieldImports } from '@cocokits/angular/date-field';
import { CckTimeFieldImports } from '@cocokits/angular/time-field';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { describe, expect, it } from 'vitest';
import { CckDateFieldTheme, CckTimeFieldTheme, type CckDateFieldSize, type CckTimeFieldSize } from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckDateFieldImports, CckDateFieldTheme],
  template: `<cck-date-field aria-label="Birthday" [size]="size()" />`,
})
class DateHost {
  readonly size = signal<CckDateFieldSize | null | undefined>(undefined);
}

@Component({
  imports: [CckTimeFieldImports, CckTimeFieldTheme],
  template: `<cck-time-field aria-label="Start" [size]="size()" />`,
})
class TimeHost {
  readonly size = signal<CckTimeFieldSize | null | undefined>(undefined);
}

const themed = { providers };
const root = (container: Element, selector: string): Element => {
  const element = container.querySelector(selector);
  if (!element) throw new Error(`no ${selector}`);
  return element;
};

describe.each([
  ['date-field', DateHost, '.cck-date-field'],
  ['time-field', TimeHost, '.cck-time-field'],
] as const)('theme directive on the %s', (name, Host, selector) => {
  const option = cocokitsThemeConfig.components[name].size;
  const overrides = { providers: [provideCckTheme(cocokitsThemeConfig, { [name]: { size: 'lg' } })] };

  it('renders the config default on the root', async () => {
    const { container } = await render(Host, themed);
    expect(root(container, selector).getAttribute('data-size')).toBe('md');
  });

  it('renders data-size for every value', async () => {
    const { container, fixture } = await render(Host, themed);
    for (const value of option.values) {
      (fixture.componentInstance.size as { set(v: string): void }).set(value);
      await fixture.whenStable();
      expect(root(container, selector).getAttribute('data-size')).toBe(value);
    }
  });

  it('removes the attribute with null and restores the default with undefined', async () => {
    const { container, fixture } = await render(Host, themed);
    const size = fixture.componentInstance.size as { set(v: string | null | undefined): void };
    size.set(null);
    await fixture.whenStable();
    expect(root(container, selector).hasAttribute('data-size')).toBe(false);
    size.set(undefined);
    await fixture.whenStable();
    expect(root(container, selector).getAttribute('data-size')).toBe('md');
  });

  it('lets a provider override win over the config default', async () => {
    const { container } = await render(Host, overrides);
    expect(root(container, selector).getAttribute('data-size')).toBe('lg');
  });

  it('renders no theme data-* without a theme provider', async () => {
    const { container } = await render(Host);
    expect(root(container, selector).hasAttribute('data-size')).toBe(false);
  });
});
