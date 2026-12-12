import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckTableImports, type TableRowConfig, type TableRowState } from '@cocokits/angular/table';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { describe, expect, it } from 'vitest';
import {
  CckTableRowTheme,
  CckTableTheme,
  type CckTableGridLines,
  type CckTableRowColor,
  type CckTableSize,
} from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckTableImports, CckTableTheme, CckTableRowTheme],
  template: `
    <cck-table-container>
      <table
        cckTable
        aria-label="Orders"
        [size]="size()"
        [gridLines]="gridLines()"
        [hoverEffect]="hoverEffect()"
        [striped]="striped()"
        [stickyHeader]="stickyHeader()"
        [stickyFooter]="stickyFooter()"
        [stickyFirstColumn]="stickyFirstColumn()"
        [stickyLastColumn]="stickyLastColumn()"
        [rowConfig]="rowConfig()"
      >
        <tbody cckTableBody>
          <tr cckTableRow value="a" [color]="color()">
            <td cckTableCell>One</td>
          </tr>
          <tr cckTableRow value="b">
            <td cckTableCell>Two</td>
          </tr>
        </tbody>
      </table>
    </cck-table-container>
  `,
})
class Host {
  readonly size = signal<CckTableSize | null | undefined>(undefined);
  readonly gridLines = signal<CckTableGridLines | null | undefined>(undefined);
  readonly hoverEffect = signal<boolean | null | undefined>(undefined);
  readonly striped = signal<boolean | null | undefined>(undefined);
  readonly stickyHeader = signal<boolean | null | undefined>(undefined);
  readonly stickyFooter = signal<boolean | null | undefined>(undefined);
  readonly stickyFirstColumn = signal<boolean | null | undefined>(undefined);
  readonly stickyLastColumn = signal<boolean | null | undefined>(undefined);
  readonly color = signal<CckTableRowColor | null | undefined>(undefined);
  readonly rowConfig = signal<((row: TableRowState) => TableRowConfig) | undefined>(undefined);
}

@Component({
  imports: [CckTableImports, CckTableTheme],
  template: `
    <table cckTable aria-label="Orders" size="sm" gridLines="full" hoverEffect stickyHeader>
      <tbody cckTableBody>
        <tr cckTableRow value="a">
          <td cckTableCell>One</td>
        </tr>
      </tbody>
    </table>
  `,
})
class Fixed {
  protected readonly first = 'One';
}

const options = cocokitsThemeConfig.components.table;
const ATTRIBUTES = [
  'data-size',
  'data-grid-lines',
  'data-hover-effect',
  'data-striped',
  'data-sticky-header',
  'data-sticky-footer',
  'data-sticky-first-column',
  'data-sticky-last-column',
] as const;
const FLAGS = [
  ['hoverEffect', 'data-hover-effect'],
  ['striped', 'data-striped'],
  ['stickyHeader', 'data-sticky-header'],
  ['stickyFooter', 'data-sticky-footer'],
  ['stickyFirstColumn', 'data-sticky-first-column'],
  ['stickyLastColumn', 'data-sticky-last-column'],
] as const;
const themed = { providers };
const root = (container: Element): Element => {
  const element = container.querySelector('table.cck-table');
  if (!element) throw new Error('no .cck-table');
  return element;
};
const rows = (container: Element): Element[] => Array.from(container.querySelectorAll('.cck-table__row'));

describe('theme directives on the table', () => {
  it('renders the config defaults on the root', async () => {
    const { container } = await render(Host, themed);
    expect(root(container).getAttribute('data-size')).toBe('md');
    expect(root(container).getAttribute('data-grid-lines')).toBe('rows');
    for (const name of ATTRIBUTES.slice(2)) expect(root(container).hasAttribute(name)).toBe(false);
    for (const row of rows(container)) expect(row.hasAttribute('data-color')).toBe(false);
  });

  it.each([
    ['size', 'data-size'],
    ['gridLines', 'data-grid-lines'],
  ] as const)('the %s input renders %s for every value', async (option, attribute) => {
    const { container, fixture } = await render(Host, themed);
    for (const value of options[option].values) {
      (fixture.componentInstance[option] as { set(v: string): void }).set(value);
      await fixture.whenStable();
      expect(root(container).getAttribute(attribute)).toBe(value);
    }
  });

  it.each(FLAGS)('the %s input renders %s only when true', async (option, attribute) => {
    const { container, fixture } = await render(Host, themed);
    fixture.componentInstance[option].set(true);
    await fixture.whenStable();
    expect(root(container).getAttribute(attribute)).toBe('');
    fixture.componentInstance[option].set(false);
    await fixture.whenStable();
    expect(root(container).hasAttribute(attribute)).toBe(false);
  });

  it('reads the attribute form of the flags and an own size', async () => {
    const { container } = await render(Fixed, themed);
    expect(root(container).getAttribute('data-size')).toBe('sm');
    expect(root(container).getAttribute('data-grid-lines')).toBe('full');
    expect(root(container).getAttribute('data-hover-effect')).toBe('');
    expect(root(container).getAttribute('data-sticky-header')).toBe('');
    expect(root(container).hasAttribute('data-sticky-footer')).toBe(false);
  });

  it('renders the options on the root only', async () => {
    const { container, fixture } = await render(Host, themed);
    for (const [option] of FLAGS) fixture.componentInstance[option].set(true);
    await fixture.whenStable();
    for (const name of ATTRIBUTES) expect(container.querySelectorAll(`[${name}]`)).toHaveLength(1);
  });

  it('removes an attribute with null and restores the default with undefined', async () => {
    const { container, fixture } = await render(Host, themed);
    fixture.componentInstance.gridLines.set(null);
    await fixture.whenStable();
    expect(root(container).hasAttribute('data-grid-lines')).toBe(false);
    fixture.componentInstance.gridLines.set(undefined);
    await fixture.whenStable();
    expect(root(container).getAttribute('data-grid-lines')).toBe('rows');
  });

  it('renders the row color for every value, on that row only', async () => {
    const { container, fixture } = await render(Host, themed);
    for (const value of options.color.values) {
      fixture.componentInstance.color.set(value);
      await fixture.whenStable();
      expect(rows(container)[0]?.getAttribute('data-color')).toBe(value);
      expect(rows(container)[1]?.hasAttribute('data-color')).toBe(false);
    }
    fixture.componentInstance.color.set(null);
    await fixture.whenStable();
    expect(rows(container)[0]?.hasAttribute('data-color')).toBe(false);
  });

  it('lets the tone of rowConfig win over the color input', async () => {
    const { container, fixture } = await render(Host, themed);
    fixture.componentInstance.color.set('success');
    fixture.componentInstance.rowConfig.set((row) => (row.value === 'a' ? { tone: 'danger' } : {}));
    await fixture.whenStable();
    expect(rows(container)[0]?.getAttribute('data-color')).toBe('danger');
  });

  const overrides = {
    providers: [provideCckTheme(cocokitsThemeConfig, { table: { size: 'lg', hoverEffect: true, color: 'warning' } })],
  };

  it('lets a provider override win over the config default, and the own input over the override', async () => {
    const { container, fixture } = await render(Host, overrides);
    expect(root(container).getAttribute('data-size')).toBe('lg');
    expect(root(container).getAttribute('data-hover-effect')).toBe('');
    expect(rows(container)[0]?.getAttribute('data-color')).toBe('warning');
    fixture.componentInstance.size.set('sm');
    fixture.componentInstance.hoverEffect.set(false);
    fixture.componentInstance.color.set('danger');
    await fixture.whenStable();
    expect(root(container).getAttribute('data-size')).toBe('sm');
    expect(root(container).hasAttribute('data-hover-effect')).toBe(false);
    expect(rows(container)[0]?.getAttribute('data-color')).toBe('danger');
  });

  it('renders no theme data-* without a theme provider', async () => {
    const { container } = await render(Host);
    for (const name of ATTRIBUTES) expect(root(container).hasAttribute(name)).toBe(false);
    for (const row of rows(container)) expect(row.hasAttribute('data-color')).toBe(false);
  });
});
