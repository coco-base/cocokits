import type { Component } from 'vue';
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
import type { AsTag, PointerDownOutsideEvent } from '@cocokits/vue-core';
import type { SegmentedFieldBaseProps, SegmentedFieldEmits } from '../internal/segmented-field.types';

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
  TimePickerValueReason,
};

/**
 * A form control for a time of day: the segments of a Time field, a trigger button and a list of times. The root is
 * a `<div role="group">` that holds the field, the trigger and a hidden input for forms. The user types the time or
 * picks it from the list.
 *
 * @remarks
 * The list has a time every 30 minutes, or every `interval`, or the `options` you give. The value is a `Date`. It is
 * `null` until a first full time is entered, and again after every segment is cleared; a half-filled picker keeps its
 * last value. Typing or choosing changes only its time and keeps the date; from `null` the date is today. Bind it
 * with `v-model`, or set `defaultValue`. A choice arrives as `update:modelValue`, as typing does,
 * and then as `optionSelected`.
 *
 * The list opens with the trigger, or with Alt+ArrowDown on a segment. DOM focus stays where it is while the list is
 * open, and the highlighted option is named by `aria-activedescendant`. Bind it with `v-model:open`.
 *
 * With `name`, `FormData` has the time as `HH:mm`, or `HH:mm:ss` with `granularity="second"`, or an empty text. A
 * root with no content draws the field, the trigger and the list. The hour cycle, the granularity and the texts of
 * the segments come from the `timeField` config.
 *
 * Inside a FormField, the Label names the picker and the list lines up with its box. Outside one, give it
 * `aria-label` or `aria-labelledby`.
 *
 * @example
 * <TimePickerRoot aria-label="Start" default-value="2026-12-05T14:35" />
 * @example
 * <TimePickerRoot aria-label="Start" interval="15m">
 *   <TimePickerField />
 *   <TimePickerTrigger><TimePickerTriggerIcon /></TimePickerTrigger>
 *   <TimePickerContent />
 * </TimePickerRoot>
 *
 * @cckPart root
 */
export interface TimePickerRootProps extends SegmentedFieldBaseProps {
  /**
   * Whether the list is open, bound with `v-model:open`. When not set, the picker keeps its own state, which starts
   * as `defaultOpen`. Setting it from code moves no focus.
   *
   * @remarks
   * A picker that is disabled, read-only or without an option never opens, and an open list closes and emits `false`. It
   * stays closed after that, also when you still pass `true`. The user opens it again, or you pass `false` and then
   * `true`. With a fixed `true`, the list also stays closed when its options arrive after the first render.
   *
   * @cckSemantic time-picker.open
   * @cckParity Bound with `v-model:open`.
   * @defaultValue false
   */
  readonly open?: boolean | undefined;
  /**
   * Whether the list starts open, for a picker that you do not bind with `v-model:open`.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   * @defaultValue false
   */
  readonly defaultOpen?: boolean | undefined;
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
   * <TimePickerRoot aria-label="Start" interval="15m" />
   * @cckSemantic time-picker.interval
   */
  readonly interval?: TimePickerInterval | undefined;
  /**
   * The times of the list, in the order you give. Each has a `value` (a `Date`, `'HH:mm'` or `'HH:mm:ss'`) and a
   * `label`. When not set, the list is generated from `min`, `max` and `interval`.
   *
   * @example
   * <TimePickerRoot aria-label="Slot" :options="[{ value: '09:00', label: 'Morning' }]" />
   * @cckSemantic time-picker.options
   */
  readonly options?: readonly TimePickerOption[] | undefined;
  /**
   * A function that tells, for each option, whether it is disabled. It gets the time on the day of the value and the
   * label, and returns `{ disabled }`. When not set, the config decides.
   *
   * @example
   * <TimePickerRoot aria-label="Start" :option-config="({ value }) => ({ disabled: value.getHours() === 12 })" />
   * @cckSemantic time-picker.optionConfig
   */
  readonly optionConfig?: TimePickerOptionConfig | undefined;
  /**
   * The smallest unit the picker shows. When not set, the Time field config gives it, then `'minute'`.
   *
   * @example
   * <TimePickerRoot aria-label="Lap" granularity="second" />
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
   * <TimePickerRoot aria-label="Start" :labels="{ trigger: 'Zeit wählen' }" />
   * @cckSemantic time-picker.labels
   * @defaultValue { trigger: 'Choose time' }
   */
  readonly labels?: Partial<TimePickerLabels> | undefined;
}

/** What `optionSelected` sends: the time that the user chose in the list. */
export interface TimePickerOptionSelectedDetails {
  /** The value after the choice: a new `Date`, on the day the value had. */
  readonly value: Date;
}

/** The events of the TimePickerRoot. */
export interface TimePickerRootEmits extends SegmentedFieldEmits {
  /**
   * Emits when the user chooses a time in the list with a click, Enter or Space. It also comes when the value already
   * has this time, and when the list stays open. It comes after `update:modelValue` and `update:open`.
   *
   * @remarks
   * Typing, a form reset, a write from your code and a close without a choice do not emit it.
   *
   * @example
   * <TimePickerRoot aria-label="Start" @option-selected="({ value }) => book(value)" />
   * @cckSemantic time-picker.optionSelected
   */
  optionSelected: [details: TimePickerOptionSelectedDetails];
  /**
   * Emits the new open state for `v-model:open` after the user opens or closes the list. It also emits
   * `false` when the picker becomes disabled or read-only, or loses its last option, and closes the list.
   *
   * @remarks
   * It is not emitted when you change `open` yourself, with one exception. When you set `open` to `true` while the
   * picker is disabled, read-only or without an option, it is answered with one `false`. The answer comes at the latest
   * when that state ends. An `open` of `true` in the first render of such a picker is not reported.
   *
   * @example
   * <TimePickerRoot v-model:open="open" aria-label="Start" />
   * @cckSemantic time-picker.openChange
   * @cckParity The `update:open` event is the only open event; it carries the state only.
   */
  'update:open': [open: boolean];
}

/** The props every part shares: the element it renders. */
export interface TimePickerPartProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. When
   * not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The part that holds the segments of the time. It renders a `<span>` with one segment for each unit: the hour, the
 * minute, optionally the second, and a day period for a 12-hour clock. Each editable segment is a `spinbutton`.
 *
 * Without content it draws the segments itself; you cannot replace one segment. Its default slot replaces all of them.
 *
 * @example
 * <TimePickerField />
 * @cckPart field
 */
export type TimePickerFieldProps = TimePickerPartProps;

/**
 * The button that opens the list. It renders a `<button type="button">` with the role `combobox`. DOM focus stays on it
 * while the list is open.
 *
 * @remarks
 * It sets `aria-expanded`, `aria-haspopup="listbox"` and, while the list is in the document, `aria-controls`. The
 * highlighted option is its `aria-activedescendant`. Its name is the `trigger` text of `labels` and the name of the
 * picker. It is disabled while the picker is disabled or read only. Without content it holds a
 * `TimePickerTriggerIcon`.
 *
 * @example
 * <TimePickerTrigger><TimePickerTriggerIcon /></TimePickerTrigger>
 * @cckPart trigger
 */
export type TimePickerTriggerProps = TimePickerPartProps;

/**
 * The icon in the trigger. It renders a `<span aria-hidden="true">` that holds an icon drawn with `SvgIcon`: your
 * content, else the icon the theme names in `components.time-picker.icons`, else `clock`.
 *
 * @example
 * <TimePickerTriggerIcon />
 * @cckPart triggerIcon
 */
export type TimePickerTriggerIconProps = TimePickerPartProps;

/**
 * The list of times. It renders a `<div role="listbox">` in the overlay container, outside the parent of the picker.
 * It renders nothing while the list is closed and on the server.
 *
 * @remarks
 * It is named like the picker. It lines up with the box of the FormField around the picker, else with the picker, as
 * wide as it. It flips and shifts to stay in view and reports where it is as `data-side` and `data-align`. DOM focus
 * stays where it is, and the highlighted option is the `aria-activedescendant` of the trigger. Without content it
 * draws one option for each time of the generated list or of `options`.
 *
 * @example
 * <TimePickerContent side="bottom" align="start" />
 * @cckPart content
 */
export interface TimePickerContentProps extends TimePickerPartProps {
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
}

/**
 * The events of the `TimePickerContent`. Both can be refused: a listener that calls `preventDefault()` on its event
 * (or is written with `.prevent`) keeps the list open. A focus leave always closes the list, and so does a choice.
 */
export interface TimePickerContentEmits {
  /**
   * Emits when the user presses Escape with the list open, before it closes. The event is the keydown. Call
   * `preventDefault()` to keep the list open.
   *
   * @remarks
   * A list that Escape cannot close is harder to leave with the keyboard, so keep the refusal short.
   *
   * @example
   * <TimePickerContent @escape-key-down="(event) => saving && event.preventDefault()" />
   * @cckSemantic none
   * @cckParity The Content part emits it.
   */
  escapeKeyDown: [event: KeyboardEvent];
  /**
   * Emits when the user presses outside the picker and the list, before the list closes. The event is cancelable, and
   * `detail.originalEvent` is the press. Call `preventDefault()` to keep the list open.
   *
   * @remarks
   * A refused press with a mouse leaves the focus where it is. A refused touch moves it to the trigger.
   *
   * @example
   * <TimePickerContent @pointer-down-outside.prevent />
   * @cckSemantic none
   * @cckParity The Content part emits it.
   */
  pointerDownOutside: [event: PointerDownOutsideEvent];
}
