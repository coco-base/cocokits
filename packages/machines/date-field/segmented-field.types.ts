import type {
  FormFieldControlContext,
  FormFieldControlProps,
  FormFieldControlState,
  FormFieldRootProps,
  FormHiddenInputProps,
} from '../form-field';

/**
 * The units a segmented field edits.
 *
 * @cckValue year - The year of the locale's calendar.
 * @cckValue month - The month, as a number.
 * @cckValue day - The day of the month.
 * @cckValue hour - The hour, 0 to 23 or 1 to 12 with a day period.
 * @cckValue minute - The minute.
 * @cckValue second - The second.
 * @cckValue dayPeriod - AM or PM.
 */
export type EditableUnit = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'dayPeriod';

/**
 * The `data-type` of a segment: an {@link EditableUnit}, or `literal` for the fixed text between them.
 *
 * @cckValue year - The year of the locale's calendar.
 * @cckValue month - The month, as a number.
 * @cckValue day - The day of the month.
 * @cckValue hour - The hour, 0 to 23 or 1 to 12 with a day period.
 * @cckValue minute - The minute.
 * @cckValue second - The second.
 * @cckValue dayPeriod - AM or PM.
 * @cckValue literal - The fixed text between two units, such as a slash or a colon.
 */
export type SegmentType = EditableUnit | 'literal';

/** The part names a segmented field needs from its anatomy: the classes of the root and of a segment. */
export interface SegmentedFieldAnatomy {
  /** The class of each part. */
  readonly classes: { readonly root: string; readonly segment: string };
}

/**
 * The texts of a segmented field: the name of each unit, the text of an empty unit and the text a screen reader
 * reads for an empty one. A missing name comes from the locale; a missing placeholder from the defaults of the
 * block.
 */
export type SegmentedFieldLabels = Readonly<Partial<Record<EditableUnit, string>>> & {
  readonly [K in EditableUnit as `${K}Placeholder`]?: string;
} & { readonly empty?: string };

/** A limit of a field: a `Date`, an ISO text, or a time of day `'HH:mm'` or `'HH:mm:ss'`. */
export type SegmentedFieldBound = Date | string | null | undefined;

/**
 * What the caller gives the engine: the block (anatomy and units) and the facts of the field. The engine knows no
 * block.
 */
export interface SegmentedFieldContext extends Omit<FormFieldControlProps, 'filled'> {
  /** The anatomy of the block: the classes of the root and of a segment. */
  readonly anatomy: SegmentedFieldAnatomy;
  /** The units the field edits. Their order on screen is the locale's. */
  readonly units: readonly EditableUnit[];
  /** The BCP 47 tag; it sets the order, the separators, the digits and the calendar. */
  readonly locale: string;
  /** The texts; see {@link SegmentedFieldLabels}. */
  readonly labels?: SegmentedFieldLabels | undefined;
  /** 12 shows a day period. Leave it out for the locale's. */
  readonly hourCycle?: 12 | 24 | undefined;
  /** The value when the state is created. Later writes from outside go through `'VALUE.SYNC'`. */
  readonly value: Date | null;
  /** The lowest allowed value; a value below it is still emitted and the field is invalid. */
  readonly min?: SegmentedFieldBound;
  /** The highest allowed value; a value above it is still emitted and the field is invalid. */
  readonly max?: SegmentedFieldBound;
  /** The id the adapter generated (SSR-stable). The author's `id`, or the control id of a field, wins. */
  readonly generatedId: string;
  /** The author's `aria-label`; an empty string counts as none. */
  readonly ariaLabel?: string | undefined;
  /** The author's `aria-labelledby`. */
  readonly ariaLabelledBy?: string | undefined;
  /** What the enclosing FormField gives the field; leave it out outside a field. */
  readonly field?: FormFieldControlContext | undefined;
}

/** The numbers of the units, by unit. A missing unit is empty. The hour is the shown hour; the day period is 0 or 1. */
export type SegmentedFieldNumbers = Readonly<Partial<Record<EditableUnit, number>>>;

/** The state of a segmented field. */
export interface SegmentedFieldState {
  /** The shown number of each unit; an empty unit has none. */
  readonly numbers: SegmentedFieldNumbers;
  /** The digits typed on a unit since it got focus, so a leading zero stays until the next digit. */
  readonly typed: Readonly<Partial<Record<EditableUnit, string>>>;
  /** The unit that has focus. */
  readonly focused: EditableUnit | null;
  /** Some units have a number and some do not. */
  readonly incomplete: boolean;
  /** The value the field holds: what was last emitted or written from outside. */
  readonly value: Date | null;
}

/** A semantic key a segment handles. */
export type SegmentedFieldKey =
  | 'ArrowUp'
  | 'ArrowDown'
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'PageUp'
  | 'PageDown'
  | 'Home'
  | 'End'
  | 'Backspace'
  | 'Delete';

/**
 * The events of a segmented field. `R` is the reason a block adds to its own `'VALUE.SET'` events.
 *
 * @cckValue SEGMENT.KEY - A key on a segment; `today` seeds an empty unit and a value built from nothing.
 * @cckValue SEGMENT.TYPE - Text typed into a segment; the digits of the locale are accepted.
 * @cckValue SEGMENT.FOCUS - A segment got focus.
 * @cckValue FIELD.BLUR - Focus left the field.
 * @cckValue VALUE.SYNC - The value was written from outside; nothing is emitted.
 * @cckValue VALUE.SET - The block sets the value with its own reason.
 * @cckValue FORM.RESET - A native form reset; the value at mount is restored, and emitted when its time differs.
 */
export type SegmentedFieldEvent<R extends string = never> =
  | { readonly type: 'SEGMENT.KEY'; readonly unit: EditableUnit; readonly key: SegmentedFieldKey; readonly today: Date }
  | { readonly type: 'SEGMENT.TYPE'; readonly unit: EditableUnit; readonly text: string; readonly today: Date }
  | { readonly type: 'SEGMENT.FOCUS'; readonly unit: EditableUnit }
  | { readonly type: 'FIELD.BLUR'; readonly today: Date }
  | { readonly type: 'VALUE.SYNC'; readonly value: Date | null }
  | { readonly type: 'VALUE.SET'; readonly value: Date | null; readonly reason: R }
  | { readonly type: 'FORM.RESET'; readonly value: Date | null };

/** Where focus tried to leave the field: after its last editable segment, or before its first. */
export type SegmentedFieldEdge = 'after-last' | 'before-first';

/** What the adapter does after a transition. Every part is optional. */
export interface SegmentedFieldEffects<R extends string = never> {
  /** A value to emit, with its reason. The `Date` is a new object. */
  readonly emit?: { readonly value: Date | null; readonly reason: 'user' | 'form-reset' | R } | undefined;
  /** The segment to focus. */
  readonly focus?: EditableUnit | undefined;
  /** Focus stayed where it is because there is no segment further on; a block with two fields may move it. */
  readonly edge?: SegmentedFieldEdge | undefined;
}

/** The next state and the effects of one event. */
export interface SegmentedFieldResult<R extends string = never> {
  /** The next state. */
  readonly state: SegmentedFieldState;
  /** What the adapter does. */
  readonly effects: SegmentedFieldEffects<R>;
}

/** One segment of the field: an editable unit or a fixed text. */
export interface FieldSegment {
  /** Unique in the field: `<root id>-<type>`, or `<root id>-literal-<n>` counting the literals from 1. */
  readonly id: string;
  /** The unit, or `literal`. */
  readonly type: SegmentType;
  /** The text to show: the number, the label of an empty unit, or the separator. */
  readonly text: string;
  /** The unit has no value. */
  readonly isPlaceholder: boolean;
  /** The user can edit it. A literal cannot. */
  readonly isEditable: boolean;
}

/** The attributes of one segment. Absent keys are not rendered. */
export interface SegmentProps {
  /** The segment id. */
  readonly id: string;
  /** The class of the segment part. */
  readonly class: string;
  /** The unit, or `literal`. */
  readonly 'data-type': SegmentType;
  /** Present while an editable unit has no value. */
  readonly 'data-placeholder'?: '' | undefined;
  /** `spinbutton` on an editable unit. */
  readonly role?: 'spinbutton' | undefined;
  /** `0` on an enabled editable unit. */
  readonly tabindex?: 0 | undefined;
  /** `'true'` on a unit the user can edit. */
  readonly contenteditable?: 'true' | undefined;
  /** `numeric` on a number unit that can be edited. */
  readonly inputmode?: 'numeric' | undefined;
  /** `'false'` on an editable unit. */
  readonly spellcheck?: 'false' | undefined;
  /** `'off'` on an editable unit. */
  readonly autocorrect?: 'off' | undefined;
  /** `'true'` on a literal. */
  readonly 'aria-hidden'?: 'true' | undefined;
  /** The unit name, with the field name when the field is named by `aria-label`. */
  readonly 'aria-label'?: string | undefined;
  /** The segment itself, then the ids that name the field. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The shown number; absent while empty. */
  readonly 'aria-valuenow'?: number | undefined;
  /** The lowest number of the unit. */
  readonly 'aria-valuemin'?: number | undefined;
  /** The highest number of the unit. */
  readonly 'aria-valuemax'?: number | undefined;
  /** The text a screen reader reads. */
  readonly 'aria-valuetext'?: string | undefined;
  /** `'true'` while the invalid state shows. */
  readonly 'aria-invalid'?: 'true' | undefined;
  /** `'true'` while the field is required. */
  readonly 'aria-required'?: 'true' | undefined;
  /** `'true'` while the field is read-only. */
  readonly 'aria-readonly'?: 'true' | undefined;
  /** `'true'` while the field is disabled. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** The hints and errors of the field. */
  readonly 'aria-describedby'?: string | undefined;
}

/** The facts a root needs. */
export interface SegmentedFieldFacts {
  /** Some units have a number and some do not. */
  readonly incomplete: boolean;
  /** The value is not `null`. */
  readonly filled: boolean;
  /** The value is outside `min` or `max`. */
  readonly outOfRange: boolean;
  /** The text of the hidden input: `YYYY-MM-DD`, `HH:mm`, `HH:mm:ss`, or `''` for no value. */
  readonly hiddenInputText: string;
}

/** The props of the root: the class, the group role, the name and the ten facts. */
export interface SegmentedFieldRootProps extends Omit<FormFieldRootProps, 'class'> {
  /** The class of the root part. */
  readonly class: string;
  /** Always `group`. */
  readonly role: 'group';
  /** The id of the field. */
  readonly id: string;
  /** The author's `aria-label`. */
  readonly 'aria-label'?: string | undefined;
  /** The author's `aria-labelledby`, or the Label of the field. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The author's ids, then the hints and the errors of the field. */
  readonly 'aria-describedby'?: string | undefined;
  /** `'true'` while disabled. */
  readonly 'aria-disabled'?: 'true' | undefined;
}

/** What `getSegmentedFieldProps` returns. */
export interface SegmentedFieldParts {
  /** The root props. */
  readonly root: SegmentedFieldRootProps;
  /** What the hidden native input carries: `name`, `disabled`, `required` and one text. */
  readonly formInput: FormHiddenInputProps;
  /** Whether something names the field (`aria-label`, `aria-labelledby` or a Label). */
  readonly named: boolean;
  /** What the field reports to its FormField. It is a group: the Label names it. */
  readonly control: FormFieldControlState & { readonly group: true };
  /** The facts of the root. */
  readonly facts: SegmentedFieldFacts;
}
