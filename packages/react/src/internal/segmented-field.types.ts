import type { ComponentPropsWithRef, FocusEvent, HTMLAttributes, ReactNode, Ref, RefCallback } from 'react';
import type { FieldSegment } from '@cocokits/machines/date-field';
import type { ChangeDetails } from '@cocokits/shared';
import type { RenderProp } from './render-element';

export type { FieldSegment };

/**
 * Why the value of a Date field or a Time field changed.
 *
 * @cckValue user - The user typed into a segment or stepped it with a key.
 * @cckValue form-reset - The form of the field was reset.
 */
export type SegmentedFieldChangeReason = 'user' | 'form-reset';

/** What `onValueChange` receives besides the value: the `reason` and the `event` behind the change. */
export type SegmentedFieldChangeDetails = ChangeDetails<SegmentedFieldChangeReason>;

/**
 * The root props that the function form of `render` receives: the native props merged with the props of the field.
 * Pass all of them, `children` and `ref` included, to one element.
 */
export interface SegmentedFieldRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute: the facts of the field and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the field, the `ref` of the rendered element and the `ref` of the field itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/** The element that `ref` reaches, with the two methods of the field: `focus()` and `reset()`. */
export interface SegmentedFieldElement extends HTMLElement {
  /**
   * Moves the focus to the first editable segment.
   *
   * @example
   * ref.current?.focus();
   * @cckSemantic *.focus
   */
  focus(options?: FocusOptions): void;
  /**
   * Clears the touched, dirty and submitted facts of the field and shows the value again. The value does not change,
   * and `onValueChange` is not called.
   *
   * @example
   * ref.current?.reset();
   * @cckSemantic *.reset
   */
  reset(): void;
}

/** The attributes of the root that a field renders itself, so a consumer value can never replace them. */
type SegmentedFieldOmitted =
  | 'ref'
  | 'children'
  | 'color'
  | 'defaultValue'
  | 'id'
  | 'hidden'
  | 'role'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-describedby'
  | 'onFocus'
  | 'onBlur';

/**
 * Props that the Date field and the Time field share. Native `div` props pass through to the root, and `ref` reaches
 * it.
 */
export interface SegmentedFieldBaseProps extends Omit<ComponentPropsWithRef<'div'>, SegmentedFieldOmitted> {
  /**
   * The ref of the field. It reaches the root element, with the methods `focus()` and `reset()` added. When not
   * set, the field gives its element to nobody.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly ref?: Ref<SegmentedFieldElement> | Ref<HTMLDivElement> | undefined;
  /**
   * The segments, as a function of one segment. Return a `Segment` for each one, or your own markup around it. When
   * not set, the field renders one default segment for each.
   *
   * @example
   * <DateField.Root aria-label="Birthday">
   *   {(segment) => <DateField.Segment segment={segment} />}
   * </DateField.Root>
   * @cckSemantic none
   * @cckParity When not set, the root renders a default segment for each unit.
   */
  readonly children?: ((segment: FieldSegment) => ReactNode) | undefined;
  /**
   * The value: a `Date`, an ISO text, or `null` for an empty field. Setting it makes the field controlled.
   *
   * @remarks
   * If you do not update it after `onValueChange`, the old value stays. A half-filled field keeps the last value, or
   * holds `null` when it had none. Clearing every segment gives `null`. With `required`, a native submit is blocked
   * while the value is `null`.
   *
   * @cckSemantic *.value
   * @defaultValue null
   */
  readonly value?: Date | string | null | undefined;
  /**
   * The start value of a field that you do not control with `value`. A form reset restores it. When not set, the
   * field starts empty.
   *
   * @remarks `null` starts with an empty field.
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: Date | string | null | undefined;
  /**
   * Called after the user changes the value, and after a form reset that changes the value. It receives the new
   * value (a new `Date`, or `null`) and a details object with the `reason` and the `event`. It is never called when
   * you change `value` yourself.
   *
   * @example
   * const [day, setDay] = useState<Date | null>(null);
   * <DateField.Root aria-label="Birthday" value={day} onValueChange={(next) => setDay(next)} />
   * @cckSemantic *.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?: ((value: Date | null, details: SegmentedFieldChangeDetails) => void) | undefined;
  /**
   * The BCP 47 language tag, such as `'de-DE'`. It sets the order of the segments, the separators, the digits and
   * the calendar. When not set, the app-wide locale gives the tag.
   *
   * @cckSemantic *.locale
   */
  readonly locale?: string | undefined;
  /**
   * The `id` of the field. Inside a `FormField`, an `id` you write wins, and the `Label` follows it. When not set,
   * the field inside a `FormField` gets `<fieldId>-control`, and outside one a generated id.
   *
   * @cckSemantic *.id
   */
  readonly id?: string | undefined;
  /**
   * The `name` of the hidden form input. `FormData` then has the date as `YYYY-MM-DD` and the time as `HH:mm` or
   * `HH:mm:ss`, or an empty text for an empty field. When not set, the input has no name and the form does not send
   * the value.
   *
   * @defaultValue ''
   * @cckSemantic *.name
   */
  readonly name?: string | undefined;
  /**
   * The id of the form that owns the hidden input. When not set, the nearest form around the field owns it.
   *
   * @cckSemantic *.form
   */
  readonly form?: string | undefined;
  /**
   * Names the field when no `Label` does. Each segment is named by its unit and then by this text. When not set,
   * only `aria-labelledby` or the `Label` of the field names it.
   *
   * @cckSemantic *.ariaLabel
   */
  readonly 'aria-label'?: string | undefined;
  /**
   * The id of the element that names the field. When not set, only `aria-label` or the `Label` of the field names
   * it.
   *
   * @cckSemantic *.ariaLabelledBy
   */
  readonly 'aria-labelledby'?: string | undefined;
  /**
   * The ids of the elements that describe the field. Inside a `FormField`, the ids of its hints and then of its
   * errors follow them. When not set, only the field describes it.
   *
   * @cckSemantic *.ariaDescribedBy
   */
  readonly 'aria-describedby'?: string | undefined;
  /**
   * Whether the field is disabled. No segment takes focus and nothing can be typed. A disabled `fieldset` around
   * it, or a disabled `FormField`, also disables it.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the field is read-only. The user can focus a segment and move between segments, but nothing changes.
   *
   * @defaultValue false
   * @cckSemantic *.readOnly
   */
  readonly readOnly?: boolean | undefined;
  /**
   * Whether the field must have a value before the form can submit. The hidden input gets the native `required`,
   * and each segment gets `aria-required`.
   *
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid. The field shows it only after the user leaves it or tries to submit the form.
   * A value outside `min` and `max` also counts as invalid.
   *
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an async check of the value is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the user has left the field. A value you pass wins. When not set, the field sets it after focus first
   * leaves it, and not when focus moves between its segments.
   *
   * @remarks
   * Set it back to `false` when you reset the form from code: a half-typed value then goes.
   */
  readonly touched?: boolean | undefined;
  /**
   * Whether the user has changed the value. A value you pass wins. When not set, the field sets it after the first
   * change.
   */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user has tried to submit the form. A value you pass wins, so you can bind the submit state of a
   * form library.
   *
   * When not set, a `submit` event of the form sets it, also a canceled one, and a form reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * Whether the field is hidden. It sets the native `hidden`. When not set, the field shows.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly hidden?: boolean | undefined;
  /**
   * Called when focus enters the field from outside. It is not called when focus moves between the segments.
   *
   * @remarks
   * It is called once per visit, also when the browser window loses the focus in between.
   *
   * @example
   * <DateField.Root aria-label="Day" onFocus={(event) => console.log(event.type)} />
   * @cckSemantic none
   * @cckParity A native event of the element, called only when focus enters or leaves the whole field.
   */
  readonly onFocus?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  /**
   * Called when focus leaves the field. It is not called when focus moves between the segments.
   *
   * @remarks
   * It is called once per visit, and not when only the browser window loses the focus.
   *
   * @example
   * <DateField.Root aria-label="Day" onBlur={(event) => console.log(event.type)} />
   * @cckSemantic none
   * @cckParity A native event of the element, called only when focus enters or leaves the whole field.
   */
  readonly onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  /**
   * Replaces the root element. Pass an element, or a function of the root props that returns an element.
   *
   * When not set, the root is a `<div>`.
   *
   * @remarks
   * The segments stay. The element form keeps the `ref` of the element. The function form does not work from a
   * Server Component.
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<SegmentedFieldRenderProps, undefined> | undefined;
}

/**
 * Props that the `Segment` parts of both fields share. A segment is always a `<span>`: native `span` props pass
 * through and `ref` reaches it.
 */
export interface SegmentedFieldSegmentBaseProps extends Omit<
  ComponentPropsWithRef<'span'>,
  'color' | 'children' | 'id' | 'role'
> {
  /**
   * The segment to show: one entry of the function in `children` of the root.
   *
   * @cckSemantic none
   * @cckParity The segment this part shows, given by the function in `children` of the root.
   */
  readonly segment: FieldSegment;
}
