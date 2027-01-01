import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import type { Time } from '@cocokits/cdk/date';
import type { ComponentLabels } from '@cocokits/shared';
import type {
  FieldSegment,
  SegmentProps,
  SegmentedFieldContext,
  SegmentedFieldFacts,
  SegmentedFieldRootProps,
  SegmentedFieldState,
} from '../date-field';
import type { FormFieldControlState, FormHiddenInputProps } from '../form-field';
import type { SelectItem, SelectListEvent, SelectOptionProps } from '../select';
import type { TimeFieldGranularity, TimeFieldProps } from '../time-field';

/**
 * Why the value changed.
 *
 * @cckValue user - The user typed a time.
 * @cckValue option - The user chose a time from the list.
 * @cckValue form-reset - The form was reset.
 */
export type TimePickerValueReason = 'user' | 'option' | 'form-reset';

/**
 * Why the open state changed.
 *
 * @cckValue trigger - The user pressed the trigger.
 * @cckValue escape - The user pressed Escape.
 * @cckValue outside-press - The user pressed outside the picker and the list.
 * @cckValue select - The user chose a time.
 * @cckValue blur - The list closed without a choice, as Tab does, or Enter with nothing highlighted.
 * @cckValue disabled - The control became disabled or read-only, or had nothing to show.
 */
export type TimePickerOpenReason = 'trigger' | 'escape' | 'outside-press' | 'select' | 'blur' | 'disabled';

/**
 * The step of a generated list: a number of minutes, or a text with a unit.
 *
 * @remarks
 * A text is a number with a unit in any letter case, and decimals are allowed. The units are `h`, `hour`, `hours`,
 * `m`, `min`, `minute`, `minutes`, `s`, `second` and `seconds`, as in `'15m'`, `'1.5 hours'`, `'90 min'` or `'30s'`.
 * A text with no unit is minutes. Anything else is "not set".
 */
export type TimePickerInterval = number | string;

/** One time of an author-given list. */
export interface TimePickerOption {
  /** The time. A `Date` gives its time of day; a text is `'HH:mm'` or `'HH:mm:ss'`. */
  readonly value: Date | string;
  /** The text of the option. */
  readonly label: string;
}

/**
 * Tells whether an option is disabled, from its time and its label. `value` is the option's time on the day of the
 * current value (today while it is empty), with zero in the units below the granularity. The result holds only
 * `disabled`.
 */
export type TimePickerOptionConfig = (option: { readonly value: Date; readonly label: string }) => {
  readonly disabled?: boolean | undefined;
};

/** The built-in texts of the Time picker. The texts of the segments belong to the Time field. */
export interface TimePickerLabels extends ComponentLabels {
  /** The accessible name of the trigger. */
  readonly trigger: string;
}

/** The config of the Time picker. */
export interface TimePickerConfig {
  /** The step of a generated list, when the instance sets none. @defaultValue 30 minutes */
  readonly interval?: TimePickerInterval | undefined;
  /** The built-in texts, merged one text at a time. When not set, the defaults apply. */
  readonly labels?: Partial<TimePickerLabels> | undefined;
  /** Tells whether an option is disabled; a function of the config replaces the one of the level below. When not set, no option is disabled. */
  readonly optionConfig?: TimePickerOptionConfig | undefined;
}

/** The side of the anchor the list sits on. */
export type TimePickerSide = OverlaySide;

/** How the list lines up along the anchor's edge. */
export type TimePickerAlign = OverlayAlign;

/** Where the highlight starts when the list opens. */
export type TimePickerInitialHighlight = 'selected' | 'first' | 'last';

/** A message for the development console, from the props: the adapter logs it once. */
export interface TimePickerDiagnostic {
  /** `error` for a wrong use, `warning` for a use that works but is probably not meant. */
  readonly level: 'error' | 'warning';
  /** The text, starting with `CocoKits:`. */
  readonly message: string;
}

/**
 * Inputs of `createTimePickerState`: the context of the segments of a Time field (without the anatomy, which this
 * block owns) and what the list needs.
 */
export type TimePickerProps = Omit<TimeFieldProps, 'labels'> & {
  /** The texts of the segments, from the `timeField` config. */
  readonly segmentLabels?: TimeFieldProps['labels'];
  /** The texts of the picker; a missing one is the default. */
  readonly labels?: Partial<TimePickerLabels> | undefined;
  /** The step of the generated list. A value that is not set (see {@link TimePickerInterval}) uses `fallbackInterval`. */
  readonly interval?: TimePickerInterval | undefined;
  /** The `interval` of the config; used when `interval` is not set, then 30 minutes. */
  readonly fallbackInterval?: TimePickerInterval | undefined;
  /** The times of the list. With it `interval`, `min` and `max` do not build the list. */
  readonly options?: readonly TimePickerOption[] | undefined;
  /** Tells whether an option is disabled. */
  readonly optionConfig?: TimePickerOptionConfig | undefined;
  /** The clock, read by the adapter: the day of a time chosen while the value is empty. */
  readonly today: Date;
  /** The resolved side, from the adapter's placement state. @defaultValue 'bottom' */
  readonly side?: TimePickerSide | undefined;
  /** The resolved alignment, from the adapter's placement state. @defaultValue 'start' */
  readonly align?: TimePickerAlign | undefined;
};

/** What the adapter tracks between renders. */
export interface TimePickerTracked {
  /** The state of the segments, from the engine. @defaultValue the state of an unedited field */
  readonly segments?: SegmentedFieldState | undefined;
  /** The open model. @defaultValue false */
  readonly open?: boolean | undefined;
  /** Whether the list is in the document: `open`, or closed with an exit animation still running. @defaultValue `open` */
  readonly mounted?: boolean | undefined;
  /** The key of the highlighted option (the active descendant). */
  readonly highlighted?: string | undefined;
}

/**
 * The state of a Time picker: the segments of the engine, the open model and the list. It holds the fields the list
 * slice of the Select reads (`id`, `items`, `highlighted`, `value`, `isItemEqual`). Build it with
 * `createTimePickerState`.
 */
export interface TimePickerState {
  /** The id of the picker: the author's, the control id of the Form field, else the generated one. */
  readonly id: string;
  /** The context of the segment engine, with the anatomy of this block and the units of a Time field. */
  readonly context: SegmentedFieldContext;
  /** The state of the segment engine; its value is the value of the picker. */
  readonly segments: SegmentedFieldState;
  /** The open model. */
  readonly open: boolean;
  /** Whether the list is in the document. */
  readonly mounted: boolean;
  /** The key of the highlighted option. */
  readonly highlighted?: string | undefined;
  /**
   * The options in the order shown. Empty while the list is neither open nor in the document (a closed picker builds
   * no list), and for an empty `options`.
   */
  readonly items: readonly SelectItem<Time>[];
  /** The options of the list, built on the first call and kept for this state; also while closed. */
  readonly listItems: () => readonly SelectItem<Time>[];
  /** The time of day of the value, `null` while it is empty. */
  readonly value: Time | null;
  /** Whether two times are the same in the units the granularity shows. */
  readonly isItemEqual: (a: Time, b: Time) => boolean;
  /** The smallest unit shown. */
  readonly granularity: TimeFieldGranularity;
  /** The texts of the picker. */
  readonly labels: TimePickerLabels;
  /** The clock, read by the adapter. */
  readonly today: Date;
  /** The resolved side. */
  readonly side?: TimePickerSide | undefined;
  /** The resolved alignment. */
  readonly align?: TimePickerAlign | undefined;
  /** What the development console should say about the props; the same for the same props. */
  readonly diagnostics: readonly TimePickerDiagnostic[];
}

/**
 * The events of the list and the trigger.
 *
 * @cckValue TRIGGER.CLICK - A press on the trigger: opens, or closes.
 * @cckValue TRIGGER.OPEN - A key opened the list.
 * @cckValue SEGMENT.OPEN - Alt+ArrowDown on a segment: opens and moves focus to the trigger.
 * @cckValue OPEN.SYNC - The open model was set from outside.
 * @cckValue VALUE.SYNC - The value changed (typed, stepped or written from outside).
 * @cckValue LIST.MOVE - A key moved the highlight.
 * @cckValue OPTION.POINTER_MOVE - The pointer moved over an option.
 * @cckValue OPTION.CLICK - An option was pressed.
 * @cckValue LIST.CHOOSE - A key chose the highlighted option.
 * @cckValue LIST.DISMISS - The list closes without a choice.
 */
export type TimePickerEvent =
  | { readonly type: 'TRIGGER.CLICK'; readonly event: Event }
  | { readonly type: 'TRIGGER.OPEN'; readonly initial: TimePickerInitialHighlight; readonly event: Event }
  | { readonly type: 'SEGMENT.OPEN'; readonly event: Event }
  | { readonly type: 'OPEN.SYNC'; readonly open: boolean }
  | { readonly type: 'VALUE.SYNC' }
  | { readonly type: 'LIST.MOVE'; readonly key: string; readonly event: Event }
  | SelectListEvent
  | { readonly type: 'LIST.CHOOSE'; readonly event: Event }
  | {
      readonly type: 'LIST.DISMISS';
      readonly reason: 'escape' | 'outside-press' | 'blur';
      readonly event: Event | null;
    };

/** What the adapter does after an event. A missing key means nothing to do. */
export interface TimePickerTransition {
  /** The open change to report (reason as given). */
  readonly open?: { readonly open: boolean; readonly reason: TimePickerOpenReason };
  /** The new highlighted key; `null` clears it. */
  readonly highlight?: string | null;
  /** Scroll the highlighted option into view at the nearest edge. */
  readonly reveal?: boolean;
  /** A new value to write: send `'VALUE.SET'` to the engine with the reason `'option'`. A new `Date`. */
  readonly value?: Date;
  /** The value after a choice, also when it did not change (an adapter that reports the choice itself). A new `Date`. */
  readonly chosen?: Date;
  /** Move DOM focus to the trigger. */
  readonly focus?: 'trigger';
}

/** The props of the picker root: the group of the segments, with the open state. */
export interface TimePickerRootProps extends SegmentedFieldRootProps {
  /** `open` or `closed`, always set. */
  readonly 'data-state': 'open' | 'closed';
}

/** The props of the field part, the parent of the segments. */
export interface TimePickerFieldProps {
  /** The class of the field part. */
  readonly class: string;
}

/** The props of the trigger: a `button` with the combobox role. Absent keys are `undefined`. */
export interface TimePickerTriggerProps {
  /** The class of the trigger part. */
  readonly class: string;
  /** The trigger id: the id of the picker and `-trigger`. */
  readonly id: string;
  /** Always `'button'`. */
  readonly type: 'button';
  /** Always `'combobox'`. */
  readonly role: 'combobox';
  /** Always `'listbox'`. */
  readonly 'aria-haspopup': 'listbox';
  /** The open state, always rendered. */
  readonly 'aria-expanded': 'true' | 'false';
  /** The list id, only while the list is in the document. */
  readonly 'aria-controls'?: string | undefined;
  /** The highlighted option's id, only while open. */
  readonly 'aria-activedescendant'?: string | undefined;
  /** The name of the trigger: its text, then the ids of the labels of the picker. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The name of the trigger. */
  readonly 'aria-label': string;
  /** Native `disabled`, while the picker is disabled or read only. */
  readonly disabled?: true | undefined;
  /** `open` or `closed`. */
  readonly 'data-state': 'open' | 'closed';
  /** Sends `TRIGGER.CLICK` unless a consumer handler vetoed the click. */
  readonly onClick: (event: Event) => void;
  /** Sends the event of a handled key and prevents its default. */
  readonly onKeyDown: (event: KeyboardEvent) => void;
  /** Prevents the click a Space key up would raise; the key down already acted. */
  readonly onKeyUp: (event: KeyboardEvent) => void;
}

/** The props of the decorative trigger icon. */
export interface TimePickerTriggerIconProps {
  /** The class of the part. */
  readonly class: string;
  /** Always `'true'`. */
  readonly 'aria-hidden': 'true';
}

/** The props of the list. Absent keys are `undefined`. */
export interface TimePickerContentProps {
  /** The class of the part. */
  readonly class: string;
  /** The list id. */
  readonly id: string;
  /** Always -1: focus stays outside the list, and a scroll box is no tab stop. */
  readonly tabindex: -1;
  /** Always `'listbox'`. */
  readonly role: 'listbox';
  /** The ids of the labels of the picker. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The `aria-label` of the picker. */
  readonly 'aria-label'?: string | undefined;
  /** `open` or `closed`. */
  readonly 'data-state': 'open' | 'closed';
  /** The resolved side. */
  readonly 'data-side': TimePickerSide;
  /** The resolved alignment. */
  readonly 'data-align': TimePickerAlign;
  /** Prevents the default, so a press in the list moves no focus. */
  readonly onMouseDown: (event: Event) => void;
}

/** The props of a part that only has a class. */
export interface TimePickerPartProps {
  /** The class of the part. */
  readonly class: string;
}

/** What `getTimePickerProps` returns. */
export interface TimePickerParts {
  /** The root props. */
  readonly root: TimePickerRootProps;
  /** The props of the field part. */
  readonly field: TimePickerFieldProps;
  /** The segments in reading order, from the engine. */
  readonly segments: readonly FieldSegment[];
  /** The props of one segment. */
  readonly segment: (segment: FieldSegment) => SegmentProps;
  /**
   * The key hook of the segments: pass it to the segment engine hook that runs before the engine acts. It returns
   * `true` for the keys of this block (Alt+ArrowDown, Escape while open), after sending the event and preventing the
   * default; the engine then gets no event.
   */
  readonly segmentKeyDown: (event: KeyboardEvent) => boolean;
  /** The trigger props. */
  readonly trigger: TimePickerTriggerProps;
  /** The decorative trigger icon props. */
  readonly triggerIcon: TimePickerTriggerIconProps;
  /** The list props. */
  readonly content: TimePickerContentProps;
  /** The props of one option. */
  readonly option: (item: SelectItem<Time>) => SelectOptionProps;
  /** The option content props. */
  readonly optionContent: TimePickerPartProps;
  /** The decorative selected mark props. */
  readonly optionIndicator: TimePickerTriggerIconProps;
  /** What the hidden native input carries. */
  readonly formInput: FormHiddenInputProps;
  /** The facts of the root. */
  readonly facts: SegmentedFieldFacts;
  /** Whether something names the picker. */
  readonly named: boolean;
  /** What the picker reports to its Form field. It is a group: the Label names it. */
  readonly control: FormFieldControlState & { readonly group: true };
}

/** One handled key of the trigger keymap. */
export interface TimePickerKeyBinding {
  /** `KeyboardEvent.key` values. */
  readonly keys: readonly string[];
  /** Whether the list is closed or open. */
  readonly when: 'closed' | 'open';
  /** `'yes'`: Alt must be held; `'no'`: it must not; `'either'`: it may be. */
  readonly alt: 'yes' | 'no' | 'either';
  /** What the key does. */
  readonly intent: 'open-selected' | 'open-first' | 'open-last' | 'move' | 'choose' | 'tab' | 'escape';
  /** The `key` text of the matching row of the meta keyboard table. */
  readonly row: string;
}
