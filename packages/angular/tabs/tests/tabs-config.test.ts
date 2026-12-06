import { signal } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CCK_TABS_CONFIG, CckTabsImports, provideCckTabsConfig } from '../index';
import { tab } from './queries';

const imports = [...CckTabsImports];
const template = (attribute: string): string => `
  <cck-tabs aria-label="x" ${attribute}>
    <cck-tab label="A"><span class="a">A body</span></cck-tab>
    <cck-tab label="B"><span class="b">B body</span></cck-tab>
  </cck-tabs>`;

/** Selects B, then A again: B's content is still in the document only when panels keep their content. */
async function keepsContent(providers: unknown[], attribute = ''): Promise<boolean> {
  const user = userEvent.setup();
  await render(template(attribute), { imports, providers: providers as never[] });
  await user.click(tab('B'));
  await user.click(tab('A'));
  return document.querySelector('.b') !== null;
}

describe('Tabs preserveContent by level', () => {
  const rows: readonly {
    readonly name: string;
    readonly providers: unknown[];
    readonly attribute?: string;
    readonly keeps: boolean;
  }[] = [
    { name: 'built-in false', providers: [], keeps: false },
    { name: 'app-wide key', providers: [provideCckConfig({ tabs: { preserveContent: true } })], keeps: true },
    { name: 'provider', providers: [provideCckTabsConfig({ preserveContent: true })], keeps: true },
    {
      name: 'provider over app-wide',
      providers: [
        provideCckConfig({ tabs: { preserveContent: true } }),
        provideCckTabsConfig({ preserveContent: false }),
      ],
      keeps: false,
    },
    {
      name: 'raw token value is the whole level',
      providers: [{ provide: CCK_TABS_CONFIG, useValue: { preserveContent: true } }],
      keeps: true,
    },
    {
      name: 'instance input over the provider',
      providers: [provideCckTabsConfig({ preserveContent: true })],
      attribute: '[preserveContent]="false"',
      keeps: false,
    },
    { name: 'a Signal config', providers: [provideCckTabsConfig(signal({ preserveContent: true }))], keeps: true },
  ];

  it.each(rows)('$name', async ({ providers, attribute, keeps }) => {
    expect(await keepsContent(providers, attribute)).toBe(keeps);
  });
});
