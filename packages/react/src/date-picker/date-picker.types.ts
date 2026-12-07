import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import type { RenderProp } from '../internal/render-element';
import type { FieldSegment, SegmentedFieldSegmentBaseProps } from '../internal/segmented-field.types';
import type { PopoverContentProps, PopoverTriggerProps } from '../popover/popover.types';
import type { DatePickerRenderProps } from './date-picker-root.types';

/**
 * Props of the `Field` part. Native `span` props pass through to the field, and `ref` reaches it.
 *
 * @cckPart field
 */
export interface DatePickerFieldProps extends Omit<
  ComponentPropsWithRef<'span'>,
  'color' | 'children' | 'id' | 'role'
> {
  /**
   * Which date the field holds: `'start'`, or `'end'` in a range picker.
   *
   * @defaultValue 'start'
   * @cckValue start - The field of the start date.
   * @cckValue end - The field of the end date, in a range picker.
   * @cckSemantic none
   * @cckParity The field of this date; a range picker has two.
   */
  readonly position?: 'start' | 'end' | undefined;
  /**
   * The segments, as a function of one segment. Return a `Segment` for each one, or your own markup around it. When
   * not set, the field renders one default segment for each.
   *
   * @example
   * <DatePicker.Field>{(segment) => <DatePicker.Segment segment={segment} />}</DatePicker.Field>
   * @cckSemantic date-picker.segments
   */
  readonly children?: ((segment: FieldSegment) => ReactNode) | undefined;
  /**
   * Replaces the field element. Pass an element, or a function of the merged props that returns an element. When not
   * set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<DatePickerRenderProps, undefined> | undefined;
}

/**
 * Props of the `Segment` part. Native `span` props pass through to the segment, and `ref` reaches it.
 *
 * @cckPart segment
 */
export type DatePickerSegmentProps = SegmentedFieldSegmentBaseProps;

/** Props that a part with an element and a `render` prop shares. */
interface DatePickerSpanProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * Replaces the element. Pass an element, or a function of the merged props that returns an element. When not set,
   * the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<DatePickerRenderProps, undefined> | undefined;
}

/**
 * Props of the `Separator` part: the text between the two fields of a range picker. Its children replace the
 * default text.
 *
 * @cckPart separator
 */
export interface DatePickerSeparatorProps extends DatePickerSpanProps {
  /**
   * The text between the two fields. When not set, it is an en dash.
   *
   * @example
   * <DateRangePicker.Separator>to</DateRangePicker.Separator>
   * @cckSemantic date-picker.separator
   */
  readonly children?: ReactNode | undefined;
}

/**
 * Props of the `Trigger` part: the button that opens the popup. It takes the props of `Popover.Trigger`.
 *
 * @cckPart trigger
 */
export type DatePickerTriggerProps = PopoverTriggerProps;

/**
 * Props of the `TriggerIcon` part: the icon in the trigger. Content you give it replaces the icon.
 *
 * @cckPart triggerIcon
 */
export interface DatePickerTriggerIconProps extends DatePickerSpanProps {
  /**
   * The icon. When not set, the part draws the icon of the theme.
   *
   * @example
   * <DatePicker.TriggerIcon>v</DatePicker.TriggerIcon>
   * @cckSemantic date-picker.triggerIcon
   */
  readonly children?: ReactNode | undefined;
}

/**
 * Props of the `Content` part: the popup. It takes the props of `Popover.Content`; the children replace the
 * `Calendar`.
 *
 * @cckPart content
 */
export type DatePickerContentProps = PopoverContentProps;

/** Props of the `Calendar` part: the calendar in the popup. Its children are the parts of the Calendar. */
export interface DatePickerCalendarProps {
  /**
   * The parts of the calendar, written as under a `Calendar.Root`. When not set, the calendar draws its default
   * layout.
   *
   * @example
   * <DatePicker.Calendar><Calendar.Grid /></DatePicker.Calendar>
   * @cckSemantic date-picker.calendarDefault
   */
  readonly children?: ReactNode | undefined;
}

/** A Date picker part: a function component with its `displayName`. */
export interface DatePickerPart<P> {
  (props: P): ReactElement | null;
  displayName: string;
}
