import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckCollapsibleImports } from '@cocokits/angular/collapsible';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { describe, expect, it } from 'vitest';
import { CckCollapsibleTheme, type CckCollapsibleTogglePosition } from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckCollapsibleImports, CckCollapsibleTheme],
  template: `
    <cck-collapsible [togglePosition]="togglePosition()">
      <button cckCollapsibleTrigger>Details <cck-collapsible-indicator /></button>
      <cck-collapsible-content>More details.</cck-collapsible-content>
    </cck-collapsible>
  `,
})
class Host {
  readonly togglePosition = signal<CckCollapsibleTogglePosition | null | undefined>(undefined);
}

@Component({
  imports: [CckCollapsibleImports, CckCollapsibleTheme],
  template: `
    <cck-collapsible [togglePosition]="position">
      <button cckCollapsibleTrigger>Details</button>
      <cck-collapsible-content>More details.</cck-collapsible-content>
    </cck-collapsible>
  `,
})
class Fixed {
  protected readonly position = 'before';
}

const options = cocokitsThemeConfig.components.collapsible;
const override = (togglePosition: CckCollapsibleTogglePosition) => [
  provideCckTheme(cocokitsThemeConfig, { collapsible: { togglePosition } }),
  ...providers.slice(1),
];
const root = (container: Element): Element => {
  const element = container.querySelector('.cck-collapsible');
  if (!element) throw new Error('no .cck-collapsible');
  return element;
};

describe('theme directive on the collapsible', () => {
  it('renders the config default on the root and keeps no option attribute on the host', async () => {
    const { container } = await render(Host, { providers });
    expect(root(container).getAttribute('data-toggle-position')).toBe('after');
    expect(root(container).hasAttribute('toggleposition')).toBe(false);
  });

  it('renders every value of the input', async () => {
    const { container, fixture } = await render(Host, { providers });
    for (const value of options.togglePosition.values) {
      fixture.componentInstance.togglePosition.set(value);
      await fixture.whenStable();
      expect(root(container).getAttribute('data-toggle-position')).toBe(value);
    }
  });

  it('removes the attribute with null', async () => {
    const { container, fixture } = await render(Host, { providers });
    fixture.componentInstance.togglePosition.set(null);
    await fixture.whenStable();
    expect(root(container).hasAttribute('data-toggle-position')).toBe(false);
  });

  it('lets the provider override win over the default', async () => {
    const { container } = await render(Host, { providers: override('before') });
    expect(root(container).getAttribute('data-toggle-position')).toBe('before');
  });

  it('lets the input win over the provider override', async () => {
    const { container } = await render(Fixed, { providers: override('after') });
    expect(root(container).getAttribute('data-toggle-position')).toBe('before');
  });

  it('renders no theme attribute without the theme provider', async () => {
    const { container } = await render(Fixed);
    expect(root(container).hasAttribute('data-toggle-position')).toBe(false);
  });

  it('draws the chevron in the indicator', async () => {
    const { container } = await render(Host, { providers });
    const icon = container.querySelector('.cck-collapsible__indicator .cck-svg-icon');
    expect(icon?.getAttribute('data-icon')).toBe('chevron-down');
  });
});
