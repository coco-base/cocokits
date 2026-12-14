import type { Type } from '@angular/core';
import { render } from '@testing-library/angular';
import { CckAccordionImports } from '@cocokits/angular/accordion';
import { CckAlertImports } from '@cocokits/angular/alert';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckAvatarImports } from '@cocokits/angular/avatar';
import { CckAvatarGroupImports } from '@cocokits/angular/avatar-group';
import { CckAvatarLabelImports } from '@cocokits/angular/avatar-label';
import { CckBadgeImports } from '@cocokits/angular/badge';
import { CckButtonImports } from '@cocokits/angular/button';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckChipImports } from '@cocokits/angular/chip';
import { CckChipListImports } from '@cocokits/angular/chip-list';
import { CckDateFieldImports } from '@cocokits/angular/date-field';
import { CckDatePickerImports } from '@cocokits/angular/date-picker';
import { CckNumberFieldImports } from '@cocokits/angular/number-field';
import { CckCollapsibleImports } from '@cocokits/angular/collapsible';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckIconButtonImports } from '@cocokits/angular/icon-button';
import { CckProgressImports } from '@cocokits/angular/progress';
import { CckRadioImports } from '@cocokits/angular/radio';
import { CckRadioGroupImports } from '@cocokits/angular/radio-group';
import { CckSelectImports } from '@cocokits/angular/select';
import { CckSliderImports } from '@cocokits/angular/slider';
import { CckSvgIconImports } from '@cocokits/angular/svg-icon';
import { CckSwitchImports } from '@cocokits/angular/switch';
import { CckPaginatorImports } from '@cocokits/angular/paginator';
import { CckTabNavImports } from '@cocokits/angular/tab-nav';
import { CckTabsImports } from '@cocokits/angular/tabs';
import { CckSkeletonImports } from '@cocokits/angular/skeleton';
import { CckTableImports } from '@cocokits/angular/table';
import { CckTagImports } from '@cocokits/angular/tag';
import { CckTextareaImports } from '@cocokits/angular/textarea';
import { CckToggleImports } from '@cocokits/angular/toggle';
import { CckToggleGroupImports } from '@cocokits/angular/toggle-group';
import { CckTreeImports } from '@cocokits/angular/tree';
import { CckTimeFieldImports } from '@cocokits/angular/time-field';
import { CckTimePickerImports } from '@cocokits/angular/time-picker';
import { describe, expect, it, vi } from 'vitest';
import {
  CckAccordionTheme,
  CckAlertTheme,
  CckAutocompleteContentTheme,
  CckAutocompleteTheme,
  CckAvatarGroupTheme,
  CckAvatarLabelTheme,
  CckAvatarTheme,
  CckBadgeTheme,
  CckButtonTheme,
  CckCheckboxTheme,
  CckChipListTheme,
  CckNumberFieldTheme,
  CckChipTheme,
  CckDateFieldTheme,
  CckDatePickerTheme,
  CckCollapsibleTheme,
  CckFormFieldTheme,
  CckIconButtonTheme,
  CckPaginatorTheme,
  CckRadioGroupTheme,
  CckRadioTheme,
  CckToggleGroupTheme,
  CckToggleTheme,
  CckSelectTheme,
  CckSliderTheme,
  CckSvgIconTheme,
  CckSwitchTheme,
  CckTabNavTheme,
  CckTabsTheme,
  CckSkeletonTheme,
  CckTableRowTheme,
  CckTableTheme,
  CckProgressTheme,
  CckTagTheme,
  CckTextareaTheme,
  CckTreeItemTheme,
  CckTreeTheme,
  CckTimeFieldTheme,
  CckTimePickerTheme,
} from '../src/index';
import { providers } from './helpers';

const node = {
  key: 'a',
  item: 'a',
  level: 1,
  parentKey: null,
  posInSet: 1,
  setSize: 1,
  hasChildren: false,
  expanded: false,
  selected: false,
};
const treeProps = { items: ['a'], getKey: (item: string) => item, getChildren: () => null, node };
const treeMarkup = (inner: string, attributes = ''): string =>
  `<cck-tree aria-label="Files" ${attributes} [items]="items" [getKey]="getKey" [getChildren]="getChildren">${inner}</cck-tree>`;

/**
 * No theme directive keeps an option as an attribute on its host: a static attribute on a tag makes the input and
 * is also written to the element, unless the directive nulls it. Each row is one host with the options written as
 * static attributes. The checks are the attribute names as the DOM lowercases them. A host that is a native element
 * keeps the options that are native attributes of it: `size` of an `input` and `size` and `color` of an `hr`.
 */
const rows: readonly {
  host: string;
  imports: readonly Type<unknown>[];
  markup: string;
  props?: Record<string, unknown>;
  check: readonly string[];
}[] = [
  {
    host: 'cck-accordion',
    imports: [...CckAccordionImports, CckAccordionTheme],
    markup: '<cck-accordion variant="group" size="sm" togglePosition="before" hideToggle></cck-accordion>',
    check: ['variant', 'size', 'toggleposition', 'hidetoggle'],
  },
  {
    host: 'cck-alert',
    imports: [...CckAlertImports, CckAlertTheme],
    markup: '<cck-alert variant="solid" color="danger" size="lg">Saved</cck-alert>',
    check: ['variant', 'color', 'size'],
  },
  {
    host: 'cck-avatar',
    imports: [...CckAvatarImports, CckAvatarTheme],
    markup: '<cck-avatar size="lg" color="info" shape="square"></cck-avatar>',
    check: ['size', 'color', 'shape'],
  },
  {
    host: 'cck-avatar-group',
    imports: [...CckAvatarGroupImports, CckAvatarGroupTheme],
    markup: '<cck-avatar-group size="lg"></cck-avatar-group>',
    check: ['size'],
  },
  {
    host: 'cck-avatar-label',
    imports: [...CckAvatarLabelImports, CckAvatarLabelTheme],
    markup: '<cck-avatar-label size="lg" avatarPosition="top" labelAlignment="horizontal"></cck-avatar-label>',
    check: ['size', 'avatarposition', 'labelalignment'],
  },
  {
    host: 'cck-badge',
    imports: [...CckBadgeImports, CckBadgeTheme],
    markup: '<cck-badge content="3" variant="rectangle" color="danger" size="lg"></cck-badge>',
    check: ['variant', 'color', 'size'],
  },
  {
    host: 'button',
    imports: [...CckButtonImports, CckButtonTheme],
    markup: '<button cckButton variant="outline" color="danger" size="lg">Go</button>',
    check: ['variant', 'color', 'size'],
  },
  {
    host: 'a',
    imports: [...CckButtonImports, CckButtonTheme],
    markup: '<a cckButton href="#go" variant="basic" color="info" size="sm" disabled>Go</a>',
    check: ['variant', 'color', 'size', 'disabled'],
  },
  {
    host: 'cck-checkbox',
    imports: [...CckCheckboxImports, CckCheckboxTheme],
    markup: '<cck-checkbox aria-label="x" size="lg" color="info" labelPosition="before"></cck-checkbox>',
    check: ['size', 'color', 'labelposition'],
  },
  {
    host: 'cck-chip',
    imports: [...CckChipImports, CckChipTheme],
    markup: '<cck-chip size="lg">Pizza</cck-chip>',
    check: ['size'],
  },
  {
    host: 'cck-chip-list',
    imports: [...CckChipListImports, CckChipListTheme],
    markup: '<cck-chip-list aria-label="x" size="lg"></cck-chip-list>',
    check: ['size'],
  },
  {
    host: 'cck-date-field',
    imports: [...CckDateFieldImports, CckDateFieldTheme],
    markup: '<cck-date-field aria-label="x" size="lg"></cck-date-field>',
    check: ['size'],
  },
  {
    host: 'cck-date-picker',
    imports: [...CckDatePickerImports, CckDatePickerTheme],
    markup: '<cck-date-picker aria-label="x" size="lg"></cck-date-picker>',
    check: ['size'],
  },
  {
    host: 'cck-date-range-picker',
    imports: [...CckDatePickerImports, CckDatePickerTheme],
    markup: '<cck-date-range-picker aria-label="x" size="lg"></cck-date-range-picker>',
    check: ['size'],
  },
  {
    host: 'cck-time-field',
    imports: [...CckTimeFieldImports, CckTimeFieldTheme],
    markup: '<cck-time-field aria-label="x" size="lg"></cck-time-field>',
    check: ['size'],
  },
  {
    host: 'cck-time-picker',
    imports: [...CckTimePickerImports, CckTimePickerTheme],
    markup: '<cck-time-picker aria-label="x" size="lg" indicator="none"></cck-time-picker>',
    check: ['size', 'indicator'],
  },
  {
    host: 'cck-number-field',
    imports: [...CckNumberFieldImports, CckNumberFieldTheme],
    markup:
      '<cck-number-field size="lg" stepperLayout="stacked"><input cckNumberFieldInput aria-label="x" /></cck-number-field>',
    check: ['size', 'stepperlayout'],
  },
  {
    host: 'cck-collapsible',
    imports: [...CckCollapsibleImports, CckCollapsibleTheme],
    markup: '<cck-collapsible togglePosition="before"></cck-collapsible>',
    check: ['toggleposition'],
  },
  {
    host: 'cck-form-field',
    imports: [...CckFormFieldImports, CckFormFieldTheme],
    markup: '<cck-form-field size="lg" width="md"></cck-form-field>',
    check: ['size', 'width'],
  },
  {
    host: 'button',
    imports: [...CckIconButtonImports, CckIconButtonTheme],
    markup: '<button cckIconButton aria-label="x" variant="basic" color="info" size="sm" rounded></button>',
    check: ['variant', 'color', 'size', 'rounded'],
  },
  {
    host: 'cck-radio',
    imports: [...CckRadioImports, CckRadioTheme],
    markup: '<cck-radio aria-label="x" size="lg" color="info" labelPosition="before"></cck-radio>',
    check: ['size', 'color', 'labelposition'],
  },
  {
    host: 'cck-radio-group',
    imports: [...CckRadioGroupImports, CckRadioGroupTheme],
    markup: '<cck-radio-group aria-label="x" size="lg" color="info" labelPosition="before"></cck-radio-group>',
    check: ['size', 'color', 'labelposition'],
  },
  {
    host: 'button',
    imports: [...CckToggleImports, CckToggleTheme],
    markup: '<button cckToggle aria-label="x" variant="basic" color="info" size="sm"></button>',
    check: ['variant', 'color', 'size'],
  },
  {
    host: 'cck-toggle-group',
    imports: [...CckToggleGroupImports, CckToggleGroupTheme],
    markup: '<cck-toggle-group aria-label="x" variant="joined" size="lg" color="info"></cck-toggle-group>',
    check: ['variant', 'size', 'color'],
  },
  {
    host: 'input',
    imports: [...CckAutocompleteImports, CckAutocompleteTheme],
    markup: '<input [cckAutocomplete]="auto" aria-label="x" size="lg" /><cck-autocomplete #auto="cckAutocomplete" />',
    check: ['size'],
  },
  {
    host: 'cck-autocomplete',
    imports: [...CckAutocompleteImports, CckAutocompleteContentTheme],
    markup:
      '<input [cckAutocomplete]="auto" aria-label="x" /><cck-autocomplete #auto="cckAutocomplete" indicator="checkbox" />',
    check: ['indicator'],
  },
  {
    host: 'cck-select',
    imports: [...CckSelectImports, CckSelectTheme],
    markup: '<cck-select aria-label="x" size="lg" indicator="checkbox"></cck-select>',
    check: ['size', 'indicator'],
  },
  {
    host: 'cck-svg-icon',
    imports: [...CckSvgIconImports, CckSvgIconTheme],
    markup: '<cck-svg-icon iconName="check" size="lg" color="info" rtlMirror></cck-svg-icon>',
    check: ['size', 'color', 'rtlmirror'],
  },
  {
    host: 'cck-slider',
    imports: [...CckSliderImports, CckSliderTheme],
    markup: '<cck-slider aria-label="x" size="lg" color="info"><input cckSliderThumb /></cck-slider>',
    check: ['size', 'color'],
  },
  {
    host: 'cck-switch',
    imports: [...CckSwitchImports, CckSwitchTheme],
    markup: '<cck-switch aria-label="x" variant="rail" size="lg" color="info" labelPosition="before"></cck-switch>',
    check: ['variant', 'size', 'color', 'labelposition'],
  },
  {
    host: 'cck-paginator',
    imports: [...CckPaginatorImports, CckPaginatorTheme],
    markup: '<cck-paginator [length]="10" size="md"></cck-paginator>',
    check: ['size'],
  },
  {
    host: 'nav',
    imports: [...CckTabNavImports, CckTabNavTheme],
    markup: '<nav cckTabNav aria-label="x" variant="line" color="info" size="lg" headerAlign="center"></nav>',
    check: ['variant', 'color', 'size', 'headeralign'],
  },
  {
    host: 'cck-tabs',
    imports: [...CckTabsImports, CckTabsTheme],
    markup: '<cck-tabs aria-label="x" variant="line" color="info" size="lg" headerAlign="center"></cck-tabs>',
    check: ['variant', 'color', 'size', 'headeralign'],
  },
  {
    host: 'table[cckTable]',
    imports: [...CckTableImports, CckTableTheme],
    markup:
      '<table cckTable aria-label="x" size="sm" gridLines="full" hoverEffect striped stickyHeader stickyFooter stickyFirstColumn stickyLastColumn></table>',
    check: [
      'size',
      'gridlines',
      'hovereffect',
      'striped',
      'stickyheader',
      'stickyfooter',
      'stickyfirstcolumn',
      'stickylastcolumn',
    ],
  },
  {
    host: 'tr[cckTableRow]',
    imports: [...CckTableImports, CckTableTheme, CckTableRowTheme],
    markup: '<table cckTable aria-label="x"><tbody><tr cckTableRow color="danger"></tr></tbody></table>',
    check: ['color'],
  },
  {
    host: 'cck-tag',
    imports: [...CckTagImports, CckTagTheme],
    markup: '<cck-tag variant="solid" color="info" size="lg" dot>Paid</cck-tag>',
    check: ['variant', 'color', 'size', 'dot'],
  },
  {
    host: 'cck-skeleton',
    imports: [...CckSkeletonImports, CckSkeletonTheme],
    markup: '<cck-skeleton shape="circle" animation="wave" />',
    check: ['shape', 'animation'],
  },
  {
    host: 'cck-progress',
    imports: [...CckProgressImports, CckProgressTheme],
    markup:
      '<cck-progress aria-label="x" [value]="40" shape="circle" size="lg" color="info" animation="pulse" speed="fast"></cck-progress>',
    check: ['shape', 'size', 'color', 'animation', 'speed'],
  },
  {
    host: 'textarea',
    imports: [...CckTextareaImports, CckTextareaTheme],
    markup: '<textarea cckTextarea aria-label="x" size="lg" autoResize resize="both"></textarea>',
    check: ['size', 'autoresize', 'resize'],
  },
  {
    host: 'cck-tree',
    imports: [...CckTreeImports, CckTreeTheme],
    markup: treeMarkup('', 'size="sm"'),
    props: treeProps,
    check: ['size'],
  },
  {
    host: 'cck-tree',
    imports: [...CckTreeImports, CckTreeTheme],
    markup: treeMarkup('', 'selectionMode="multiple" propagateSelect bubbleSelect'),
    props: treeProps,
    check: ['propagateselect', 'bubbleselect'],
  },
  {
    host: 'cck-tree-item',
    imports: [...CckTreeImports, CckTreeItemTheme],
    markup: treeMarkup('<cck-tree-item [node]="node" color="danger" />'),
    props: treeProps,
    check: ['color'],
  },
];

describe('theme directives keep no option as an attribute', () => {
  it.each(rows)('$host with $check', async ({ host, imports, markup, props, check }) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(markup, { imports: [...imports], providers, componentProperties: props ?? {} });
    const element = document.querySelector(host);
    expect(element, host).not.toBeNull();
    expect(
      check.filter((name) => element?.hasAttribute(name) === true),
      host,
    ).toEqual([]);
  });

  it('still renders the data attributes of the option, and the native attribute of a native host stays', async () => {
    await render('<textarea cckTextarea aria-label="x" size="lg" resize="both"></textarea>', {
      imports: [...CckTextareaImports, CckTextareaTheme],
      providers,
    });
    const textarea = document.querySelector('textarea');
    expect(textarea?.getAttribute('data-size')).toBe('lg');
    expect(textarea?.getAttribute('data-resize')).toBe('both');
  });
});
