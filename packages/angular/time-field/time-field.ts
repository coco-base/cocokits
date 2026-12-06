import { Component, ViewEncapsulation, computed, forwardRef, input } from '@angular/core';
import { CckAttrs, themeAttrs } from '@cocokits/angular-core';
import {
  CCK_SEGMENTED_FIELD,
  CckFieldHiddenInput,
  CckFieldSegment,
  CckSegmentedFieldBase,
} from '@cocokits/angular/date-field';
import { getSegmentedFieldProps } from '@cocokits/machines/date-field';
import {
  getTimeFieldContext,
  timeFieldAnatomy,
  type TimeFieldGranularity,
  type TimeFieldLabels,
} from '@cocokits/machines/time-field';
import type { ChangeDetails } from '@cocokits/shared';
import { injectTimeFieldConfig } from './time-field-config';

/**
 * Why the value of a Time field changed.
 * @cckValue 'user' - The user typed or stepped a segment.
 * @cckValue 'form-reset' - The form that holds the field was reset.
 */
export type TimeFieldChangeReason = 'user' | 'form-reset';

/** The `reason` and the `event` of a change. The `valueChangeDetails` output sends them with the `value`. */
export type TimeFieldChangeDetails = ChangeDetails<TimeFieldChangeReason> & {
  /** The new value: a new `Date`, or `null` when every segment was cleared. */
  readonly value: Date | null;
};

/**
 * A form control for typing a time one unit at a time: hour, minute, optionally second, and AM or PM in a 12-hour cycle are segments that the user types into or steps with the arrow keys. The order, the separators and the digits follow the locale. Name it with the label of a form field, `aria-label` or `aria-labelledby`.
 *
 * The value is a native `Date`. The field changes only the time part of the value and keeps its date; from `null` the date is today. Seconds the field does not show keep their value. A half-filled field holds the last value, or `null` when it had none. Clearing every segment gives `null`. A value outside `min` and `max` is still accepted and makes the field invalid; `min` and `max` also take `'HH:mm'` or `'HH:mm:ss'`.
 *
 * The field works with Signal Forms. Through `ngNoCva` it also works with `formControlName`, `[formControl]` and `ngModel`. With a `name`, it makes one hidden native input that holds the time as `HH:mm` or `HH:mm:ss`, so `FormData`, `required`, `form`, reset and a disabling `fieldset` work.
 *
 * @example
 * <cck-time-field [(value)]="start" aria-label="Start time" />
 * <!-- In the class: readonly start = signal<Date | null>(null); -->
 * @cckPart root
 * @cckPart segment
 */
@Component({
  selector: 'cck-time-field',
  exportAs: 'cckTimeField',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckFieldSegment, CckFieldHiddenInput],
  providers: [{ provide: CCK_SEGMENTED_FIELD, useExisting: forwardRef(() => CckTimeField) }],
  host: {
    '[attr.labels]': 'null',
    '[attr.granularity]': 'null',
    '[attr.hourcycle]': 'null',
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
export class CckTimeField extends CckSegmentedFieldBase {
  /**
   * The smallest unit the field shows: `'hour'`, `'minute'` or `'second'`. When not set, the Time field config gives it, then `'minute'`.
   * @defaultValue 'minute'
   * @cckSemantic time-field.granularity
   */
  readonly granularity = input<TimeFieldGranularity | undefined>(undefined);

  /**
   * Whether the hour runs 1 to 12 with an AM or PM segment (`12`) or 0 to 23 (`24`). When not set, the Time field config gives it, then the locale.
   * @cckSemantic time-field.hourCycle
   */
  readonly hourCycle = input<12 | 24 | undefined>(undefined);

  /**
   * The texts of the field: the name of each segment and what an empty segment shows. A text you do not give comes from the config, then from the locale or the defaults.
   * @example
   * <cck-time-field [labels]="{ hourPlaceholder: 'hh' }" aria-label="Start" />
   * @cckSemantic time-field.labels
   */
  readonly labels = input<Partial<TimeFieldLabels> | undefined>(undefined);

  private readonly config = injectTimeFieldConfig(() => ({
    labels: this.labels(),
    hourCycle: this.hourCycle(),
    granularity: this.granularity(),
  }));
  protected readonly idPrefix = timeFieldAnatomy.classes.root;
  protected readonly theme = themeAttrs(timeFieldAnatomy);

  protected readonly context = computed(() =>
    getTimeFieldContext({
      ...this.contextProps(),
      labels: this.config().labels,
      granularity: this.config().granularity,
      hourCycle: this.config().hourCycle,
    }),
  );
  protected readonly parts = computed(() => getSegmentedFieldProps(this.segmentState(), this.context()));
}
