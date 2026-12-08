/**
 * The default icon of each icon-holding part: anatomy block, then part name, then the name of a base icon. A part
 * shows its own content first, then the icon its theme names in `components.<block>.icons`, then this default.
 */
export const defaultPartIcons: {
  readonly select: { readonly dropdownIcon: 'chevron-down'; readonly optionIndicator: 'check' };
  readonly accordion: { readonly indicator: 'chevron-down' };
  readonly checkbox: { readonly background: 'check' };
  readonly chip: { readonly remove: 'close'; readonly check: 'check' };
  readonly menu: { readonly itemIndicator: 'check' };
  readonly autocomplete: { readonly clear: 'close'; readonly optionIndicator: 'check' };
  readonly 'time-picker': { readonly triggerIcon: 'clock'; readonly optionIndicator: 'check' };
  readonly calendar: {
    readonly prevTrigger: 'chevron-left';
    readonly nextTrigger: 'chevron-right';
    readonly viewTriggerIcon: 'chevron-down';
  };
  readonly 'date-picker': { readonly triggerIcon: 'calendar' };
} = {
  select: { dropdownIcon: 'chevron-down', optionIndicator: 'check' },
  accordion: { indicator: 'chevron-down' },
  checkbox: { background: 'check' },
  chip: { remove: 'close', check: 'check' },
  menu: { itemIndicator: 'check' },
  autocomplete: { clear: 'close', optionIndicator: 'check' },
  'time-picker': { triggerIcon: 'clock', optionIndicator: 'check' },
  calendar: { prevTrigger: 'chevron-left', nextTrigger: 'chevron-right', viewTriggerIcon: 'chevron-down' },
  'date-picker': { triggerIcon: 'calendar' },
};
