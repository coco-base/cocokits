import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import type { OverlayAlign } from '@cocokits/cdk/positioning';
import type { RenderProp } from '../internal/render-element';
import type { FieldSegment, SegmentedFieldSegmentBaseProps } from '../internal/segmented-field.types';
import type { PopoverContentProps, PopoverTriggerProps } from '../popover';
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
   * @cckSemantic none
   * @cckParity A function child that draws one segment; not in every framework.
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
   * @cckSemantic date-picker.default
   */
  readonly children?: ReactNode | undefined;
}

/**
 * Props of the `Trigger` part: the button that opens the popup. It takes the props of `Popover.Trigger`.
 *
 * @cckPart trigger
 */
export interface DatePickerTriggerProps extends PopoverTriggerProps {
  /**
   * The content of the button. When not set, it draws the `TriggerIcon`. The picker names the button, so content
   * with no text is enough.
   *
   * @example
   * <DatePicker.Trigger>
   *   <DatePicker.TriggerIcon />
   * </DatePicker.Trigger>
   * @cckSemantic date-picker.default
   */
  readonly children?: ReactNode | undefined;
}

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
export interface DatePickerContentProps extends PopoverContentProps {
  /**
   * The content of the popup. When not set, it draws the `Calendar`.
   *
   * @example
   * <DatePicker.Content>
   *   <DatePicker.Calendar />
   * </DatePicker.Content>
   * @cckSemantic date-picker.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The alignment of the content along the edge of the field box. It moves the popup, not its text. The content shifts to stay in view, and
   * `data-align` says where it is. When not set, it is `'start'`: the `align` of a Popover config does not apply.
   *
   * @defaultValue 'start'
   */
  readonly align?: OverlayAlign | undefined;
  /**
   * The gap in pixels between the box of the picker and the content. When not set, the content takes the
   * `--side-offset` value of the theme.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly sideOffset?: number | undefined;
  /**
   * How far, in pixels, the content moves along the edge of the box of the picker, away from the aligned edge. It has
   * no effect with `align="center"` and `align="stretch"`. When not set, the content is not moved.
   *
   * @defaultValue 0
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly alignOffset?: number | undefined;
}

/** Props of the `Calendar` part: the calendar in the popup. Its children are the parts of the Calendar. */
export interface DatePickerCalendarProps {
  /**
   * The parts of the calendar, written as under a `Calendar.Root`. When not set, the calendar draws its default
   * layout.
   *
   * @example
   * <DatePicker.Calendar><Calendar.Grid /></DatePicker.Calendar>
   * @cckSemantic date-picker.default
   */
  readonly children?: ReactNode | undefined;
}

/** A Date picker part: a function component with its `displayName`. */
export interface DatePickerPart<P> {
  (props: P): ReactElement | null;
  displayName: string;
}
