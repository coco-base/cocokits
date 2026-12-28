import { InjectionToken, type Signal } from '@angular/core';
import type {
  FieldSegment,
  SegmentProps,
  SegmentedFieldContext,
  SegmentedFieldKey,
} from '@cocokits/machines/date-field';

/**
 * What the hidden form input of a segmented field needs from its field.
 * @internal
 */
export interface SegmentedFieldHiddenProps {
  /** The `name` the form sends; the input is rendered only while it is not empty. */
  readonly name: string | undefined;
  /** The `id` of the form the input belongs to. */
  readonly form: string | undefined;
  /** The input carries `required`, so a native submit of an empty field is blocked. */
  readonly required: boolean | undefined;
  /** The input is disabled. */
  readonly disabled: boolean | undefined;
}

/**
 * What a segment element and the hidden input ask of the field that holds them. `CckSegmentedFieldBase` implements
 * it, and its subclass gives it with the `CCK_SEGMENTED_FIELD` provider.
 * @internal
 */
export interface SegmentedFieldHost {
  /** The engine context of the field. */
  _context(): SegmentedFieldContext;
  /** The attributes of one segment. */
  _segmentProps(segment: FieldSegment): SegmentProps;
  /** A `keydown` on a segment that does not belong to an input method. */
  _onSegmentKeyDown(event: KeyboardEvent, segment: FieldSegment): void;
  /** The user typed or composed a text in a segment. */
  _onSegmentType(text: string, event: Event, segment: FieldSegment): void;
  /** A key that changes a segment, or a deletion by a keyboard that sends no key. */
  _onSegmentKey(key: SegmentedFieldKey, event: Event, segment: FieldSegment): void;
  /** A segment got focus. */
  _onSegmentFocus(segment: FieldSegment): void;
  /** The attributes of the hidden input. */
  readonly _hiddenProps: Signal<SegmentedFieldHiddenProps>;
  /** The browser blocked a submit because the hidden input is required and empty. */
  _onHiddenInvalid(event: Event): void;
}

/**
 * Names the field that holds a segment. A block that extends `CckSegmentedFieldBase` provides it with
 * `{ provide: CCK_SEGMENTED_FIELD, useExisting: <the block class> }`: a directive does not inherit providers.
 * @internal
 */
export const CCK_SEGMENTED_FIELD = new InjectionToken<SegmentedFieldHost>('CCK_SEGMENTED_FIELD');
