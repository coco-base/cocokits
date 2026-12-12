import type { NumberFormatOptions } from '@cocokits/cdk/i18n';
import type { FormFieldControlProps, FormFieldControlState } from '../form-field';

/**
 * The value of a Slider: a number for one thumb, or a pair `[start, end]` with `start <= end` for a range. The
 * shape of the value picks the mode.
 */
export type SliderValue = number | readonly [number, number];

/**
 * The place of a thumb: `0` is the single thumb or the start of a range, `1` is the end of a range.
 *
 * @cckValue 0 - The single thumb, or the start thumb of a range.
 * @cckValue 1 - The end thumb of a range.
 */
export type SliderThumbIndex = 0 | 1;

/**
 * Why the value changed.
 *
 * @cckValue user - The user moved a thumb with a pointer, a key or the native input.
 * @cckValue form-reset - The form was reset.
 */
export type SliderChangeReason = 'user' | 'form-reset';

/**
 * The direction of the track.
 *
 * @cckValue horizontal - Left to right: the lowest value is at the start of the inline axis.
 * @cckValue vertical - Bottom to top: the lowest value is at the bottom.
 */
export type SliderOrientation = 'horizontal' | 'vertical';

/** The built-in texts of a Slider. */
export type SliderLabels = Readonly<{
  /** The name of the start thumb of a range that has no name of its own. @defaultValue 'Minimum' */
  minimum: string;
  /** The name of the end thumb of a range that has no name of its own. @defaultValue 'Maximum' */
  maximum: string;
  /** The text of the Value part for a range, from the two formatted numbers. @defaultValue '20 – 80' for 20 and 80 */
  range: (start: string, end: string) => string;
}>;

/** The config of the Slider, key `slider` of the app-wide config. */
export interface SliderConfig {
  /** The built-in texts; a key you leave out keeps its default. */
  labels?: Partial<SliderLabels>;
}

/** A problem the machine found in the props. The adapter shows `message` in development only. */
export interface SliderIssue {
  /** `error` for a value or thumbs that do not fit; `warning` for a scale or number it repaired. */
  readonly level: 'warning' | 'error';
  /** What is wrong and how to fix it. */
  readonly message: string;
}

/** What the author may set on one thumb. Absent keys are not rendered. */
export interface SliderThumbAuthor {
  /** The author's `id` of the input. Only the first thumb takes the root `id`. */
  readonly id?: string | undefined;
  /** The author's `name` of the input; it wins over the root `name`. */
  readonly name?: string | undefined;
  /** The author's `aria-label` of the input. */
  readonly ariaLabel?: string | undefined;
  /** The author's `aria-labelledby` of the input. */
  readonly ariaLabelledBy?: string | undefined;
  /** The author's `aria-valuetext` of the input. It wins over the formatted text. */
  readonly ariaValueText?: string | undefined;
}

/** The pointer work in progress. The adapter keeps it between events and hands it back in the state. */
export interface SliderGesture {
  /** `pointer`: a press on the track; `native`: input events of the native input. */
  readonly kind: 'pointer' | 'native';
  /** The thumb that moves. */
  readonly thumb: SliderThumbIndex;
  /** The value when the gesture began; the commit fires only when the value ends up different. */
  readonly startValue: SliderValue;
  /** The pointer that owns the drag; absent for `native`. */
  readonly pointerId?: number | undefined;
}

/**
 * Inputs of `getSliderProps` and `transitionSlider`: the shared control props (see {@link FormFieldControlProps})
 * plus the value, the scale and the texts. A missing fact is `false`.
 */
export interface SliderProps extends Omit<FormFieldControlProps, 'filled'> {
  /**
   * The SSR-stable id of the Slider, from the adapter's id generator. The ids of the inputs derive from it where
   * the author gave none. The author's `id` is the `id` of {@link FormFieldControlProps}.
   */
  readonly baseId: string;
  /**
   * The value as the author gave it. It is normalised for display, see `normalizeSliderValue`. Anything else
   * than a number or a pair of numbers is repaired and reported in `issues`. `undefined`: one thumb at `min`.
   */
  readonly value?: SliderValue | undefined;
  /** The lowest value. @defaultValue 0 */
  readonly min?: number | undefined;
  /** The highest value. @defaultValue 100 */
  readonly max?: number | undefined;
  /** The distance between two allowed values. @defaultValue 1 */
  readonly step?: number | undefined;
  /** The step of the Page keys and of Shift with an arrow key. @defaultValue 10 times the step */
  readonly largeStep?: number | undefined;
  /** How many steps two thumbs keep between them; range only. @defaultValue 0 */
  readonly minStepsBetweenThumbs?: number | undefined;
  /** @defaultValue 'horizontal' */
  readonly orientation?: SliderOrientation | undefined;
  /** Options of `Intl.NumberFormat` for every shown number. Without them the plain number is shown. */
  readonly format?: NumberFormatOptions | undefined;
  /** The locale of the shown numbers. @defaultValue 'en-US' */
  readonly locale?: string | undefined;
  /** The built-in texts, merged by the adapter from its config levels; a key you leave out keeps its default. */
  readonly labels?: Partial<SliderLabels> | undefined;
  /** The author's `aria-label`: it names the group of a range, or the thumb of a single Slider. */
  readonly ariaLabel?: string | undefined;
  /** The author's `aria-labelledby`: it names the group of a range, or the thumb of a single Slider. */
  readonly ariaLabelledBy?: string | undefined;
  /** The `form` attribute of every input. */
  readonly form?: string | undefined;
  /** What the author set on each thumb, by place. */
  readonly thumbs?: readonly (SliderThumbAuthor | undefined)[] | undefined;
  /**
   * How many thumbs the author wrote. When it differs from what the value needs, `issues` holds an error that
   * names the fix. Leave it out when the adapter cannot count.
   */
  readonly thumbCount?: number | undefined;
  /** The gesture in progress, from the last transition; `undefined` or `null` when none. */
  readonly gesture?: SliderGesture | null | undefined;
}

/** The scale after the repairs: every number is finite and `min < max`, `step > 0`. */
export interface SliderScale {
  /** The lowest value. */
  readonly min: number;
  /** The highest value the author gave. */
  readonly max: number;
  /** The distance between two allowed values. */
  readonly step: number;
  /** The step of the Page keys and of Shift with an arrow key. */
  readonly largeStep: number;
  /** The distance two thumbs keep: `minStepsBetweenThumbs` times the step. */
  readonly gap: number;
  /** The decimals of `step` and `min`: every value is rounded to them. */
  readonly decimals: number;
  /** The last grid point at or below `max`: the highest allowed value. */
  readonly last: number;
  /** What was repaired. */
  readonly issues: readonly SliderIssue[];
}

/** The lowest and highest value one thumb may take now. */
export interface SliderLimits {
  /** The lowest value. */
  readonly min: number;
  /** The highest value. */
  readonly max: number;
}

/** The track as the adapter measured it along the slider axis. */
export interface SliderTrackBox {
  /** The coordinate of the start of the track: `left` (horizontal) or `top` (vertical). */
  readonly start: number;
  /** The length of the track: `width` (horizontal) or `height` (vertical). */
  readonly size: number;
}

/** A key as the keyboard handler reads it. */
export interface SliderKeyInput {
  /** `KeyboardEvent.key`. */
  readonly key: string;
  /** Shift is down. */
  readonly shiftKey?: boolean | undefined;
  /** Ctrl is down. */
  readonly ctrlKey?: boolean | undefined;
  /** Alt is down. */
  readonly altKey?: boolean | undefined;
  /** Meta is down. */
  readonly metaKey?: boolean | undefined;
  /** An IME composition is in progress. */
  readonly isComposing?: boolean | undefined;
}

/** One handled key row. The meta keyboard table has one row per `row`. */
export interface SliderKeyBinding {
  /** The `KeyboardEvent.key` values of the row. */
  readonly keys: readonly string[];
  /** The Shift state the row needs; absent: any. */
  readonly shift?: boolean | undefined;
  /** What the key does: move by a signed number of steps of a size, or jump to a limit. */
  readonly action:
    { readonly direction: 1 | -1; readonly size: 'step' | 'large' } | { readonly to: 'lowest' | 'highest' };
  /** The `key` text of the meta row. */
  readonly row: string;
}

/** The events the handlers of the parts send, and the adapter sends for the pointer. */
export type SliderEvent =
  | {
      readonly type: 'TRACK.POINTER_DOWN';
      /** The pointer coordinate along the axis: `clientX` (horizontal) or `clientY` (vertical). */
      readonly pointer: number;
      /** The track the adapter measured. */
      readonly track: SliderTrackBox;
      readonly pointerId: number;
      /** `PointerEvent.button`; touch and pen contact are `0`. */
      readonly button: number;
      /** The press landed on the native input itself. */
      readonly targetIsInput?: boolean | undefined;
      readonly event: Event | null;
    }
  | {
      readonly type: 'TRACK.POINTER_MOVE';
      readonly pointer: number;
      readonly track: SliderTrackBox;
      readonly pointerId: number;
      readonly event: Event | null;
    }
  | {
      /** The pointer was released or the browser cancelled it. */
      readonly type: 'TRACK.POINTER_UP';
      readonly pointerId: number;
      readonly event: Event | null;
    }
  | {
      readonly type: 'THUMB.KEY_DOWN';
      readonly thumb: SliderThumbIndex;
      readonly key: string;
      readonly shiftKey?: boolean | undefined;
      readonly event: Event | null;
    }
  | {
      /** A native `input` event: the browser moved the native thumb to `value`. */
      readonly type: 'INPUT.INPUT';
      readonly thumb: SliderThumbIndex;
      readonly value: number;
      readonly event: Event | null;
    }
  | {
      /** A native `change` event: the browser ended the change of the native thumb. */
      readonly type: 'INPUT.CHANGE';
      readonly thumb: SliderThumbIndex;
      readonly event: Event | null;
    }
  | {
      /** The adapter sets the value itself, for example a form reset. */
      readonly type: 'VALUE.SET';
      readonly value: SliderValue;
    };

/** What the adapter does after an event. A missing key means nothing to do. */
export interface SliderTransition {
  /** The new value, only when it differs from the value shown: emit a change with reason `user`. */
  readonly value?: SliderValue;
  /** The value to emit with the commit event: the gesture ended on a value different from where it began. */
  readonly commit?: SliderValue;
  /** The input to focus, without scrolling. */
  readonly focus?: SliderThumbIndex;
  /** The next gesture; `null` ends it, a missing key keeps it. */
  readonly gesture?: SliderGesture | null;
  /** Capture the pointer on the track until it is released. */
  readonly capture?: boolean;
  /** Write the shown value of the input of this thumb back to the native input: its own value was refused. */
  readonly writeBack?: SliderThumbIndex;
}

/** Props every part has. */
export interface SliderPartProps {
  /** The part's class from the anatomy. */
  readonly class: string;
}

/** The facts the track, range, thumb and value render. */
export interface SliderFactProps extends SliderPartProps {
  /** Always set. */
  readonly 'data-orientation': SliderOrientation;
  /** Present (empty) while disabled. */
  readonly 'data-disabled'?: '' | undefined;
}

/** Props of the root part: the facts of a form-field control, the orientation and the drag. */
export interface SliderRootProps extends SliderPartProps {
  /** Native `hidden` while hidden. */
  readonly hidden?: true | undefined;
  /** `'group'` with two thumbs, nothing with one. */
  readonly role?: 'group' | undefined;
  /** The author's name of the group (two thumbs). */
  readonly 'aria-label'?: string | undefined;
  /** The author's ids, else the id of the Label of the field (two thumbs). */
  readonly 'aria-labelledby'?: string | undefined;
  /** The ids of the hints and errors of the field, after the author's (two thumbs). */
  readonly 'aria-describedby'?: string | undefined;
  /** Always set. */
  readonly 'data-orientation': SliderOrientation;
  /** Present (empty) while a pointer drags. */
  readonly 'data-dragging'?: '' | undefined;
  /** Present (empty) while disabled. */
  readonly 'data-disabled'?: '' | undefined;
  /** Present (empty) while read-only. */
  readonly 'data-readonly'?: '' | undefined;
  /** Present (empty) while required. */
  readonly 'data-required'?: '' | undefined;
  /** Present (empty) while invalid, also before any error shows. */
  readonly 'data-invalid'?: '' | undefined;
  /** Present (empty) while a validator runs. */
  readonly 'data-pending'?: '' | undefined;
  /** Present (empty) after the user left the Slider. */
  readonly 'data-touched'?: '' | undefined;
  /** Present (empty) after the user edited the value. */
  readonly 'data-dirty'?: '' | undefined;
  /** Present (empty) after a submit of the form was attempted. */
  readonly 'data-submitted'?: '' | undefined;
  /** Present (empty) while a thumb input has focus. */
  readonly 'data-focused'?: '' | undefined;
}

/** Props of the track part. */
export type SliderTrackProps = SliderFactProps;

/** Props of the range part. */
export interface SliderRangeProps extends SliderFactProps {
  /** The two geometry variables, in percent of the track. */
  readonly style: {
    readonly '--slider-range-start': string;
    readonly '--slider-range-end': string;
  };
}

/** Props of a thumb part. */
export interface SliderThumbProps extends SliderFactProps {
  /** Present (empty) while this thumb is dragged. */
  readonly 'data-dragging'?: '' | undefined;
  /** `start` or `end`, only in a range. */
  readonly 'data-thumb'?: 'start' | 'end' | undefined;
  /** The geometry variable, in percent of the track. */
  readonly style: { readonly '--slider-thumb-position': string };
}

/** Props of the marks part: the container of the marks, hidden from assistive technology. */
export interface SliderMarksProps extends SliderFactProps {
  /** Always `'true'`: the slider already speaks its value. */
  readonly 'aria-hidden': 'true';
}

/** Props of one mark. */
export interface SliderMarkProps extends SliderFactProps {
  /** Present (empty) while the value of the mark lies in the filled range. */
  readonly 'data-in-range'?: '' | undefined;
  /** Native `hidden` while the value is outside the scale or not a finite number. */
  readonly hidden?: true | undefined;
  /** The geometry variable, in percent of the track. */
  readonly style: { readonly '--slider-mark-position': string };
}

/** Props of the native range input of one thumb. Absent keys are `undefined`. */
export interface SliderInputProps extends SliderPartProps {
  /** The author's id, the id of the field control, or one derived from the Slider id. */
  readonly id: string;
  /** Always `'range'`. */
  readonly type: 'range';
  /** The author's `name` of the thumb, else of the root. */
  readonly name?: string | undefined;
  /** The author's `form`. */
  readonly form?: string | undefined;
  /** The lowest value this thumb may take now: its neighbour limits it in a range. */
  readonly min: number;
  /** The highest value this thumb may take now. */
  readonly max: number;
  /** The scale step. */
  readonly step: number;
  /** The shown value of this thumb. */
  readonly value: number;
  /** Native `disabled`. */
  readonly disabled?: true | undefined;
  /** `'vertical'` only while vertical. */
  readonly 'aria-orientation'?: 'vertical' | undefined;
  /** `'true'` only while read-only. */
  readonly 'aria-readonly'?: 'true' | undefined;
  /** The author's text, else the formatted number while `format` is set. */
  readonly 'aria-valuetext'?: string | undefined;
  /** The author's name, else of the root (one thumb), else `labels.minimum` or `labels.maximum` (range). */
  readonly 'aria-label'?: string | undefined;
  /** The author's ids. */
  readonly 'aria-labelledby'?: string | undefined;
  /** `'true'` only while invalid and (touched or submitted). Never `'false'`. */
  readonly 'aria-invalid'?: 'true' | undefined;
  /** The author's ids, then the hint ids, then the error ids (one thumb). */
  readonly 'aria-describedby'?: string | undefined;
  /** Prevents the default of a handled key and sends `THUMB.KEY_DOWN`. */
  readonly onKeyDown: (event: KeyboardEvent) => void;
  /** Sends `INPUT.INPUT` with the number of the native input. */
  readonly onInput: (event: Event) => void;
  /** Sends `INPUT.CHANGE`. */
  readonly onChange: (event: Event) => void;
}

/** Props of the value part, a native `output`. */
export interface SliderValueProps extends SliderFactProps {
  /** The ids of the inputs it describes. */
  readonly for: string;
  /** Always `'off'`: the slider already speaks its value. */
  readonly 'aria-live': 'off';
}

/** What `getSliderProps` returns. */
export interface SliderParts {
  /** The root props. */
  readonly root: SliderRootProps;
  /** The track props. */
  readonly track: SliderTrackProps;
  /** The range props. */
  readonly range: SliderRangeProps;
  /** The props of the thumb of a place. */
  thumb(index: SliderThumbIndex): SliderThumbProps;
  /** The props of the native input of a place. */
  input(index: SliderThumbIndex): SliderInputProps;
  /** The marks part props. */
  readonly marks: SliderMarksProps;
  /** The props of the mark of a value (a grid point of the automatic marks, or the value of a written mark). */
  mark(value: number): SliderMarkProps;
  /** The value part props. */
  readonly value: SliderValueProps;
  /** The text of the value part: the formatted number, or `labels.range` for a range. */
  readonly valueText: string;
  /** The value as it is shown: normalised, with its thumbs. */
  readonly shown: SliderValue;
  /** The number of thumbs the value needs: `1` or `2`. */
  readonly count: 1 | 2;
  /** The ids of the inputs, in thumb order. */
  readonly inputIds: readonly string[];
  /** The problems found in the scale, the value and the thumbs. Show them in development only. */
  readonly issues: readonly SliderIssue[];
  /**
   * What the Slider reports to its FormField: the effective id of the first input (a single thumb) and the
   * facts; a range is a `group`, so the Label names it through `aria-labelledby`.
   */
  readonly control: FormFieldControlState;
}
