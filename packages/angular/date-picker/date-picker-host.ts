import { InjectionToken, type TemplateRef, type WritableSignal } from '@angular/core';
import type { SegmentedFieldEdge } from '@cocokits/machines/date-field';
import type { DatePickerPosition, DatePickerRootProps } from '@cocokits/machines/date-picker';
import type { FormFieldControlState } from '@cocokits/machines/form-field';

/** What the picker machine gives its root: the root props and the report to the form field. @internal */
export interface DatePickerParts {
  readonly root: DatePickerRootProps;
  readonly control: FormFieldControlState;
}

/**
 * What a field, the trigger icon template and the other parts of a picker ask of the picker that holds them. The
 * picker gives it with the `CCK_DATE_PICKER` provider.
 * @internal
 */
export interface DatePickerHost {
  /** The template the author wrote for the trigger icon, when there is one. */
  readonly _triggerIconTemplate: WritableSignal<TemplateRef<void> | null>;
  /** A field reported a new date (`null` once every segment of it is empty) after a user edit. */
  _onFieldValue(position: DatePickerPosition, date: Date | null, event: Event | null): void;
  /** A field's engine says focus stayed at its edge. */
  _onFieldEdge(position: DatePickerPosition, edge: SegmentedFieldEdge): void;
  /** Alt and Arrow Down on a segment: opens the popup when it can open. */
  _openFromField(event: KeyboardEvent): void;
}

/**
 * Names the picker that holds a field. A picker provides it with `{ provide: CCK_DATE_PICKER, useExisting: <class> }`:
 * a directive does not inherit providers.
 * @internal
 */
export const CCK_DATE_PICKER = new InjectionToken<DatePickerHost>('CCK_DATE_PICKER');
