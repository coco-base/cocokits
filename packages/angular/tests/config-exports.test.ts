import { provideCckConfig } from '@cocokits/angular-core';
import { describe, expect, it } from 'vitest';
import * as dialog from '../dialog/index';
import * as popover from '../popover/index';
import * as select from '../select/index';
import * as slider from '../slider/index';
import * as tabs from '../tabs/index';
import * as tooltip from '../tooltip/index';

/** Every component with a config exports its token and its provider function, and no old `DEFAULT_OPTIONS` name. */
const entries = [
  { name: 'select', module: select, token: 'CCK_SELECT_CONFIG', provider: 'provideCckSelectConfig' },
  { name: 'slider', module: slider, token: 'CCK_SLIDER_CONFIG', provider: 'provideCckSliderConfig' },
  { name: 'tabs', module: tabs, token: 'CCK_TABS_CONFIG', provider: 'provideCckTabsConfig' },
  { name: 'dialog', module: dialog, token: 'CCK_DIALOG_CONFIG', provider: 'provideCckDialogConfig' },
  { name: 'popover', module: popover, token: 'CCK_POPOVER_CONFIG', provider: 'provideCckPopoverConfig' },
  { name: 'tooltip', module: tooltip, token: 'CCK_TOOLTIP_CONFIG', provider: 'provideCckTooltipConfig' },
] as const;

describe('component config exports', () => {
  it.each(entries)('$name exports $token and $provider only', ({ module, token, provider }) => {
    const names = Object.keys(module);
    expect(names).toContain(token);
    expect(names).toContain(provider);
    expect(names.filter((name) => name.endsWith('DEFAULT_OPTIONS'))).toEqual([]);
  });
});

describe('the app-wide config type', () => {
  it('has the component keys, and a wrong key or value is a type error', () => {
    expect(
      provideCckConfig({
        locale: 'de-DE',
        select: { canSelectNullableOptions: true },
        tabs: { preserveContent: true },
        slider: { labels: { minimum: 'Low' } },
        dialog: { disableClose: true },
        popover: { side: 'top' },
        tooltip: { showDelay: 300 },
      }),
    ).toBeDefined();
    // @ts-expect-error `tabz` is not a component key
    expect(provideCckConfig({ tabz: {} })).toBeDefined();
    // @ts-expect-error `minimum` is a text
    expect(provideCckConfig({ slider: { labels: { minimum: 3 } } })).toBeDefined();
    // @ts-expect-error `preserveContent` is a boolean
    expect(provideCckConfig({ tabs: { preserveContent: 'yes' } })).toBeDefined();
    // @ts-expect-error `side` lists the sides
    expect(provideCckConfig({ popover: { side: 'middle' } })).toBeDefined();
  });
});
