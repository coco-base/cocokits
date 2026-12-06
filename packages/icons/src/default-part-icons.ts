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
  readonly paginator: {
    readonly first: 'chevrons-left';
    readonly previous: 'chevron-left';
    readonly next: 'chevron-right';
    readonly last: 'chevrons-right';
  };
} = {
  select: { dropdownIcon: 'chevron-down', optionIndicator: 'check' },
  accordion: { indicator: 'chevron-down' },
  checkbox: { background: 'check' },
  chip: { remove: 'close', check: 'check' },
  menu: { itemIndicator: 'check' },
  paginator: { first: 'chevrons-left', previous: 'chevron-left', next: 'chevron-right', last: 'chevrons-right' },
};
