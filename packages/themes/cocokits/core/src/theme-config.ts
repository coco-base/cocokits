import { defineThemeConfig, type ThemeConfig } from '@cocokits/shared';
import { type AccordionOptions, accordionOptions } from './accordion-config';
import { type AlertOptions, alertOptions } from './alert-config';
import { type AutocompleteOptions, autocompleteOptions } from './autocomplete-config';
import { type BadgeOptions, badgeOptions } from './badge-config';
import { type ButtonOptions, buttonOptions } from './button-config';
import { type CalendarOptions, calendarOptions } from './calendar-config';
import { type CheckboxOptions, checkboxOptions } from './checkbox-config';
import { type ChipListOptions, type ChipOptions, chipListOptions, chipOptions } from './chip-config';
import { type DateFieldOptions, dateFieldOptions } from './date-field-config';
import { type DatePickerOptions, datePickerOptions } from './date-picker-config';
import { type CollapsibleOptions, collapsibleOptions } from './collapsible-config';
import { type ComponentGroupsConfig, componentGroups } from './component-groups-config';
import { type DialogOptions, dialogOptions } from './dialog-config';
import { type DividerOptions, dividerOptions } from './divider-config';
import { type FormFieldOptions, formFieldOptions } from './form-field-config';
import { type IconButtonOptions, iconButtonOptions } from './icon-button-config';
import { type InputOptions, inputOptions } from './input-config';
import { type MenuOptions, menuOptions } from './menu-config';
import { type NumberFieldOptions, numberFieldOptions } from './number-field-config';
import { type PaginatorOptions, paginatorOptions } from './paginator-config';
import { type ProgressOptions, progressOptions } from './progress-config';
import { type MessageDialogOptions, messageDialogOptions } from './message-dialog-config';
import { type RadioGroupOptions, type RadioOptions, radioGroupOptions, radioOptions } from './radio-config';
import { type SelectOptions, selectOptions } from './select-config';
import { type SliderOptions, sliderOptions } from './slider-config';
import { type SkeletonOptions, skeletonOptions } from './skeleton-config';
import { type SvgIconOptions, svgIconOptions } from './svg-icon-config';
import { type SwitchOptions, switchOptions } from './switch-config';
import { type TableOptions, tableOptions } from './table-config';
import { type TabsOptions, tabsOptions } from './tabs-config';
import { type TagOptions, tagOptions } from './tag-config';
import { type TextareaOptions, textareaOptions } from './textarea-config';
import { type TimeFieldOptions, timeFieldOptions } from './time-field-config';
import { type TimePickerOptions, timePickerOptions } from './time-picker-config';
import { type ToastOptions, toastOptions } from './toast-config';
import { type TooltipOptions, tooltipOptions } from './tooltip-config';
import { type TreeOptions, treeOptions } from './tree-config';
import { modeCollections } from './generated/token-modes';

/** The type of `cocokitsThemeConfig`; theme layers derive their option unions from it. */
export interface CocokitsThemeConfig extends ThemeConfig {
  readonly name: 'cocokits';
  readonly components: ComponentGroupsConfig & {
    readonly accordion: AccordionOptions;
    readonly alert: AlertOptions;
    readonly autocomplete: AutocompleteOptions;
    readonly badge: BadgeOptions;
    readonly dialog: DialogOptions;
    readonly divider: DividerOptions;
    readonly button: ButtonOptions;
    readonly calendar: CalendarOptions;
    readonly checkbox: CheckboxOptions;
    readonly chip: ChipOptions;
    readonly 'chip-list': ChipListOptions;
    readonly 'date-field': DateFieldOptions;
    readonly 'date-picker': DatePickerOptions;
    readonly 'time-field': TimeFieldOptions;
    readonly 'time-picker': TimePickerOptions;
    readonly collapsible: CollapsibleOptions;
    readonly 'form-field': FormFieldOptions;
    readonly 'icon-button': IconButtonOptions;
    readonly menu: MenuOptions;
    readonly 'message-dialog': MessageDialogOptions;
    readonly input: InputOptions;
    readonly 'number-field': NumberFieldOptions;
    readonly paginator: PaginatorOptions;
    readonly progress: ProgressOptions;
    readonly radio: RadioOptions;
    readonly 'radio-group': RadioGroupOptions;
    readonly select: SelectOptions;
    readonly slider: SliderOptions;
    readonly skeleton: SkeletonOptions;
    readonly switch: SwitchOptions;
    readonly 'svg-icon': SvgIconOptions;
    readonly table: TableOptions;
    readonly tabs: TabsOptions;
    readonly 'tab-nav': TabsOptions; // Link tabs: the Tabs options, the same look.
    readonly tag: TagOptions;
    readonly textarea: TextareaOptions;
    readonly toast: ToastOptions;
    readonly tooltip: TooltipOptions;
    readonly tree: TreeOptions;
  };
}

/** The options of the cocokits theme per component; each component's options are in its own `<name>-config.ts`. */
export const cocokitsThemeConfig: CocokitsThemeConfig = defineThemeConfig({
  name: 'cocokits',
  modeCollections,
  components: {
    ...componentGroups,
    accordion: accordionOptions,
    alert: alertOptions,
    autocomplete: autocompleteOptions,
    badge: badgeOptions,
    dialog: dialogOptions,
    divider: dividerOptions,
    button: buttonOptions,
    calendar: calendarOptions,
    checkbox: checkboxOptions,
    chip: chipOptions,
    'chip-list': chipListOptions,
    'date-field': dateFieldOptions,
    'date-picker': datePickerOptions,
    'time-field': timeFieldOptions,
    'time-picker': timePickerOptions,
    collapsible: collapsibleOptions,
    'form-field': formFieldOptions,
    'icon-button': iconButtonOptions,
    input: inputOptions,
    menu: menuOptions,
    'number-field': numberFieldOptions,
    'message-dialog': messageDialogOptions,
    paginator: paginatorOptions,
    progress: progressOptions,
    radio: radioOptions,
    'radio-group': radioGroupOptions,
    select: selectOptions,
    slider: sliderOptions,
    skeleton: skeletonOptions,
    switch: switchOptions,
    'svg-icon': svgIconOptions,
    table: tableOptions,
    tabs: tabsOptions,
    'tab-nav': tabsOptions,
    tag: tagOptions,
    textarea: textareaOptions,
    toast: toastOptions,
    tooltip: tooltipOptions,
    tree: treeOptions,
  },
});
