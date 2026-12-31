import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckToggleGroupImports } from '@cocokits/angular/toggle-group';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { describe, expect, it } from 'vitest';
import {
  CckToggleGroupTheme,
  type CckToggleGroupColor,
  type CckToggleGroupSize,
  type CckToggleGroupVariant,
} from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckToggleGroupImports, CckToggleGroupTheme],
  template: ` <cck-toggle-group aria-label="Text style" [variant]="variant()" [color]="color()" [size]="size()" /> `,
})
class Host {
  readonly variant = signal<CckToggleGroupVariant | null | undefined>(undefined);
  readonly color = signal<CckToggleGroupColor | null | undefined>(undefined);
  readonly size = signal<CckToggleGroupSize | null | undefined>(undefined);
}

@Component({
  imports: [CckToggleGroupImports, CckToggleGroupTheme],
  template: `<cck-toggle-group aria-label="Text style" [size]="size" />`,
})
class Fixed {
  protected readonly size = 'sm';
}

const options = cocokitsThemeConfig.components['toggle-group'];
const ATTRIBUTES = ['data-variant', 'data-cck-color', 'data-size'] as const;
const themed = { providers };
const root = (container: Element): Element => {
  const element = container.querySelector('.cck-toggle-group');
  if (!element) throw new Error('no .cck-toggle-group');
  return element;
};

describe('theme directive on the toggle group', () => {
  it('renders the config default variant on the host root', async () => {
    const { container } = await render(Host, themed);
    expect(root(container).getAttribute('data-variant')).toBe('joined');
  });

  it.each([
    ['variant', 'data-variant'],
    ['color', 'data-cck-color'],
    ['size', 'data-size'],
  ] as const)('the %s input renders %s for every value', async (option, attribute) => {
    const { container, fixture } = await render(Host, themed);
    for (const value of options[option].values) {
      (fixture.componentInstance[option] as { set(v: string): void }).set(value);
      await fixture.whenStable();
      expect(root(container).getAttribute(attribute)).toBe(value);
    }
  });

  it('renders the options on the root only', async () => {
    const { container } = await render(Host, themed);
    for (const name of ATTRIBUTES) expect(container.querySelectorAll(`[${name}]`).length).toBeLessThanOrEqual(1);
  });

  it('removes the variant with null and restores the default with undefined', async () => {
    const { container, fixture } = await render(Host, themed);
    fixture.componentInstance.variant.set(null);
    await fixture.whenStable();
    expect(root(container).hasAttribute('data-variant')).toBe(false);
    fixture.componentInstance.variant.set(undefined);
    await fixture.whenStable();
    expect(root(container).getAttribute('data-variant')).toBe('joined');
  });

  const overrides = { providers: [provideCckTheme(cocokitsThemeConfig, { 'toggle-group': { variant: 'segmented' } })] };

  it('lets a provider override win over the config default', async () => {
    const { container } = await render(Host, overrides);
    expect(root(container).getAttribute('data-variant')).toBe('segmented');
  });

  it('lets the own input win over a provider override', async () => {
    const { container } = await render(Fixed, overrides);
    expect(root(container).getAttribute('data-size')).toBe('sm');
    expect(root(container).getAttribute('data-variant')).toBe('segmented');
  });

  it('renders no theme data-* without a theme provider', async () => {
    const { container } = await render(Host);
    for (const name of ATTRIBUTES) expect(root(container).hasAttribute(name)).toBe(false);
  });
});
