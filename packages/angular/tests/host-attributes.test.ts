import type { Type } from '@angular/core';
import { render } from '@testing-library/angular';
import { CckAlertImports } from '@cocokits/angular/alert';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckBadgeImports } from '@cocokits/angular/badge';
import { CckBadgeContainerImports } from '@cocokits/angular/badge-container';
import { CckBreadcrumbImports } from '@cocokits/angular/breadcrumb';
import { CckButtonImports } from '@cocokits/angular/button';
import { CckCalendarImports } from '@cocokits/angular/calendar';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckChipImports } from '@cocokits/angular/chip';
import { CckChipListImports } from '@cocokits/angular/chip-list';
import { CckDateFieldImports } from '@cocokits/angular/date-field';
import { CckDatePickerImports } from '@cocokits/angular/date-picker';
import { CckCollapsibleImports } from '@cocokits/angular/collapsible';
import { CckDividerImports } from '@cocokits/angular/divider';
import { CckFieldErrorImports } from '@cocokits/angular/field-error';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckPaginatorImports } from '@cocokits/angular/paginator';
import { CckNumberFieldImports } from '@cocokits/angular/number-field';
import { CckProgressImports } from '@cocokits/angular/progress';
import { CckRadioImports } from '@cocokits/angular/radio';
import { CckRadioGroupImports } from '@cocokits/angular/radio-group';
import { CckSelectImports } from '@cocokits/angular/select';
import { CckSliderImports } from '@cocokits/angular/slider';
import { CckSvgIconImports } from '@cocokits/angular/svg-icon';
import { CckSwitchImports } from '@cocokits/angular/switch';
import { CckTabsImports } from '@cocokits/angular/tabs';
import { CckTableImports } from '@cocokits/angular/table';
import { CckTagImports } from '@cocokits/angular/tag';
import { CckTextareaImports } from '@cocokits/angular/textarea';
import { CckToggleImports } from '@cocokits/angular/toggle';
import { CckToggleGroupImports } from '@cocokits/angular/toggle-group';
import { CckTimeFieldImports } from '@cocokits/angular/time-field';
import { CckTimePickerImports } from '@cocokits/angular/time-picker';
import { describe, expect, it, vi } from 'vitest';
import { treeRows } from './tree-host-rows';

interface HostRow {
  host: string;
  imports: readonly Type<unknown>[];
  markup: string;
  check: string[];
  props?: Record<string, unknown>;
}

/**
 * No Angular host keeps an input of the component as an attribute: a static attribute on a tag makes an input and
 * is also written to the element, unless the host nulls it. Each row is one host with the attributes the author
 * writes on it that are not native attributes of that element.
 */
const rows: readonly HostRow[] = [
  {
    host: 'cck-alert',
    imports: CckAlertImports,
    markup: '<cck-alert role="none">Note</cck-alert>',
    check: [],
  },
  {
    host: 'cck-badge',
    imports: CckBadgeImports,
    markup: '<cck-badge content="3" max="9" hide></cck-badge>',
    check: ['content', 'max', 'hide'],
  },
  {
    host: 'cck-badge-container',
    imports: CckBadgeContainerImports,
    markup: '<cck-badge-container position="top-end">x</cck-badge-container>',
    check: ['position'],
  },
  {
    host: 'nav',
    imports: CckBreadcrumbImports,
    markup: '<nav cckBreadcrumb aria-label="x" aria-labelledby="y" labels="z"></nav>',
    check: ['labels'],
  },
  {
    host: 'a',
    imports: CckButtonImports,
    markup: '<a cckButton href="#go" disabled>Go</a>',
    check: ['disabled'],
  },
  {
    host: 'cck-progress',
    imports: CckProgressImports,
    markup: '<cck-progress aria-label="x" value="3" min="0" max="9" format="x" locale="en-US"></cck-progress>',
    check: ['value', 'min', 'max', 'format', 'locale'],
  },
  {
    host: 'cck-checkbox',
    imports: CckCheckboxImports,
    markup:
      '<cck-checkbox aria-label="x" checked submitValue="a" indeterminate disabled readonly required invalid pending touched dirty submitted></cck-checkbox>',
    check: [
      'checked',
      'submitvalue',
      'indeterminate',
      'disabled',
      'readonly',
      'required',
      'invalid',
      'pending',
      'touched',
      'dirty',
      'submitted',
    ],
  },
  {
    host: 'cck-switch',
    imports: CckSwitchImports,
    markup:
      '<cck-switch aria-label="x" checked submitValue="a" disabled readonly required invalid pending touched dirty submitted></cck-switch>',
    check: [
      'checked',
      'submitvalue',
      'disabled',
      'readonly',
      'required',
      'invalid',
      'pending',
      'touched',
      'dirty',
      'submitted',
    ],
  },
  {
    host: 'cck-slider',
    imports: CckSliderImports,
    markup:
      '<cck-slider aria-label="x" value="1" min="0" max="9" step="1" largeStep="5" minStepsBetweenThumbs="1" orientation="vertical" showTickMarks id="i" name="n" form="f" disabled readonly required invalid pending touched dirty submitted><input cckSliderThumb /></cck-slider>',
    check: [
      'value',
      'min',
      'max',
      'step',
      'largestep',
      'minstepsbetweenthumbs',
      'orientation',
      'showtickmarks',
      'id',
      'name',
      'form',
      'disabled',
      'readonly',
      'required',
      'invalid',
      'pending',
      'touched',
      'dirty',
      'submitted',
    ],
  },
  {
    host: 'cck-radio',
    imports: CckRadioImports,
    markup: '<cck-radio aria-label="x" checked submitValue="a" disabled required></cck-radio>',
    check: ['checked', 'submitvalue', 'disabled', 'required'],
  },
  {
    host: 'cck-radio-group',
    imports: [...CckRadioGroupImports, ...CckRadioImports],
    markup:
      '<cck-radio-group aria-label="x" value="a" disabled required touched orientation="vertical" loop name="n" form="f"><cck-radio submitValue="a">a</cck-radio></cck-radio-group>',
    check: ['value', 'disabled', 'required', 'touched', 'orientation', 'loop', 'name', 'form'],
  },
  {
    host: 'cck-chip',
    imports: CckChipImports,
    markup: '<cck-chip removable disabled selected removeLabel="x">x</cck-chip>',
    check: ['removable', 'disabled', 'selected', 'removelabel'],
  },
  {
    host: 'cck-chip-list',
    imports: CckChipListImports,
    markup:
      '<cck-chip-list aria-label="x" name="n" form="f" disabled readonly required addOnBlur placeholder="p" invalid />',
    check: ['name', 'form', 'disabled', 'readonly', 'required', 'addonblur', 'placeholder', 'invalid'],
  },
  {
    host: 'cck-number-field',
    imports: CckNumberFieldImports,
    markup:
      '<cck-number-field name="n" form="f" value="1" min="0" max="9" step="1" largeStep="5" locale="en-US" disabled readonly required invalid><input cckNumberFieldInput aria-label="x" /></cck-number-field>',
    check: [
      'name',
      'form',
      'value',
      'min',
      'max',
      'step',
      'largestep',
      'locale',
      'disabled',
      'readonly',
      'required',
      'invalid',
    ],
  },
  {
    host: 'hr',
    imports: CckDividerImports,
    markup: '<hr cckDivider orientation="vertical" decorative />',
    check: ['orientation', 'decorative'],
  },
  {
    host: 'cck-field-error',
    imports: CckFieldErrorImports,
    markup: '<cck-field-error force>x</cck-field-error>',
    check: ['force'],
  },
  {
    host: 'cck-form-field',
    imports: CckFormFieldImports,
    markup: '<cck-form-field disabled readonly required invalid hideRequiredMarker></cck-form-field>',
    check: ['disabled', 'readonly', 'required', 'invalid', 'hiderequiredmarker'],
  },
  {
    host: 'cck-svg-icon',
    imports: CckSvgIconImports,
    markup: '<cck-svg-icon iconName="x" label="x" />',
    check: ['iconname', 'label'],
  },
  {
    host: 'cck-tabs',
    imports: CckTabsImports,
    markup:
      '<cck-tabs aria-label="x" selectedIndex="0" orientation="horizontal" activationMode="manual" preserveContent><cck-tab label="a" disabled>a</cck-tab></cck-tabs>',
    check: ['selectedindex', 'orientation', 'activationmode', 'preservecontent'],
  },
  {
    host: 'cck-tab',
    imports: CckTabsImports,
    markup: '<cck-tabs aria-label="x"><cck-tab label="a" disabled>a</cck-tab></cck-tabs>',
    check: ['label', 'disabled'],
  },
  {
    host: 'cck-tag',
    imports: CckTagImports,
    markup: '<cck-tag role="status">Saved</cck-tag>',
    check: [],
  },
  ...treeRows,
  {
    host: 'textarea',
    imports: CckTextareaImports,
    markup: '<textarea cckTextarea aria-label="x" value="v"></textarea>',
    check: ['value'],
  },
  {
    host: 'cck-paginator',
    imports: CckPaginatorImports,
    markup:
      '<cck-paginator pageIndex="0" pageSize="10" length="100" siblingCount="1" showEdges disabled hidePageSize hideRangeLabel showFirstLastButtons showPageLinks></cck-paginator>',
    check: [
      'pageindex',
      'pagesize',
      'length',
      'siblingcount',
      'showedges',
      'disabled',
      'hidepagesize',
      'hiderangelabel',
      'showfirstlastbuttons',
      'showpagelinks',
    ],
  },
  {
    host: 'cck-select',
    imports: CckSelectImports,
    markup:
      '<cck-select aria-label="x" value="a" multiple placeholder="p" filter side="bottom" align="start" disabled readonly required name="n" form="f"></cck-select>',
    check: [
      'value',
      'multiple',
      'placeholder',
      'filter',
      'side',
      'align',
      'disabled',
      'readonly',
      'required',
      'name',
      'form',
    ],
  },
  {
    host: 'button',
    imports: CckToggleImports,
    markup: '<button cckToggle aria-label="x" pressed value="a">x</button>',
    check: ['pressed', 'value'],
  },
  {
    host: 'cck-toggle-group',
    imports: [...CckToggleGroupImports, ...CckToggleImports],
    markup:
      '<cck-toggle-group aria-label="x" value="a" multiple disallowEmpty orientation="vertical" loop disabled name="n" form="f" required touched submitted><button cckToggle value="a">a</button></cck-toggle-group>',
    check: [
      'value',
      'multiple',
      'disallowempty',
      'orientation',
      'loop',
      'disabled',
      'name',
      'form',
      'required',
      'touched',
      'submitted',
    ],
  },
  {
    host: 'cck-calendar',
    imports: CckCalendarImports,
    markup:
      '<cck-calendar aria-label="x" startAt="2026-12-05" view="year" min="2026-12-01" max="2026-12-31" firstDayOfWeek="1" weekdayFormat="short" fixedWeeks locale="de-DE" numberOfMonths="2" pagedNavigation disabled readonly></cck-calendar>',
    check: [
      'startat',
      'view',
      'min',
      'max',
      'firstdayofweek',
      'weekdayformat',
      'fixedweeks',
      'locale',
      'numberofmonths',
      'pagednavigation',
      'disabled',
      'readonly',
    ],
  },
  {
    host: 'cck-range-calendar',
    imports: CckCalendarImports,
    markup: '<cck-range-calendar aria-label="x" allowNonContiguousRanges disabled></cck-range-calendar>',
    check: ['allownoncontiguousranges', 'disabled'],
  },
  {
    host: 'cck-date-field',
    imports: CckDateFieldImports,
    markup:
      '<cck-date-field aria-label="x" name="n" form="f" locale="en-US" labels="l" min="2026-01-01" max="2026-12-31" value="v" disabled readonly required invalid />',
    check: ['name', 'form', 'locale', 'labels', 'min', 'max', 'value', 'disabled', 'readonly', 'required', 'invalid'],
  },
  {
    host: 'cck-date-picker',
    imports: CckDatePickerImports,
    markup:
      '<cck-date-picker aria-label="x" name="n" form="f" locale="en-US" labels="l" min="2026-01-01" max="2026-12-31" value="v" opened closeOnSelect dateFilter="d" dayConfig="d" startAt="2026-01-01" startView="year" numberOfMonths="2" pagedNavigation side="top" align="end" disabled readonly required invalid />',
    check: [
      'name',
      'form',
      'locale',
      'labels',
      'min',
      'max',
      'value',
      'opened',
      'closeonselect',
      'datefilter',
      'dayconfig',
      'startat',
      'startview',
      'numberofmonths',
      'pagednavigation',
      'side',
      'align',
      'disabled',
      'readonly',
      'required',
      'invalid',
    ],
  },
  {
    host: 'cck-date-range-picker',
    imports: CckDatePickerImports,
    markup:
      '<cck-date-range-picker aria-label="x" startName="a" endName="b" separator="to" allowNonContiguousRanges value="v" disabled />',
    check: ['startname', 'endname', 'separator', 'allownoncontiguousranges', 'value', 'disabled'],
  },
  {
    host: 'cck-time-field',
    imports: CckTimeFieldImports,
    markup:
      '<cck-time-field aria-label="x" name="n" form="f" locale="en-US" labels="l" min="09:00" max="17:00" granularity="second" hourCycle="12" value="v" disabled readonly required invalid />',
    check: [
      'name',
      'form',
      'locale',
      'labels',
      'min',
      'max',
      'granularity',
      'hourcycle',
      'value',
      'disabled',
      'readonly',
      'required',
      'invalid',
    ],
  },
  {
    host: 'cck-time-picker',
    imports: CckTimePickerImports,
    markup:
      '<cck-time-picker aria-label="x" name="n" form="f" locale="en-US" labels="l" min="09:00" max="17:00" granularity="second" hourCycle="12" interval="15m" side="bottom" align="start" opened value="v" disabled readonly required invalid />',
    check: [
      'name',
      'form',
      'locale',
      'labels',
      'min',
      'max',
      'granularity',
      'hourcycle',
      'interval',
      'side',
      'align',
      'opened',
      'value',
      'disabled',
      'readonly',
      'required',
      'invalid',
    ],
  },
  {
    host: 'tr[cckTableRow]',
    imports: CckTableImports,
    markup:
      '<table cckTable aria-label="x"><tbody><tr cckTableRow value="a" selected disabled [index]="0"></tr></tbody></table>',
    check: ['value', 'selected', 'disabled', 'index'],
  },
  {
    host: 'th[cckTableHeaderCell]',
    imports: CckTableImports,
    markup: '<table cckTable aria-label="x"><thead><tr><th cckTableHeaderCell column="a"></th></tr></thead></table>',
    check: ['column'],
  },
  {
    host: 'tr[cckTableDetailRow]',
    imports: CckTableImports,
    markup: '<table cckTable aria-label="x"><tbody><tr cckTableDetailRow value="a"></tr></tbody></table>',
    check: ['value'],
  },
  {
    host: 'table[cckTable]',
    imports: CckTableImports,
    markup: '<table cckTable aria-label="x" sortStart="descending" sortDisableClear expandMode="single"></table>',
    check: ['sortstart', 'sortdisableclear', 'expandmode'],
  },
  {
    host: 'cck-collapsible',
    imports: CckCollapsibleImports,
    markup: '<cck-collapsible open disabled></cck-collapsible>',
    check: ['open', 'disabled'],
  },
  {
    host: 'cck-collapsible-content',
    imports: CckCollapsibleImports,
    markup: '<cck-collapsible><cck-collapsible-content forceMount>x</cck-collapsible-content></cck-collapsible>',
    check: ['forcemount'],
  },
  {
    host: 'cck-autocomplete',
    imports: CckAutocompleteImports,
    markup:
      '<input [cckAutocomplete]="auto" aria-label="x" /><cck-autocomplete #auto="cckAutocomplete" multiple filter requireSelection autoActiveFirstOption side="bottom" align="start" aria-label="l" aria-labelledby="i"></cck-autocomplete>',
    check: [
      'multiple',
      'filter',
      'requireselection',
      'autoactivefirstoption',
      'side',
      'align',
      'aria-label',
      'aria-labelledby',
    ],
  },
  {
    host: 'input[role=combobox]',
    imports: CckAutocompleteImports,
    markup:
      '<input [cckAutocomplete]="auto" aria-label="x" value="a" name="n" required disabled readonly form="f" id="i" autocomplete="off" /><cck-autocomplete #auto="cckAutocomplete"></cck-autocomplete>',
    check: ['name', 'required', 'cckautocomplete'],
  },
];

describe('Angular host attributes', () => {
  it.each(rows)('$host keeps no input as an attribute', async ({ host, imports, markup, check, props }) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(markup, { imports: [...imports], componentProperties: props ?? {} });
    const element = document.querySelector(host);
    expect(element, host).not.toBeNull();
    expect(
      check.filter((name) => element?.hasAttribute(name) === true),
      host,
    ).toEqual([]);
  });
});
