import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckFormField } from '@cocokits/angular/form-field';
import { CckNumberFieldImports } from '@cocokits/angular/number-field';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { describe, expect, it } from 'vitest';
import {
  CckFormFieldTheme,
  CckNumberFieldTheme,
  type CckNumberFieldSize,
  type CckNumberFieldStepperLayout,
} from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckNumberFieldImports, CckNumberFieldTheme],
  template: `
    <cck-number-field [size]="size()" [stepperLayout]="stepperLayout()">
      <input cckNumberFieldInput aria-label="Quantity" />
    </cck-number-field>
  `,
})
class Host {
  readonly size = signal<CckNumberFieldSize | null | undefined>(undefined);
  readonly stepperLayout = signal<CckNumberFieldStepperLayout | null | undefined>(undefined);
}

@Component({
  imports: [CckNumberFieldImports, CckNumberFieldTheme],
  template: `<cck-number-field [stepperLayout]="layout"
    ><input cckNumberFieldInput aria-label="Quantity"
  /></cck-number-field>`,
})
class Fixed {
  protected readonly layout = 'split';
}

@Component({
  imports: [CckNumberFieldImports, CckNumberFieldTheme, CckFormField, CckFormFieldTheme],
  template: `
    <cck-form-field size="lg">
      <cck-number-field [stepperLayout]="layout"><input cckNumberFieldInput aria-label="Quantity" /></cck-number-field>
    </cck-form-field>
  `,
})
class InFormField {
  protected readonly layout = 'stacked';
}

const options = cocokitsThemeConfig.components['number-field'];
const themed = { providers };
const root = (container: Element): Element => {
  const element = container.querySelector('.cck-number-field');
  if (!element) throw new Error('no .cck-number-field');
  return element;
};

describe('theme directive on the number field', () => {
  it('renders the config default layout on the root', async () => {
    const { container } = await render(Host, themed);
    expect(root(container).getAttribute('data-stepper-layout')).toBe('split');
  });

  it('renders every layout value', async () => {
    const { container, fixture } = await render(Host, themed);
    for (const value of options.stepperLayout.values) {
      fixture.componentInstance.stepperLayout.set(value);
      await fixture.whenStable();
      expect(root(container).getAttribute('data-stepper-layout')).toBe(value);
    }
  });

  it('removes the layout with null and restores the default with undefined', async () => {
    const { container, fixture } = await render(Host, themed);
    fixture.componentInstance.stepperLayout.set(null);
    await fixture.whenStable();
    expect(root(container).hasAttribute('data-stepper-layout')).toBe(false);
    fixture.componentInstance.stepperLayout.set(undefined);
    await fixture.whenStable();
    expect(root(container).getAttribute('data-stepper-layout')).toBe('split');
  });

  it('keeps no stepperlayout attribute on the host', async () => {
    const { container } = await render(Host, themed);
    expect(container.querySelector('cck-number-field')?.hasAttribute('stepperlayout')).toBe(false);
  });

  const overrides = {
    providers: [provideCckTheme(cocokitsThemeConfig, { 'number-field': { stepperLayout: 'stacked' } })],
  };

  it('lets a provider override apply when the layout is unset', async () => {
    const { container } = await render(Host, overrides);
    expect(root(container).getAttribute('data-stepper-layout')).toBe('stacked');
  });

  it('lets the own input win over a provider override', async () => {
    const { container } = await render(Fixed, overrides);
    expect(root(container).getAttribute('data-stepper-layout')).toBe('split');
  });

  it('gives a stacked field the size of its form field', async () => {
    const { container } = await render(InFormField, themed);
    expect(root(container).getAttribute('data-stepper-layout')).toBe('stacked');
    expect(root(container).getAttribute('data-size')).toBe('lg');
  });

  it('renders no theme data-* without a theme provider', async () => {
    const { container } = await render(Host);
    expect(root(container).hasAttribute('data-stepper-layout')).toBe(false);
    expect(root(container).hasAttribute('data-size')).toBe(false);
  });
});
