import type { SegmentedFieldContext } from '../date-field';

/**
 * The smallest unit a Time field shows.
 *
 * @cckValue hour - Only the hour.
 * @cckValue minute - Hour and minute. This is the default.
 * @cckValue second - Hour, minute and second.
 */
export type TimeFieldGranularity = 'hour' | 'minute' | 'second';

/**
 * The texts of a Time field. The name of a unit defaults to the locale's (`Intl.DisplayNames`), and an empty day
 * period shows the locale's AM text.
 */
export interface TimeFieldLabels {
  /** The name of the hour segment, read by a screen reader. */
  readonly hour: string;
  /** The name of the minute segment. */
  readonly minute: string;
  /** The name of the second segment. */
  readonly second: string;
  /** The name of the day period segment. */
  readonly dayPeriod: string;
  /** What an empty hour segment shows. @defaultValue '––' */
  readonly hourPlaceholder: string;
  /** What an empty minute segment shows. @defaultValue '––' */
  readonly minutePlaceholder: string;
  /** What an empty second segment shows. @defaultValue '––' */
  readonly secondPlaceholder: string;
  /** What an empty day period segment shows. @defaultValue the locale's AM text */
  readonly dayPeriodPlaceholder: string;
  /** What a screen reader reads for an empty segment. @defaultValue 'Empty' */
  readonly empty: string;
}

/** The config of the Time field. */
export interface TimeFieldConfig {
  /**
   * The hour cycle. When not set, it is the locale's.
   *
   * @cckValue 12 - The hour runs 1 to 12 and a day period shows.
   * @cckValue 24 - The hour runs 0 to 23.
   */
  readonly hourCycle?: 12 | 24 | undefined;
  /** The smallest unit shown. @defaultValue 'minute' */
  readonly granularity?: TimeFieldGranularity | undefined;
  /** The built-in texts, merged one text at a time. When not set, they come from the locale and the defaults. */
  readonly labels?: Partial<TimeFieldLabels> | undefined;
}

/** Inputs of `getTimeFieldContext`: a segmented field without its block. */
export type TimeFieldProps = Omit<SegmentedFieldContext, 'anatomy' | 'units' | 'labels'> & {
  /** The smallest unit shown. @defaultValue 'minute' */
  readonly granularity?: TimeFieldGranularity | undefined;
  /** The texts; a missing one comes from the locale or the defaults. */
  readonly labels?: Partial<TimeFieldLabels> | undefined;
};
