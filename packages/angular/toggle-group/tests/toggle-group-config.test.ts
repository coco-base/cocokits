import { signal } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CCK_TOGGLE_GROUP_CONFIG, provideCckToggleGroupConfig } from '../index';
import { imports, item } from './fixtures';

/** Presses the pressed Toggle again: `true` when it stayed pressed, so the group kept it (`disallowEmpty`). */
async function staysPressed(providers: unknown[], attribute = '', loopAttribute = ''): Promise<boolean> {
  await render(
    `<cck-toggle-group aria-label="x" value="a" ${attribute} ${loopAttribute}>
       <button cckToggle value="a">A</button><button cckToggle value="b">B</button>
     </cck-toggle-group>`,
    { imports, providers: providers as never[] },
  );
  await userEvent.setup().click(item('A'));
  return item('A').getAttribute('aria-checked') === 'true';
}

describe('Toggle group disallowEmpty by level', () => {
  const rows: readonly {
    readonly name: string;
    readonly providers: unknown[];
    readonly attribute?: string;
    readonly stays: boolean;
  }[] = [
    { name: 'built-in false', providers: [], stays: false },
    { name: 'app-wide key', providers: [provideCckConfig({ toggleGroup: { disallowEmpty: true } })], stays: true },
    { name: 'provider', providers: [provideCckToggleGroupConfig({ disallowEmpty: true })], stays: true },
    {
      name: 'provider over app-wide',
      providers: [
        provideCckConfig({ toggleGroup: { disallowEmpty: true } }),
        provideCckToggleGroupConfig({ disallowEmpty: false }),
      ],
      stays: false,
    },
    {
      name: 'raw token value is the whole level',
      providers: [{ provide: CCK_TOGGLE_GROUP_CONFIG, useValue: { disallowEmpty: true } }],
      stays: true,
    },
    {
      name: 'instance input over the provider',
      providers: [provideCckToggleGroupConfig({ disallowEmpty: true })],
      attribute: '[disallowEmpty]="false"',
      stays: false,
    },
    {
      name: 'instance attribute over the app-wide key',
      providers: [provideCckConfig({ toggleGroup: { disallowEmpty: false } })],
      attribute: 'disallowEmpty',
      stays: true,
    },
    { name: 'a Signal config', providers: [provideCckToggleGroupConfig(signal({ disallowEmpty: true }))], stays: true },
  ];

  it.each(rows)('$name', async ({ providers, attribute, stays }) => {
    expect(await staysPressed(providers, attribute)).toBe(stays);
  });

  it('ignores a config for loop: it is an input only', async () => {
    await render(
      `<cck-toggle-group aria-label="x" [loop]="false"><button cckToggle value="a">A</button><button cckToggle value="b">B</button></cck-toggle-group>`,
      { imports, providers: [provideCckConfig({ toggleGroup: { loop: true } } as never)] },
    );
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(item('A'));
  });
});
