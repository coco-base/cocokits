import { Component, signal, type Provider } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { tableAnatomy } from '@cocokits/machines/table';
import { describe, expect, it } from 'vitest';
import { CckTableImports, provideCckTableConfig } from '../index';
import { must } from './queries';

const { classes } = tableAnatomy;

@Component({
  imports: [...CckTableImports],
  template: `
    <table cckTable aria-label="T" sortStart="descending" sortDisableClear [labels]="{ expandTrigger: 'Instance' }">
      <thead cckTableHeader>
        <tr cckTableHeaderRow>
          <th cckTableHeaderCell column="a"><button cckTableSortTrigger>A</button></th>
        </tr>
      </thead>
      <tbody cckTableBody>
        <tr cckTableRow value="x">
          <td cckTableCell><button cckTableExpandTrigger></button></td>
        </tr>
      </tbody>
    </table>
  `,
})
class InstanceHost {
  protected readonly note = 'Instance';
}

@Component({
  imports: [...CckTableImports],
  template: `
    <table cckTable aria-label="T">
      <thead cckTableHeader>
        <tr cckTableHeaderRow>
          <th cckTableHeaderCell column="a"><button cckTableSortTrigger>A</button></th>
        </tr>
      </thead>
      <tbody cckTableBody>
        <tr cckTableRow value="x">
          <td cckTableCell><button cckTableExpandTrigger></button></td>
        </tr>
      </tbody>
    </table>
  `,
})
class PlainHost {
  protected readonly note = 'Plain';
}

@Component({
  imports: [...CckTableImports],
  template: `
    <table cckTable aria-label="T" [rowConfig]="config">
      <tbody cckTableBody>
        <tr cckTableRow [aria-description]="own()"></tr>
      </tbody>
    </table>
  `,
})
class OwnDescription {
  readonly own = signal<string | undefined>('own');
  readonly config = (): { description: string } => ({ description: 'config' });
}

const trigger = (): HTMLElement => must(document.querySelector<HTMLElement>(`.${classes.sortTrigger}`));
const expand = (): HTMLElement => must(document.querySelector<HTMLElement>(`.${classes.expandTrigger}`));
const row = (): HTMLElement => must(document.querySelector<HTMLElement>(`.${classes.row}`));

async function clicks(count: number): Promise<string | null> {
  const user = userEvent.setup();
  for (let index = 0; index < count; index += 1) await user.click(trigger());
  return document.querySelector(`.${classes.headerCell}`)?.getAttribute('aria-sort') ?? null;
}

const levels: readonly { name: string; providers: Provider[]; start: string; cleared: boolean; label: string }[] = [
  { name: 'the default', providers: [], start: 'ascending', cleared: true, label: 'Toggle details' },
  {
    name: 'the app-wide key',
    providers: [
      provideCckConfig({
        table: { sortStart: 'descending', sortDisableClear: true, labels: { expandTrigger: 'App' } },
      }),
    ],
    start: 'descending',
    cleared: false,
    label: 'App',
  },
  {
    name: 'the provider over the app-wide key',
    providers: [
      provideCckConfig({ table: { sortStart: 'descending', labels: { expandTrigger: 'App' } } }),
      provideCckTableConfig({ sortStart: 'ascending', sortDisableClear: true, labels: { expandTrigger: 'Provider' } }),
    ],
    start: 'ascending',
    cleared: false,
    label: 'Provider',
  },
];

describe('Table config precedence', () => {
  it.each(levels)('reads $name', async ({ providers, start, cleared, label }) => {
    await render(PlainHost, { providers });
    expect(await clicks(1)).toBe(start);
    expect(await clicks(1)).toBe(start === 'ascending' ? 'descending' : 'ascending');
    expect(await clicks(1)).toBe(cleared ? null : start);
    expect(expand().getAttribute('aria-label')).toBe(label);
  });

  it('lets the instance win over the provider and the app-wide key', async () => {
    await render(InstanceHost, {
      providers: [
        provideCckConfig({ table: { sortStart: 'ascending', labels: { expandTrigger: 'App' } } }),
        provideCckTableConfig({ sortDisableClear: false, labels: { expandTrigger: 'Provider' } }),
      ],
    });
    expect(await clicks(1)).toBe('descending');
    expect(await clicks(2)).toBe('descending');
    expect(expand().getAttribute('aria-label')).toBe('Instance');
  });

  it('applies rowConfig from each level, the instance first', async () => {
    const app = provideCckConfig({ table: { rowConfig: () => ({ description: 'app' }) } });
    await render(PlainHost, { providers: [app] });
    expect(row().getAttribute('aria-description')).toBe('app');
  });

  it('prefers the provider rowConfig over the app-wide one', async () => {
    await render(PlainHost, {
      providers: [
        provideCckConfig({ table: { rowConfig: () => ({ description: 'app' }) } }),
        provideCckTableConfig({ rowConfig: () => ({ description: 'provider' }) }),
      ],
    });
    expect(row().getAttribute('aria-description')).toBe('provider');
  });

  it.each([
    { name: 'over the description of rowConfig', description: 'config', plain: 'config' },
    { name: 'without a description of rowConfig', description: undefined, plain: null },
  ])('shows the written aria-description of a row $name', async ({ description, plain }) => {
    await render(
      `<table cckTable aria-label="T">
        <tbody cckTableBody>
          <tr cckTableRow aria-description="written"></tr>
          <tr cckTableRow></tr>
        </tbody>
      </table>`,
      { imports: [...CckTableImports], providers: [provideCckTableConfig({ rowConfig: () => ({ description }) })] },
    );
    const described = [...document.querySelectorAll(`.${classes.row}`)].map((element) =>
      element.getAttribute('aria-description'),
    );
    expect(described).toEqual(['written', plain]);
  });

  it('follows a bound aria-description of a row, and takes rowConfig again when it goes away', async () => {
    const { fixture } = await render(OwnDescription);
    expect(row().getAttribute('aria-description')).toBe('own');
    fixture.componentInstance.own.set('changed');
    await fixture.whenStable();
    expect(row().getAttribute('aria-description')).toBe('changed');
    fixture.componentInstance.own.set(undefined);
    await fixture.whenStable();
    expect(row().getAttribute('aria-description')).toBe('config');
  });
});
