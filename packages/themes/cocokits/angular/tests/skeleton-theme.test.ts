import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckSkeletonImports } from '@cocokits/angular/skeleton';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { describe, expect, it } from 'vitest';
import { CckSkeletonTheme, type CckSkeletonAnimation, type CckSkeletonShape } from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckSkeletonImports, CckSkeletonTheme],
  template: `<cck-skeleton data-testid="skeleton" [shape]="shape()" [animation]="animation()" />`,
})
class Host {
  readonly shape = signal<CckSkeletonShape | null | undefined>(undefined);
  readonly animation = signal<CckSkeletonAnimation | null | undefined>(undefined);
}

const themed = { providers };
const skeleton = (): HTMLElement => screen.getByTestId('skeleton');
const attrs = (): Record<string, string | null> => ({
  shape: skeleton().getAttribute('data-shape'),
  animation: skeleton().getAttribute('data-animation'),
});

describe('CckSkeletonTheme', () => {
  it('renders the config defaults, the class and aria-hidden', async () => {
    await render(Host, themed);
    expect(attrs()).toEqual({ shape: 'text', animation: 'pulse' });
    expect(skeleton().className).toBe('cck-skeleton');
    expect(skeleton().getAttribute('aria-hidden')).toBe('true');
  });

  it.each([
    ['shape', 'data-shape', ['text', 'rectangle', 'circle']],
    ['animation', 'data-animation', ['pulse', 'wave', 'none']],
  ] as const)('the %s input renders %s', async (option, attrName, values) => {
    const { fixture } = await render(Host, themed);
    for (const value of values) {
      (fixture.componentInstance[option] as { set(v: string): void }).set(value);
      await fixture.whenStable();
      expect(skeleton().getAttribute(attrName)).toBe(value);
    }
  });

  it('leaves no shape or animation attribute on the host', async () => {
    await render(Host, themed);
    expect(skeleton().hasAttribute('shape')).toBe(false);
    expect(skeleton().hasAttribute('animation')).toBe(false);
  });

  it('removes an attribute with null and restores the default with undefined', async () => {
    const { fixture } = await render(Host, themed);
    fixture.componentInstance.shape.set(null);
    fixture.componentInstance.animation.set(null);
    await fixture.whenStable();
    expect(attrs()).toEqual({ shape: null, animation: null });
    fixture.componentInstance.shape.set(undefined);
    await fixture.whenStable();
    expect(skeleton().getAttribute('data-shape')).toBe('text');
  });

  it('lets a provider override win over the default and an own input over the override', async () => {
    const { fixture } = await render(Host, {
      providers: [provideCckTheme(cocokitsThemeConfig, { skeleton: { animation: 'none', shape: 'circle' } })],
    });
    expect(attrs()).toEqual({ shape: 'circle', animation: 'none' });
    fixture.componentInstance.shape.set('rectangle');
    await fixture.whenStable();
    expect(skeleton().getAttribute('data-shape')).toBe('rectangle');
  });

  it('renders no theme data-* without a theme provider', async () => {
    await render(Host);
    expect(attrs()).toEqual({ shape: null, animation: null });
  });
});
