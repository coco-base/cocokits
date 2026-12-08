/**
 * How far a task has come.
 *
 * @cckValue indeterminate - There is no value: the task is busy and its size is not known.
 * @cckValue progressing - There is a value below `max`.
 * @cckValue complete - The value has reached `max`.
 */
export type ProgressStatus = 'indeterminate' | 'progressing' | 'complete';

/** The config of a Progress (job 074). The instance, a provider or the app-wide provider may set it. */
export interface ProgressConfig {
  /** Number format of the value text, as `Intl.NumberFormat` options. */
  readonly format?: Intl.NumberFormatOptions | undefined;
}

/**
 * Writes the value text. It gets the value inside `min` and `max`, and `max`. The text is the Value part's text and
 * `aria-valuetext`.
 */
export type ProgressValueLabel = (value: number, max: number) => string;

/** A number, or a text that holds one. Anything that is not a finite number is a bad input. */
export type ProgressNumberInput = number | string | null | undefined;

/** The numbers every function of the entry reads. */
export interface ProgressRangeInput {
  /** The value. Leave it out, `null` or `undefined` for a task of unknown size (indeterminate). */
  readonly value?: ProgressNumberInput;
  /**
   * The smallest value.
   * @defaultValue 0
   */
  readonly min?: ProgressNumberInput;
  /**
   * The largest value.
   * @defaultValue 100
   */
  readonly max?: ProgressNumberInput;
}

/** Inputs of `getProgressValueText`. */
export interface ProgressValueTextInput extends ProgressRangeInput {
  /** A BCP 47 tag, for example `en-US`. The adapter passes the locale of the config system. */
  readonly locale: string;
  /** Number format. With `style: 'percent'` it formats the fraction; any other style formats the value. */
  readonly format?: Intl.NumberFormatOptions | undefined;
  /** Writes the whole text; it wins over `format`. */
  readonly getValueLabel?: ProgressValueLabel | undefined;
}

/** Inputs of `getProgressProps`. */
export interface ProgressProps extends ProgressRangeInput {
  /** The stable id of the root, from the adapter's id generator. The label id is `<id>-label`. */
  readonly id: string;
  /** The text from `getProgressValueText`; the Value part shows it and `aria-valuetext` carries it. */
  readonly valueText?: string | undefined;
  /** The author's `aria-label`. */
  readonly ariaLabel?: string | undefined;
  /** The author's `aria-labelledby`. */
  readonly ariaLabelledby?: string | undefined;
}

/** The facts every part states. */
export interface ProgressStateAttrs {
  /** Present (`''`) when there is no value. */
  readonly 'data-indeterminate': '' | undefined;
  /** Present (`''`) when the value is `max`. */
  readonly 'data-complete': '' | undefined;
}

/** Props of the root part. */
export interface ProgressRootProps extends ProgressStateAttrs {
  /** The `cck-progress` block class. */
  readonly class: string;
  /** The root id. */
  readonly id: string;
  /** Always `progressbar`. */
  readonly role: 'progressbar';
  /** The lower end of the range. Always set. */
  readonly 'aria-valuemin': number;
  /** The upper end of the range. Always set. */
  readonly 'aria-valuemax': number;
  /** The value inside the range; absent when indeterminate. */
  readonly 'aria-valuenow': number | undefined;
  /** The value text; absent when indeterminate or empty. */
  readonly 'aria-valuetext': string | undefined;
  /** The author's `aria-label`; absent when empty. */
  readonly 'aria-label': string | undefined;
  /** The author's, else the label part's id unless the author gave `aria-label`. */
  readonly 'aria-labelledby': string | undefined;
  /** Holds `--progress-percent`; absent when indeterminate. */
  readonly style: { readonly '--progress-percent': string } | undefined;
}

/** Props of the track part. */
export interface ProgressTrackProps extends ProgressStateAttrs {
  /** The `cck-progress__track` class. */
  readonly class: string;
}

/** Props of the indicator part. */
export interface ProgressIndicatorProps extends ProgressStateAttrs {
  /** The `cck-progress__indicator` class. */
  readonly class: string;
}

/** Props of the label part. */
export interface ProgressLabelProps extends ProgressStateAttrs {
  /** The `cck-progress__label` class. */
  readonly class: string;
  /** `<root id>-label`, the target of the root's `aria-labelledby`. */
  readonly id: string;
}

/** Props of the value part. */
export interface ProgressValuePartProps extends ProgressStateAttrs {
  /** The `cck-progress__value` class. */
  readonly class: string;
  /** Always `true`: the text is already `aria-valuetext`. */
  readonly 'aria-hidden': 'true';
  /** The value text to show when the author gives no content; empty when there is none. */
  readonly text: string;
}

/** What `getProgressProps` returns. */
export interface ProgressParts {
  /** The root props. */
  readonly root: ProgressRootProps;
  /** The track props. */
  readonly track: ProgressTrackProps;
  /** The indicator props. */
  readonly indicator: ProgressIndicatorProps;
  /** The label props. */
  readonly label: ProgressLabelProps;
  /** The value part props. */
  readonly value: ProgressValuePartProps;
  /** The status the props follow. */
  readonly status: ProgressStatus;
  /** Development warnings for this input, each a full `CocoKits:` sentence; the adapter logs them once. */
  readonly warnings: readonly string[];
}
