import type { ComponentPropsWithRef, ReactElement, ReactNode, Ref } from 'react';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import type { FieldSegment, SegmentType } from '@cocokits/machines/date-field';
import type { TimeFieldGranularity } from '@cocokits/machines/time-field';
import type {
  TimePickerConfig,
  TimePickerInterval,
  TimePickerLabels,
  TimePickerOpenReason,
  TimePickerOption,
  TimePickerOptionConfig,
  TimePickerValueReason,
} from '@cocokits/machines/time-picker';
import type { ReasonChangeEvent } from '@cocokits/shared';
import type { CancelableChangeDetails } from '../internal/cancelable-change-details';
import type {
  SegmentedFieldBaseProps,
  SegmentedFieldElement,
  SegmentedFieldRenderProps,
} from '../internal/segmented-field.types';
import type { RenderProp } from '../internal/render-element';

export type {
  FieldSegment,
  SegmentType,
  TimeFieldGranularity,
  TimePickerConfig,
  TimePickerInterval,
  TimePickerLabels,
  TimePickerOpenReason,
  TimePickerOption,
  TimePickerOptionConfig,
};

/**
 * Why the value of a Time picker changed.
 *
 * @cckValue user - The user typed into a segment or stepped it with a key.
 * @cckValue option - The user chose a time from the list.
 * @cckValue form-reset - The form of the picker was reset.
 */
export type TimePickerChangeReason = TimePickerValueReason;

/** What `onValueChange` receives besides the value: the `reason` and the `event` behind the change. */
export type TimePickerChangeDetails = ReasonChangeEvent<TimePickerChangeReason>;

/** What `onOptionSelected` receives: the time that the user chose in the list. */
export interface TimePickerOptionSelectedDetails {
  /** The value after the choice: a new `Date`, on the day the value had. */
  readonly value: Date;
}

/**
 * What `onOpenChange` receives besides the new state: the `reason`, the `event` behind the change and `cancel()` to
 * refuse the change. A close with the reason `'blur'` cannot be refused.
 */
export type TimePickerOpenChangeDetails = CancelableChangeDetails<TimePickerOpenReason>;

/**
 * The root props that the function form of `render` receives: the native props merged with the props of the picker.
 * Pass all of them, `children` and `ref` included, to one element.
 */
export type TimePickerRenderProps = SegmentedFieldRenderProps;

/** The element that `ref` reaches, with the two methods of the picker: `focus()` and `reset()`. */
export type TimePickerElement = SegmentedFieldElement;

/** What a part's `render` prop receives: the merged props of the part. */
export type TimePickerPartRender = RenderProp<TimePickerRenderProps, undefined>;

/**
 * Props of the {@link TimePicker.Root}. Native `div` props pass through to the root, and `ref` reaches it. Name the
 * picker with a `Label` inside a `FormField`, or with `aria-label` or `aria-labelledby`.
 *
 * @cckPart root
 */
export interface TimePickerRootProps extends Omit<SegmentedFieldBaseProps, 'children' | 'onValueChange' | 'ref'> {
  /**
   * The parts of the picker. When not set, the root draws the field, the trigger and the list.
   *
   * @example
   * <TimePicker.Root aria-label="Start">
   *   <TimePicker.Field />
   *   <TimePicker.Trigger><TimePicker.TriggerIcon /></TimePicker.Trigger>
   *   <TimePicker.Content />
   * </TimePicker.Root>
   * @cckSemantic time-picker.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The ref of the picker. It reaches the root element, with the methods `focus()` and `reset()` added.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly ref?: Ref<TimePickerElement> | Ref<HTMLDivElement> | undefined;
  /**
   * Called after the user changes the value, and after a form reset that changes the value. It receives the new
   * value (a new `Date`, or `null`) and a details object with the `reason` (`'user'`, `'option'` or
   * `'form-reset'`) and the `event`. It is never called when you change `value` yourself.
   *
   * @example
   * <TimePicker.Root aria-label="Start" onValueChange={(next, { reason }) => reason === 'option' && save(next)} />
   * @cckSemantic *.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?: ((value: Date | null, details: TimePickerChangeDetails) => void) | undefined;
  /**
   * Called when the user chooses a time in the list with a click, Enter or Space. It also comes when the value already
   * has this time, and when the list stays open. It comes after `onValueChange` and `onOpenChange`.
   *
   * @remarks
   * Typing, a form reset, a write from your code and a close without a choice do not call it.
   *
   * @example
   * <TimePicker.Root aria-label="Start" onOptionSelected={({ value }) => book(value)} />
   * @cckSemantic time-picker.optionSelected
   */
  readonly onOptionSelected?: ((details: TimePickerOptionSelectedDetails) => void) | undefined;
  /**
   * Whether the list is open. Setting it makes the open state controlled. Setting it from code moves no focus.
   *
   * @remarks
   * A picker that is disabled, read-only or without an option never opens, and an open list closes and calls
   * `onOpenChange` with the reason `'disabled'`. It stays closed after that, also when you still pass `true`. The user
   * opens it again, or you pass `false` and then `true`. With a fixed `true`, the list also stays closed when its
   * options arrive after the first render.
   *
   * @cckSemantic time-picker.open
   * @defaultValue false
   */
  readonly open?: boolean | undefined;
  /**
   * Whether the list starts open, for a picker that you do not control with `open`.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   * @defaultValue false
   */
  readonly defaultOpen?: boolean | undefined;
  /**
   * Called after the user opens or closes the list. It is also called once when the picker becomes disabled or
   * read-only, or loses its last option, and closes the list. The reason is then `'disabled'` and the event is `null`.
   *
   * @remarks
   * It receives the new state and a details object with the `reason`, the `event` and `cancel()`. Call
   * `details.cancel()` to keep the list as it is. A close with the reason `'blur'` or `'disabled'` cannot be refused.
   * When you refuse the close after a choice (`'select'`), the value still changes and `onOptionSelected` is still
   * called. It is not called when you change `open` yourself, with one exception. When you set `open` to `true` while
   * the picker is disabled, read-only or without an option, it is answered with one `false`. The answer comes at the
   * latest when that state ends. An `open` of `true` in the first render of such a picker is not reported.
   *
   * @example
   * <TimePicker.Root
   *   aria-label="Start"
   *   onOpenChange={(open, details) => {
   *     if (!open && details.reason === 'select') details.cancel();
   *   }}
   * />
   * @cckSemantic time-picker.openChange
   */
  readonly onOpenChange?: ((open: boolean, details: TimePickerOpenChangeDetails) => void) | undefined;
  /**
   * The lowest time of day, as a `Date`, an ISO text or a text such as `'09:00'`. The list starts there. When not set,
   * the list starts at 00:00.
   *
   * @remarks
   * A typed time beyond it is kept, but the picker is invalid.
   *
   * @cckSemantic *.min
   */
  readonly min?: Date | string | undefined;
  /**
   * The highest time of day, as a `Date`, an ISO text or a text such as `'17:00'`. The list ends there. When not set,
   * the list ends at 23:59.
   *
   * @remarks
   * A typed time beyond it is kept, but the picker is invalid.
   *
   * @cckSemantic *.max
   */
  readonly max?: Date | string | undefined;
  /**
   * The step of the generated list, as a number of minutes or a text with a unit. When not set, the config gives it,
   * then 30 minutes.
   *
   * @remarks
   * A text is a number with a unit, such as `'15m'`, `'1.5 hours'`, `'90 min'` or `'30s'`; a text without a unit is
   * minutes. So `interval="30"` is 30 minutes, not 30 seconds. It is ignored while `options` is set.
   *
   * @example
   * <TimePicker.Root aria-label="Start" interval="15m" />
   * @cckSemantic time-picker.interval
   */
  readonly interval?: TimePickerInterval | undefined;
  /**
   * The times of the list, in the order you give. Each has a `value` (a `Date`, `'HH:mm'` or `'HH:mm:ss'`) and a
   * `label`. When not set, the list is generated from `min`, `max` and `interval`.
   *
   * @example
   * <TimePicker.Root aria-label="Slot" options={[{ value: '09:00', label: 'Morning' }]} />
   * @cckSemantic time-picker.options
   */
  readonly options?: readonly TimePickerOption[] | undefined;
  /**
   * A function that tells, for each option, whether it is disabled. It gets the time on the day of the value and the
   * label, and returns `{ disabled }`. When not set, the config decides.
   *
   * @example
   * <TimePicker.Root aria-label="Start" optionConfig={({ value }) => ({ disabled: value.getHours() === 12 })} />
   * @cckSemantic time-picker.optionConfig
   */
  readonly optionConfig?: TimePickerOptionConfig | undefined;
  /**
   * The smallest unit the picker shows. When not set, the Time field config gives it, then `'minute'`.
   *
   * @example
   * <TimePicker.Root aria-label="Lap" granularity="second" />
   * @cckValue hour - The hour is the smallest unit.
   * @cckValue minute - Hour and minute show.
   * @cckValue second - Hour, minute and second show.
   * @cckSemantic time-picker.granularity
   * @defaultValue 'minute'
   */
  readonly granularity?: TimeFieldGranularity | undefined;
  /**
   * Whether the hours run from 1 to 12 with a day period (`12`) or from 0 to 23 (`24`). When not set, the Time field
   * config gives it, then the locale.
   *
   * @cckValue 12 - The hour runs 1 to 12 and a day period shows.
   * @cckValue 24 - The hour runs 0 to 23.
   * @cckSemantic time-picker.hourCycle
   */
  readonly hourCycle?: 12 | 24 | undefined;
  /**
   * The texts of the picker. A text you leave out keeps its default: `trigger` is `'Choose time'`.
   *
   * @example
   * <TimePicker.Root aria-label="Start" labels={{ trigger: 'Zeit wählen' }} />
   * @cckSemantic time-picker.labels
   * @defaultValue { trigger: 'Choose time' }
   */
  readonly labels?: Partial<TimePickerLabels> | undefined;
}

/**
 * Props of the {@link TimePicker.Field}: native `span` props. Its children, if any, replace the segments.
 *
 * @cckPart field
 */
export interface TimePickerFieldProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * Replaces the segments. When not set, the field draws one segment for each unit of the time.
   *
   * @example
   * <TimePicker.Field>Time</TimePicker.Field>
   * @cckSemantic time-picker.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the field element. Pass an element, or a function of the merged props that returns an element. When not set, the field is a `<span>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: TimePickerPartRender | undefined;
}

/**
 * Props of the {@link TimePicker.Trigger}: native `button` props. Its children, if any, replace the icon.
 *
 * @cckPart trigger
 */
export interface TimePickerTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'color'> {
  /**
   * Whether the rendered element is a native `<button>`. Set it to `false` when `render` gives another element. That
   * element then gets no `type` and no `disabled`: it has `tabindex="0"`, or `tabindex="-1"` and `aria-disabled="true"`
   * while the picker is disabled or read only.
   *
   * In development, a tag that does not match logs an error.
   *
   * @cckSemantic none
   * @cckParity Tells the part what element `render` produces.
   * @defaultValue true
   */
  readonly nativeButton?: boolean | undefined;
  /**
   * The content of the trigger. When not set, it holds a `TimePicker.TriggerIcon`.
   *
   * @example
   * <TimePicker.Trigger>Choose</TimePicker.Trigger>
   * @cckSemantic time-picker.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the trigger element. Pass an element, or a function of the merged props that returns an element. The
   * function must pass all props on, `ref` included, to one element.
   *
   * An element that is not a `<button>` also needs `nativeButton={false}`. When not set, the trigger is a `<button>`.
   *
   * @example
   * <TimePicker.Trigger nativeButton={false} render={(props) => <div {...props} />} />
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: TimePickerPartRender | undefined;
}

/**
 * Props of the {@link TimePicker.TriggerIcon}: native `span` props. Its children, if any, replace the icon.
 *
 * @cckPart triggerIcon
 */
export interface TimePickerTriggerIconProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * The icon to draw. When not set, the icon the theme names in `components.time-picker.icons` shows, else `clock`.
   *
   * @example
   * <TimePicker.TriggerIcon><SvgIcon iconName="calendar" /></TimePicker.TriggerIcon>
   * @cckSemantic time-picker.triggerIcon
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the icon element. Pass an element, or a function of the merged props that returns an element. When not set, the icon is a `<span>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: TimePickerPartRender | undefined;
}

/**
 * Props of the {@link TimePicker.Content}: native `div` props. Its children, if any, replace the options.
 *
 * @cckPart content
 */
export interface TimePickerContentProps extends Omit<ComponentPropsWithRef<'div'>, 'color'> {
  /**
   * Replaces the options. When not set, the list draws one option for each time.
   *
   * @example
   * <TimePicker.Content>No times today</TimePicker.Content>
   * @cckSemantic time-picker.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The side of the field box where the list prefers to open. It opens on the other side when there is no room, or below or above when `left` and `right` have none.
   *
   * @cckSemantic time-picker.content.side
   * @defaultValue 'bottom'
   */
  readonly side?: OverlaySide | undefined;
  /**
   * How the list lines up with the edge of the field box. It moves the popup, not its text.
   *
   * @cckSemantic time-picker.content.align
   * @defaultValue 'start'
   */
  readonly align?: OverlayAlign | undefined;
  /**
   * Replaces the list element. Pass an element, or a function of the merged props that returns an element. When not set, the list is a `<div>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: TimePickerPartRender | undefined;
}

/** A Time picker part: a function component with its `displayName`. */
export interface TimePickerPart<P, R extends ReactElement | null = ReactElement> {
  (props: P): R;
  displayName: string;
}
