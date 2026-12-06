import type { SegmentedFieldContext } from './segmented-field.types';

/**
 * The texts of a Date field. The name of a unit defaults to the locale's (`Intl.DisplayNames`), so a Persian field
 * reads in Persian with no setup.
 */
export interface DateFieldLabels {
  /** The name of the year segment, read by a screen reader. */
  readonly year: string;
  /** The name of the month segment. */
  readonly month: string;
  /** The name of the day segment. */
  readonly day: string;
  /** What an empty year segment shows. @defaultValue 'yyyy' */
  readonly yearPlaceholder: string;
  /** What an empty month segment shows. @defaultValue 'mm' */
  readonly monthPlaceholder: string;
  /** What an empty day segment shows. @defaultValue 'dd' */
  readonly dayPlaceholder: string;
  /** What a screen reader reads for an empty segment. @defaultValue 'Empty' */
  readonly empty: string;
}

/** The config of the Date field: the texts, merged one text at a time. */
export interface DateFieldConfig {
  /** The built-in texts. When not set, they come from the locale and the defaults. */
  readonly labels?: Partial<DateFieldLabels> | undefined;
}

/** Inputs of `getDateFieldContext`: a segmented field without its block. */
export type DateFieldProps = Omit<SegmentedFieldContext, 'anatomy' | 'units' | 'hourCycle' | 'labels'> & {
  /** The texts; a missing one comes from the locale or the defaults. */
  readonly labels?: Partial<DateFieldLabels> | undefined;
};
