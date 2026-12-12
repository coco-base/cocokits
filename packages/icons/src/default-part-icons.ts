/**
 * The default icon of each icon-holding part: anatomy block, then part name, then the name of a base icon. A part
 * shows its own content first, then the icon its theme names in `components.<block>.icons`, then this default.
 */
export const defaultPartIcons: {
  readonly select: { readonly dropdownIcon: 'chevron-down'; readonly optionIndicator: 'check' };
  readonly accordion: { readonly indicator: 'chevron-down' };
  readonly collapsible: { readonly indicator: 'chevron-down' };
  readonly checkbox: { readonly background: 'check' };
  readonly chip: { readonly remove: 'close'; readonly check: 'check' };
  readonly menu: { readonly itemIndicator: 'check' };
  readonly 'time-picker': { readonly triggerIcon: 'clock'; readonly optionIndicator: 'check' };
  readonly paginator: {
    readonly first: 'chevrons-left';
    readonly previous: 'chevron-left';
    readonly next: 'chevron-right';
    readonly last: 'chevrons-right';
  };
  readonly tree: { readonly itemIndicator: 'chevron-down'; readonly itemCheckbox: 'check' };
  readonly calendar: {
    readonly prevTrigger: 'chevron-left';
    readonly nextTrigger: 'chevron-right';
    readonly viewTriggerIcon: 'chevron-down';
  };
  readonly 'date-picker': { readonly triggerIcon: 'calendar' };
  readonly table: { readonly sortIndicator: 'chevron-down'; readonly expandTrigger: 'chevron-down' };
  readonly 'number-field': { readonly increment: 'plus'; readonly decrement: 'minus' };
  readonly toast: { readonly close: 'close' };
  readonly breadcrumb: { readonly separator: 'chevron-right'; readonly ellipsis: 'more' };
  readonly autocomplete: { readonly clear: 'close'; readonly optionIndicator: 'check' };
} = {
  select: { dropdownIcon: 'chevron-down', optionIndicator: 'check' },
  accordion: { indicator: 'chevron-down' },
  collapsible: { indicator: 'chevron-down' },
  checkbox: { background: 'check' },
  chip: { remove: 'close', check: 'check' },
  menu: { itemIndicator: 'check' },
  paginator: { first: 'chevrons-left', previous: 'chevron-left', next: 'chevron-right', last: 'chevrons-right' },
  tree: { itemIndicator: 'chevron-down', itemCheckbox: 'check' },
  calendar: { prevTrigger: 'chevron-left', nextTrigger: 'chevron-right', viewTriggerIcon: 'chevron-down' },
  'date-picker': { triggerIcon: 'calendar' },
  table: { sortIndicator: 'chevron-down', expandTrigger: 'chevron-down' },
  'number-field': { increment: 'plus', decrement: 'minus' },
  toast: { close: 'close' },
  breadcrumb: { separator: 'chevron-right', ellipsis: 'more' },
  autocomplete: { clear: 'close', optionIndicator: 'check' },
  'time-picker': { triggerIcon: 'clock', optionIndicator: 'check' },
};
