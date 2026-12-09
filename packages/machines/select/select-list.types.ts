import type { SelectEvent, SelectState } from './select.types';

/**
 * The fields of {@link SelectState} the option list reads: the options, the highlight, the value and how it is
 * compared and labelled, and the filter. A component with the same list (Autocomplete, Time picker) passes its own
 * state when it has these fields.
 */
export type SelectListState<T = string> = Pick<
  SelectState<T>,
  | 'id'
  | 'items'
  | 'highlighted'
  | 'value'
  | 'multiple'
  | 'isItemEqual'
  | 'itemToStringLabel'
  | 'canSelectNullableOptions'
  | 'filter'
  | 'query'
>;

/** The events the options of the list send. */
export type SelectListEvent = Extract<SelectEvent, { type: 'OPTION.CLICK' | 'OPTION.POINTER_MOVE' }>;

/** The classes of the list parts a component names for its own block. */
export interface SelectListClasses {
  /** The class of an option. */
  readonly option: string;
  /** The class of an option group. */
  readonly optionGroup: string;
}
