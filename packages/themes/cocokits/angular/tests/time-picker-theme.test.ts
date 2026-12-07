import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckTimePickerImports } from '@cocokits/angular/time-picker';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { beforeEach, describe, expect, it } from 'vitest';
import { CckTimePickerTheme, type CckTimePickerIndicator, type CckTimePickerSize } from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckTimePickerImports, CckTimePickerTheme],
  template: `<cck-time-picker aria-label="Start" interval="1h" [size]="size()" [indicator]="indicator()" />`,
})
class Host {
  readonly size = signal<CckTimePickerSize | null | undefined>(undefined);
  readonly indicator = signal<CckTimePickerIndicator | null | undefined>(undefined);
}

@Component({
  imports: [CckTimePickerImports, CckTimePickerTheme],
  template: `<cck-time-picker [attr.aria-label]="label" size="sm" />`,
})
class Fixed {
  protected readonly label = 'Start';
}

const themed = { providers };
const root = (container: Element): Element => {
  const element = container.querySelector('.cck-time-picker');
  if (!element) throw new Error('no .cck-time-picker');
  return element;
};

describe('theme directive on the time picker', () => {
  beforeEach(() => {
    // jsdom has no Popover API and no scrollIntoView, which the open list uses.
    HTMLElement.prototype.showPopover = function (this: HTMLElement) {
      this.style.display = 'block';
    };
    HTMLElement.prototype.hidePopover = () => undefined;
    Element.prototype.scrollIntoView = () => undefined;
  });

  it('renders the config default on the host root', async () => {
    const { container } = await render(Host, themed);
    expect(root(container).getAttribute('data-size')).toBe('md');
  });

  it('renders data-size for every value, on the root only', async () => {
    const { container, fixture } = await render(Host, themed);
    for (const value of cocokitsThemeConfig.components['time-picker'].size.values) {
      fixture.componentInstance.size.set(value);
      await fixture.whenStable();
      expect(root(container).getAttribute('data-size')).toBe(value);
      expect(container.querySelectorAll('[data-size]')).toHaveLength(1);
    }
  });

  it('removes the attribute with null and restores the default with undefined', async () => {
    const { container, fixture } = await render(Host, themed);
    fixture.componentInstance.size.set(null);
    await fixture.whenStable();
    expect(root(container).hasAttribute('data-size')).toBe(false);
    fixture.componentInstance.size.set(undefined);
    await fixture.whenStable();
    expect(root(container).getAttribute('data-size')).toBe('md');
  });

  const overrides = { providers: [provideCckTheme(cocokitsThemeConfig, { 'time-picker': { size: 'lg' } })] };

  it('lets a provider override win over the config default, and the own input over the override', async () => {
    expect(root((await render(Host, overrides)).container).getAttribute('data-size')).toBe('lg');
  });

  it('lets the own input win over a provider override', async () => {
    expect(root((await render(Fixed, overrides)).container).getAttribute('data-size')).toBe('sm');
  });

  it('renders data-indicator on the open list only, checkmark by default', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host, themed);
    expect(document.querySelector('[data-indicator]')).toBeNull();
    await user.click(screen.getByRole('combobox'));
    const list = await screen.findByRole('listbox');
    expect(list.getAttribute('data-indicator')).toBe('checkmark');
    expect(document.querySelectorAll('[data-indicator]')).toHaveLength(1);
    fixture.componentInstance.indicator.set('none');
    await fixture.whenStable();
    expect(screen.getByRole('listbox').getAttribute('data-indicator')).toBe('none');
  });

  it('draws the theme clock in the trigger', async () => {
    await render(Host, themed);
    const icon = screen.getByRole('combobox').querySelector('.cck-svg-icon');
    expect(icon?.getAttribute('data-icon')).toBe('clock');
  });

  it('keeps the base behaviour under the theme: the group and the combobox', async () => {
    const { container } = await render(Host, themed);
    expect(root(container).getAttribute('role')).toBe('group');
    expect(screen.getByRole('combobox').getAttribute('aria-haspopup')).toBe('listbox');
    expect(screen.getByRole('combobox').hasAttribute('data-size')).toBe(false);
  });

  it('renders no theme data-* without a theme provider', async () => {
    const { container } = await render(Host);
    expect(root(container).hasAttribute('data-size')).toBe(false);
  });
});
