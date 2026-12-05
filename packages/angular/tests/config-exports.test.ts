import { describe, expect, it } from 'vitest';
import * as dialog from '../dialog/index';
import * as popover from '../popover/index';
import * as select from '../select/index';
import * as tabs from '../tabs/index';
import * as tooltip from '../tooltip/index';

/** Every component with a config exports its token and its provider function, and no old `DEFAULT_OPTIONS` name. */
const entries = [
  { name: 'select', module: select, token: 'CCK_SELECT_CONFIG', provider: 'provideCckSelectConfig' },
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
