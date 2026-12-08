import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckAlertImports } from '@cocokits/angular/alert';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { describe, expect, it } from 'vitest';
import { CckAlertTheme, type CckAlertColor, type CckAlertSize, type CckAlertVariant } from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckAlertImports, CckAlertTheme],
  template: `<cck-alert data-testid="alert" [variant]="variant()" [color]="color()" [size]="size()">Saved</cck-alert>`,
})
class Host {
  readonly variant = signal<CckAlertVariant | null | undefined>(undefined);
  readonly color = signal<CckAlertColor | null | undefined>(undefined);
  readonly size = signal<CckAlertSize | null | undefined>(undefined);
}

const themed = { providers };
const alert = (): HTMLElement => screen.getByTestId('alert');
const attrs = (): Record<string, string | null> => ({
  variant: alert().getAttribute('data-variant'),
  color: alert().getAttribute('data-cck-color'),
  size: alert().getAttribute('data-size'),
});

describe('CckAlertTheme', () => {
  it('renders the config defaults, the class, the role and the text', async () => {
    await render(Host, themed);
    expect(attrs()).toEqual({ variant: 'soft', color: 'neutral', size: 'md' });
    expect(alert().className).toBe('cck-alert');
    expect(alert().getAttribute('role')).toBe('alert');
    expect(alert().textContent).toBe('Saved');
  });

  it.each([
    ['variant', 'data-variant', ['soft', 'solid', 'outline']],
    ['color', 'data-cck-color', ['brand', 'neutral', 'info', 'success', 'warning', 'danger', 'contrast']],
    ['size', 'data-size', ['sm', 'md', 'lg']],
  ] as const)('the %s input renders %s', async (option, attrName, values) => {
    const { fixture } = await render(Host, themed);
    for (const value of values) {
      (fixture.componentInstance[option] as { set(v: string): void }).set(value);
      await fixture.whenStable();
      expect(alert().getAttribute(attrName)).toBe(value);
    }
  });

  it('removes an attribute with null and restores the default with undefined', async () => {
    const { fixture } = await render(Host, themed);
    fixture.componentInstance.variant.set(null);
    await fixture.whenStable();
    expect(alert().hasAttribute('data-variant')).toBe(false);
    fixture.componentInstance.variant.set(undefined);
    await fixture.whenStable();
    expect(alert().getAttribute('data-variant')).toBe('soft');
  });

  it('lets a provider override win over the default and an own input over the override', async () => {
    const { fixture } = await render(Host, {
      providers: [provideCckTheme(cocokitsThemeConfig, { alert: { size: 'lg', variant: 'outline' } })],
    });
    expect(attrs()).toEqual({ variant: 'outline', color: 'neutral', size: 'lg' });
    fixture.componentInstance.size.set('sm');
    await fixture.whenStable();
    expect(alert().getAttribute('data-size')).toBe('sm');
  });

  it('renders no theme data-* without a theme provider', async () => {
    await render(Host);
    expect(attrs()).toEqual({ variant: null, color: null, size: null });
  });

  it('adds no tabindex to the host', async () => {
    await render(Host, themed);
    expect(alert().hasAttribute('tabindex')).toBe(false);
  });
});
