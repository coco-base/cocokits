/**
 * What a change handler receives besides the value: why the change happened and the event that
 * caused it.
 *
 * @typeParam Reason - The reasons of the component, for example `'user' | 'form-reset'`.
 */
export interface ReasonChangeEvent<Reason extends string = string> {
  /** Why the change happened; a closed union per component, for example `'user' | 'form-reset'`. */
  readonly reason: Reason;
  /** The event that caused the change, or `null` when none did. */
  readonly event: Event | null;
}

/**
 * {@link ReasonChangeEvent} that also carries the new value.
 *
 * @typeParam T - The type of the value, for example `boolean` for a checkbox.
 * @typeParam Reason - The reasons of the component, for example `'user' | 'form-reset'`.
 */
export interface ReasonValueChangeEvent<T, Reason extends string = string> extends ReasonChangeEvent<Reason> {
  /** The new value. */
  readonly value: T;
}

/**
 * A pick among options changed the value, for example in a select or a radio group.
 *
 * @typeParam V - The type of the value, for example `string | null`.
 * @typeParam Reason - The reasons of the component.
 */
export type SelectionChangeEvent<V, Reason extends string = string> = ReasonValueChangeEvent<V, Reason>;

/**
 * A control was turned on or off, for example a checkbox or a switch. The value is the new state.
 *
 * @typeParam Reason - The reasons of the component.
 */
export type CheckChangeEvent<Reason extends string = string> = ReasonValueChangeEvent<boolean, Reason>;

/**
 * The text of a control changed.
 *
 * @typeParam Reason - The reasons of the component.
 */
export type TextChangeEvent<Reason extends string = string> = ReasonValueChangeEvent<string, Reason>;

/**
 * The number of a control changed. An empty control has the value `null`.
 *
 * @typeParam Reason - The reasons of the component.
 */
export type NumberChangeEvent<Reason extends string = string> = ReasonValueChangeEvent<number | null, Reason>;

/**
 * The date of a control changed. An empty control has the value `null`.
 *
 * @typeParam Reason - The reasons of the component.
 */
export type DateChangeEvent<Reason extends string = string> = ReasonValueChangeEvent<Date | null, Reason>;

/**
 * The time of a control changed. An empty control has the value `null`.
 *
 * @typeParam Reason - The reasons of the component.
 */
export type TimeChangeEvent<Reason extends string = string> = ReasonValueChangeEvent<Date | null, Reason>;

/**
 * The value of a slider changed.
 *
 * @typeParam V - The type of the value: one number, or one number per thumb.
 * @typeParam Reason - The reasons of the component.
 */
export type RangeChangeEvent<V, Reason extends string = string> = ReasonValueChangeEvent<V, Reason>;

/**
 * The files of a file upload changed.
 *
 * @typeParam Reason - The reasons of the component.
 */
export type FilesChangeEvent<Reason extends string = string> = ReasonValueChangeEvent<readonly File[], Reason>;

/**
 * An overlay or a disclosure opened or closed. The value is `true` when it opened.
 *
 * @typeParam Reason - The reasons of the component.
 */
export type OpenChangeEvent<Reason extends string = string> = ReasonValueChangeEvent<boolean, Reason>;
