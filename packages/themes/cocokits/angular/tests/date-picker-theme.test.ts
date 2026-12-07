import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckDatePickerImports } from '@cocokits/angular/date-picker';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { describe, expect, it } from 'vitest';
import { CckDatePickerTheme, CckFormFieldTheme, type CckDatePickerSize } from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckDatePickerImports, CckDatePickerTheme],
  template: `<cck-date-picker aria-label="Birthday" [size]="size()" />`,
})
class SingleHost {
  readonly size = signal<CckDatePickerSize | null | undefined>(undefined);
}

@Component({
  imports: [CckDatePickerImports, CckDatePickerTheme],
  template: `<cck-date-range-picker aria-label="Trip" [size]="size()" />`,
})
class RangeHost {
  readonly size = signal<CckDatePickerSize | null | undefined>(undefined);
}

@Component({
  imports: [CckDatePickerImports, CckDatePickerTheme],
  template: `<cck-date-picker aria-label="Birthday" />`,
})
class IconHost {
  readonly kind = 'picker';
}

@Component({
  imports: [CckDatePickerImports, CckDatePickerTheme],
  template: `
    <cck-date-picker aria-label="Birthday">
      <ng-template cckDatePickerTriggerIcon><b class="own-icon">?</b></ng-template>
    </cck-date-picker>
  `,
})
class OwnIconHost {
  readonly kind = 'picker';
}

@Component({
  imports: [CckDatePickerImports, CckDatePickerTheme, CckFormFieldImports, CckFormFieldTheme],
  template: `<cck-form-field size="sm"><cck-date-picker aria-label="Birthday" /></cck-form-field>`,
})
class FieldHost {
  readonly kind = 'picker';
}

const themed = { providers };
const rootOf = (container: Element, selector: string): Element => {
  const element = container.querySelector(selector);
  if (!element) throw new Error(`no ${selector}`);
  return element;
};

describe.each([
  ['Date picker', SingleHost, '.cck-date-picker'],
  ['Date range picker', RangeHost, '.cck-date-picker'],
] as const)('theme directive on the %s', (_name, Host, selector) => {
  const option = cocokitsThemeConfig.components['date-picker'].size;
  const overrides = { providers: [provideCckTheme(cocokitsThemeConfig, { 'date-picker': { size: 'lg' } })] };

  it('renders the config default on the root', async () => {
    const { container } = await render(Host, themed);
    expect(rootOf(container, selector).getAttribute('data-size')).toBe('md');
  });

  it('renders data-size for every value', async () => {
    const { container, fixture } = await render(Host, themed);
    for (const value of option.values) {
      (fixture.componentInstance.size as { set(v: string): void }).set(value);
      await fixture.whenStable();
      expect(rootOf(container, selector).getAttribute('data-size')).toBe(value);
    }
  });

  it('removes the attribute with null and restores the default with undefined', async () => {
    const { container, fixture } = await render(Host, themed);
    const size = fixture.componentInstance.size as { set(v: string | null | undefined): void };
    size.set(null);
    await fixture.whenStable();
    expect(rootOf(container, selector).hasAttribute('data-size')).toBe(false);
    size.set(undefined);
    await fixture.whenStable();
    expect(rootOf(container, selector).getAttribute('data-size')).toBe('md');
  });

  it('lets a provider override win over the config default', async () => {
    const { container } = await render(Host, overrides);
    expect(rootOf(container, selector).getAttribute('data-size')).toBe('lg');
  });

  it('renders no theme data-* without a theme provider', async () => {
    const { container } = await render(Host);
    expect(rootOf(container, selector).hasAttribute('data-size')).toBe(false);
  });
});

describe('the trigger icon of the Date picker', () => {
  it('names the calendar icon in the theme config', () => {
    expect(cocokitsThemeConfig.components['date-picker'].icons).toEqual({ triggerIcon: 'calendar' });
  });

  it('draws the theme calendar icon in the trigger icon part', async () => {
    const { container } = await render(IconHost, themed);
    const part = rootOf(container, '.cck-date-picker__trigger-icon');
    expect(part.querySelector('.cck-svg-icon')?.getAttribute('data-icon')).toBe('calendar');
  });

  it('draws the own template of the author instead of the theme icon', async () => {
    const { container } = await render(OwnIconHost, themed);
    const part = rootOf(container, '.cck-date-picker__trigger-icon');
    expect(part.querySelector('.own-icon')).not.toBeNull();
    expect(part.querySelector('.cck-svg-icon')).toBeNull();
  });
});

describe('the Date picker inside a form field', () => {
  it('takes the size of the field', async () => {
    const { container } = await render(FieldHost, themed);
    expect(rootOf(container, '.cck-date-picker').getAttribute('data-size')).toBe('sm');
  });
});
