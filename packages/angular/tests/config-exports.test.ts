import { provideCckConfig } from '@cocokits/angular-core';
import { describe, expect, it } from 'vitest';
import * as calendar from '../calendar/index';
import * as breadcrumb from '../breadcrumb/index';
import * as autocomplete from '../autocomplete/index';
import * as dialog from '../dialog/index';
import * as paginator from '../paginator/index';
import * as messageDialog from '../message-dialog/index';
import * as popover from '../popover/index';
import * as select from '../select/index';
import * as slider from '../slider/index';
import * as tabs from '../tabs/index';
import * as toast from '../toast/index';
import * as tooltip from '../tooltip/index';

/** Every component with a config exports its token and its provider function, and no old `DEFAULT_OPTIONS` name. */
const entries = [
  { name: 'select', module: select, token: 'CCK_SELECT_CONFIG', provider: 'provideCckSelectConfig' },
  { name: 'slider', module: slider, token: 'CCK_SLIDER_CONFIG', provider: 'provideCckSliderConfig' },
  { name: 'tabs', module: tabs, token: 'CCK_TABS_CONFIG', provider: 'provideCckTabsConfig' },
  { name: 'dialog', module: dialog, token: 'CCK_DIALOG_CONFIG', provider: 'provideCckDialogConfig' },
  {
    name: 'message-dialog',
    module: messageDialog,
    token: 'CCK_MESSAGE_DIALOG_CONFIG',
    provider: 'provideCckMessageDialogConfig',
  },
  { name: 'popover', module: popover, token: 'CCK_POPOVER_CONFIG', provider: 'provideCckPopoverConfig' },
  { name: 'tooltip', module: tooltip, token: 'CCK_TOOLTIP_CONFIG', provider: 'provideCckTooltipConfig' },
  { name: 'paginator', module: paginator, token: 'CCK_PAGINATOR_CONFIG', provider: 'provideCckPaginatorConfig' },
  { name: 'calendar', module: calendar, token: 'CCK_CALENDAR_CONFIG', provider: 'provideCckCalendarConfig' },
  { name: 'toast', module: toast, token: 'CCK_TOAST_CONFIG', provider: 'provideCckToastConfig' },
  {
    name: 'breadcrumb',
    module: breadcrumb,
    token: 'CCK_BREADCRUMB_CONFIG',
    provider: 'provideCckBreadcrumbConfig',
  },
  {
    name: 'autocomplete',
    module: autocomplete,
    token: 'CCK_AUTOCOMPLETE_CONFIG',
    provider: 'provideCckAutocompleteConfig',
  },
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
        paginator: { pageSizeOptions: [10, 25], showEdges: true },
        calendar: { firstDayOfWeek: 1, weekdayFormat: 'short' },
        toast: { limit: 5, hotkey: ['F8'] },
        breadcrumb: { labels: { root: 'Brotkrumen' } },
      }),
    ).toBeDefined();
    // @ts-expect-error `tabz` is not a component key
    expect(provideCckConfig({ tabz: {} })).toBeDefined();
    // @ts-expect-error `minimum` is a text
    expect(provideCckConfig({ slider: { labels: { minimum: 3 } } })).toBeDefined();
    // @ts-expect-error `preserveContent` is a boolean
    expect(provideCckConfig({ tabs: { preserveContent: 'yes' } })).toBeDefined();
    // @ts-expect-error `firstDayOfWeek` is a day number from 0 to 6
    expect(provideCckConfig({ calendar: { firstDayOfWeek: 7 } })).toBeDefined();
    // @ts-expect-error `limit` is a number
    expect(provideCckConfig({ toast: { limit: 'many' } })).toBeDefined();
    // @ts-expect-error `root` is a text
    expect(provideCckConfig({ breadcrumb: { labels: { root: 1 } } })).toBeDefined();
    // @ts-expect-error `side` lists the sides
    expect(provideCckConfig({ popover: { side: 'middle' } })).toBeDefined();
  });
});
