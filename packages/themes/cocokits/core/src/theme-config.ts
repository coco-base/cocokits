import { defineThemeConfig, type ThemeConfig } from '@cocokits/shared';
import { type AccordionOptions, accordionOptions } from './accordion-config';
import { type AutocompleteOptions, autocompleteOptions } from './autocomplete-config';
import { type AvatarComponentsConfig, avatarComponents } from './avatar-config';
import { type BadgeOptions, badgeOptions } from './badge-config';
import { type ButtonOptions, buttonOptions } from './button-config';
import { type CalendarOptions, calendarOptions } from './calendar-config';
import { type CheckboxOptions, checkboxOptions } from './checkbox-config';
import { type ChipListOptions, type ChipOptions, chipListOptions, chipOptions } from './chip-config';
import { type DateFieldOptions, dateFieldOptions } from './date-field-config';
import { type DatePickerOptions, datePickerOptions } from './date-picker-config';
import { type DialogOptions, dialogOptions } from './dialog-config';
import { type DividerOptions, dividerOptions } from './divider-config';
import { type FormFieldOptions, formFieldOptions } from './form-field-config';
import { type IconButtonOptions, iconButtonOptions } from './icon-button-config';
import { type InputOptions, inputOptions } from './input-config';
import { type MenuOptions, menuOptions } from './menu-config';
import { type RadioGroupOptions, type RadioOptions, radioGroupOptions, radioOptions } from './radio-config';
import { type SelectOptions, selectOptions } from './select-config';
import { type SvgIconOptions, svgIconOptions } from './svg-icon-config';
import { type SwitchOptions, switchOptions } from './switch-config';
import { type TabsOptions, tabsOptions } from './tabs-config';
import { type TagOptions, tagOptions } from './tag-config';
import { type TextareaOptions, textareaOptions } from './textarea-config';
import { type TimeFieldOptions, timeFieldOptions } from './time-field-config';
import { type TimePickerOptions, timePickerOptions } from './time-picker-config';
import { type TooltipOptions, tooltipOptions } from './tooltip-config';
import { modeCollections } from './generated/token-modes';

/** A component the theme supports with no options of its own (the field or the box that holds it places it). */
type NoOptions = Record<string, never>;

/** The type of `cocokitsThemeConfig`; theme layers derive their option unions from it. */
export interface CocokitsThemeConfig extends ThemeConfig {
  readonly name: 'cocokits';
  readonly components: AvatarComponentsConfig & {
    readonly accordion: AccordionOptions;
    readonly autocomplete: AutocompleteOptions;
    readonly badge: BadgeOptions;
    readonly 'badge-container': NoOptions;
    readonly dialog: DialogOptions;
    readonly divider: DividerOptions;
    readonly button: ButtonOptions;
    readonly calendar: CalendarOptions;
    readonly checkbox: CheckboxOptions;
    readonly chip: ChipOptions;
    readonly 'checkbox-group': NoOptions;
    readonly 'chip-list': ChipListOptions;
    readonly 'date-field': DateFieldOptions;
    readonly 'date-picker': DatePickerOptions;
    readonly 'time-field': TimeFieldOptions;
    readonly 'time-picker': TimePickerOptions;
    readonly 'field-error': NoOptions;
    readonly 'form-field': FormFieldOptions;
    readonly hint: NoOptions;
    readonly 'icon-button': IconButtonOptions;
    readonly menu: MenuOptions;
    readonly input: InputOptions;
    readonly label: NoOptions;
    readonly leading: NoOptions;
    readonly prefix: NoOptions;
    readonly suffix: NoOptions;
    readonly popover: NoOptions;
    readonly radio: RadioOptions;
    readonly 'radio-group': RadioGroupOptions;
    readonly select: SelectOptions;
    readonly switch: SwitchOptions;
    readonly 'svg-icon': SvgIconOptions;
    readonly tabs: TabsOptions;
    /** Link tabs: the Tabs options, the same look. */
    readonly 'tab-nav': TabsOptions;
    readonly tag: TagOptions;
    readonly textarea: TextareaOptions;
    readonly tooltip: TooltipOptions;
    readonly trailing: NoOptions;
  };
}

/** The options of the cocokits theme per component; each component's options are in its own `<name>-config.ts`. */
export const cocokitsThemeConfig: CocokitsThemeConfig = defineThemeConfig({
  name: 'cocokits',
  modeCollections,
  components: {
    ...avatarComponents,
    accordion: accordionOptions,
    autocomplete: autocompleteOptions,
    badge: badgeOptions,
    'badge-container': {},
    dialog: dialogOptions,
    divider: dividerOptions,
    button: buttonOptions,
    calendar: calendarOptions,
    checkbox: checkboxOptions,
    chip: chipOptions,
    'checkbox-group': {},
    'chip-list': chipListOptions,
    'date-field': dateFieldOptions,
    'date-picker': datePickerOptions,
    'time-field': timeFieldOptions,
    'time-picker': timePickerOptions,
    'field-error': {},
    'form-field': formFieldOptions,
    hint: {},
    'icon-button': iconButtonOptions,
    input: inputOptions,
    menu: menuOptions,
    label: {},
    leading: {},
    prefix: {},
    suffix: {},
    popover: {},
    radio: radioOptions,
    'radio-group': radioGroupOptions,
    select: selectOptions,
    switch: switchOptions,
    'svg-icon': svgIconOptions,
    tabs: tabsOptions,
    'tab-nav': tabsOptions,
    tag: tagOptions,
    textarea: textareaOptions,
    tooltip: tooltipOptions,
    trailing: {},
  },
});
