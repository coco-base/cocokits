import { Component, ViewEncapsulation, computed, forwardRef, input } from '@angular/core';
import { CckAttrs, themeAttrs } from '@cocokits/angular-core';
import {
  dateFieldAnatomy,
  getDateFieldContext,
  getSegmentedFieldProps,
  type DateFieldLabels,
} from '@cocokits/machines/date-field';
import type { ReasonChangeEvent } from '@cocokits/shared';
import { injectDateFieldConfig } from './date-field-config';
import { CckFieldHiddenInput, CckFieldSegment } from './field-segment';
import { CckSegmentedFieldBase } from './segmented-field-base';
import { CCK_SEGMENTED_FIELD } from './segmented-field-host';

/**
 * Why the value of a Date field changed.
 * @cckValue 'user' - The user typed or stepped a segment.
 * @cckValue 'form-reset' - The form that holds the field was reset.
 */
export type DateFieldChangeReason = 'user' | 'form-reset';

/** The `reason` and the `event` of a change. The `valueChangeDetails` output sends them with the `value`. */
export type DateFieldChangeDetails = ReasonChangeEvent<DateFieldChangeReason> & {
  /** The new value: a new Date, or null when every segment was cleared. */
  readonly value: Date | null;
};

/**
 * A form control for typing a date one unit at a time. Year, month and day are segments that the user types into or steps with the arrow keys. The locale sets their order, the separators and the digits.
 *
 * Name it with the label of a form field, `aria-label` or `aria-labelledby`.
 *
 * The value is a native `Date`. The field changes only the date part and keeps the time; from `null` the time is 00:00. A half-filled field holds the last value, or `null` when it had none. Clearing every segment gives `null`. A value outside `min` and `max` is still accepted and makes the field invalid.
 *
 * The field works with Signal Forms. Through `ngNoCva` it also works with `formControlName`, `[formControl]` and `ngModel`. With a `name`, it makes one hidden native input that holds the date as `YYYY-MM-DD`. That input gives `FormData`, `required`, `form`, reset and a disabling `fieldset`.
 *
 * @example
 * <cck-date-field [(value)]="birthday" aria-label="Date of birth" />
 * <!-- In the class: readonly birthday = signal(new Date(2026, 11, 5)); -->
 * @cckPart root
 * @cckPart segment
 */
@Component({
  selector: 'cck-date-field',
  exportAs: 'cckDateField',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckFieldSegment, CckFieldHiddenInput],
  providers: [{ provide: CCK_SEGMENTED_FIELD, useExisting: forwardRef(() => CckDateField) }],
  host: {
    '[attr.labels]': 'null',
  },
  template: `
    @for (segment of segments(); track segment.id) {
      <span [cckFieldSegment]="segment" [cckAttrs]="theme().segment">{{ segment.text }}</span>
    }
    @for (entry of hiddenEntries(); track $index) {
      <input [cckFieldHiddenInput]="entry" />
    }
  `,
})
export class CckDateField extends CckSegmentedFieldBase {
  /**
   * The texts of the field: the name of each segment and what an empty segment shows. When not set, the config gives each text, then the locale or the defaults.
   * @example
   * <cck-date-field [labels]="{ yearPlaceholder: 'jjjj' }" aria-label="Datum" />
   * @cckSemantic date-field.labels
   */
  readonly labels = input<Partial<DateFieldLabels> | undefined>(undefined);

  private readonly config = injectDateFieldConfig(() => ({ labels: this.labels() }));
  protected readonly idPrefix = dateFieldAnatomy.classes.root;
  protected readonly theme = themeAttrs(dateFieldAnatomy);

  protected readonly context = computed(() =>
    getDateFieldContext({ ...this.contextProps(), labels: this.config().labels }),
  );
  protected readonly parts = computed(() => getSegmentedFieldProps(this.shownState(), this.context()));
}
