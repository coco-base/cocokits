import type { Component, ComponentPublicInstance, ComputedRef, Ref, ShallowRef, VNode } from 'vue';
import type {
  FieldSegment,
  SegmentType,
  SegmentedFieldContext,
  SegmentedFieldEdge,
  SegmentedFieldParts,
  SegmentedFieldState,
} from '@cocokits/machines/date-field';
import type { FormFieldIds } from '@cocokits/machines/form-field';
import type { AsTag } from '@cocokits/vue-core';

export type { FieldSegment, SegmentType };

/**
 * One entry of the `segments` the root gives its default slot: the unit (or `literal`), the text to show and the id
 * of the segment. Give `part` to a `Input`; a `literal` also needs `id` as its `segment-id`.
 */
export interface SegmentedFieldSlotItem {
  /**
   * The unit this segment edits, or `literal` for the fixed text between two units.
   *
   * @cckSemantic none
   * @cckParity The `part` of a segment of the slot.
   */
  readonly part: SegmentType;
  /**
   * The text the segment shows: the number, the label of an empty unit, or the separator.
   *
   * @cckSemantic none
   * @cckParity The `value` of a segment of the slot.
   */
  readonly value: string;
  /**
   * The id of the segment, unique in the field. A `literal` appears more than once, so its `Input` takes this id as
   * `segment-id`.
   *
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly id: string;
}

/** The change events of the Date field and the Time field. */
export interface SegmentedFieldEmits {
  /**
   * Emits the new value for `v-model` after the user types into a segment or steps it with a key, and after a form
   * reset. The value is a new `Date`, or `null` when no segment has a value. It never fires when your code sets the
   * value.
   *
   * @example
   * <DateFieldRoot aria-label="Birthday" :model-value="day" @update:model-value="(next) => (day = next)" />
   * @cckSemantic *.valueChange
   * @cckParity The `update:modelValue` event is the only change event; it carries the value only.
   */
  'update:modelValue': [value: Date | null];
  /**
   * Emits when focus enters the field from outside. It does not fire while focus moves between the segments.
   *
   * @example
   * <DateFieldRoot v-model="day" aria-label="Birthday" @focus="onFocus" />
   * @cckSemantic none
   * @cckParity A native event of the element, reported only when focus enters the whole field.
   */
  focus: [event: FocusEvent];
  /**
   * Emits when focus leaves the field. It does not fire while focus moves between the segments, so a form library
   * can mark the field touched from it.
   *
   * @example
   * <DateFieldRoot v-model="day" aria-label="Birthday" @blur="touched = true" />
   * @cckSemantic none
   * @cckParity A native event of the element, reported only when focus leaves the whole field.
   */
  blur: [event: FocusEvent];
}

/** The props that the Date field and the Time field share. */
export interface SegmentedFieldBaseProps {
  /**
   * The `id` of the field. Inside a FormField, an `id` you write wins, and the Label follows it. When not set, the
   * field inside a FormField gets `<fieldId>-control`, and outside one a generated id.
   *
   * @cckSemantic *.id
   */
  readonly id?: string | undefined;
  /**
   * The ids of the elements that describe the field. Inside a FormField, the ids of its hints and then of its errors
   * follow them. When not set, only the field describes it.
   *
   * @cckSemantic *.ariaDescribedBy
   * @remarks Write it as `aria-describedby` in a template. The prop is its camel-case form.
   */
  readonly ariaDescribedby?: string | undefined;
  /**
   * Names the field when no Label does. Each segment is named by its unit and then by this text. When not set, only
   * `ariaLabelledby` or the Label of the field names it.
   *
   * @cckSemantic *.ariaLabel
   * @remarks Write it as `aria-label` in a template. The prop is its camel-case form.
   */
  readonly ariaLabel?: string | undefined;
  /**
   * The ids of the elements that name the field. When not set, only `ariaLabel` or the Label of the field names it.
   *
   * @cckSemantic *.ariaLabelledBy
   * @remarks Write it as `aria-labelledby` in a template. The prop is its camel-case form.
   */
  readonly ariaLabelledby?: string | undefined;
  /**
   * The value, bound with `v-model`: a `Date`, an ISO text, or `null` for an empty field. When not set, the field
   * keeps its own value, which starts as `defaultValue`.
   *
   * If you listen for changes and do not accept one, the old value stays. A field that has some segments filled has
   * no value yet, so it holds `null`.
   *
   * @cckSemantic *.value
   * @cckParity Bound with `v-model`.
   * @defaultValue null
   */
  readonly modelValue?: Date | string | null | undefined;
  /**
   * The modifiers of `v-model`. The framework fills it. The component declares it so the modifiers do not reach the
   * native element.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start value of a field whose `v-model` is not bound: a `Date`, an ISO text or `null`. It is read once, when
   * the field is created, and a form reset restores it.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue null
   */
  readonly defaultValue?: Date | string | null | undefined;
  /**
   * The BCP 47 language tag, such as `'de-DE'`. It sets the order of the segments, the separators, the digits and
   * the calendar. When not set, the app-wide locale gives the tag.
   *
   * @cckSemantic *.locale
   */
  readonly locale?: string | undefined;
  /**
   * The name under which the form submits the value. `FormData` has the date as `YYYY-MM-DD` and the time as
   * `HH:mm` or `HH:mm:ss`, or an empty text for an empty field. When not set, the form does not send the value.
   *
   * @cckSemantic *.name
   * @cckParity A native attribute of the hidden input that carries the value.
   * @defaultValue ''
   */
  readonly name?: string | undefined;
  /**
   * The id of the form that owns the hidden input. When not set, the form around the field owns it.
   *
   * @cckSemantic *.form
   * @cckParity A native attribute of the hidden input that carries the value.
   */
  readonly form?: string | undefined;
  /**
   * Whether the field is disabled. No segment takes focus and nothing can be typed. A disabled `fieldset` around it,
   * or a disabled FormField, also disables it.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the field is read-only. A segment still takes focus and Left and Right still move between segments,
   * but nothing changes.
   *
   * @cckSemantic *.readOnly
   * @cckParity Spelled as the native `readonly` attribute.
   * @defaultValue false
   */
  readonly readonly?: boolean | undefined;
  /**
   * Whether the field must have a value before the form can submit. The hidden input gets the native `required`,
   * and each segment gets `aria-required`.
   *
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid. The field shows it only after the user leaves it or tries to submit the form.
   * A value outside `min` and `max` also counts as invalid.
   *
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an asynchronous check of the value is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the field is hidden. It sets the native `hidden` attribute on the root.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   * @defaultValue false
   */
  readonly hidden?: boolean | undefined;
  /** Whether the user left the field. When not set, the field sets it after focus first leaves it. */
  readonly touched?: boolean | undefined;
  /** Whether the user changed the value. When not set, the field sets it after the first change. */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user tried to submit the form of the field. Bind it to the submit state of your forms library. When
   * not set, a `submit` event of the form sets it, a canceled one too, and a reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * The tag or component to render as the root. The segments and the hidden input stay inside it.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   * @defaultValue 'div'
   */
  readonly as?: AsTag | Component | undefined;
}

/** The props of an `Input`, the part that shows one segment. */
export interface SegmentedFieldInputBaseProps {
  /**
   * The unit this part shows: one of the `part` values of the `segments` the root gives its default slot. Give it
   * the `part` of one entry. An `Input` of a unit the field does not show renders nothing.
   *
   * @cckSemantic none
   * @cckParity The `part` prop of the segment input.
   */
  readonly part: SegmentType;
  /**
   * The id of the segment, from the `id` of an entry of the slot. A `literal` appears more than once, so it needs
   * this to find its own text; a unit does not. When not set, the first segment of the `part` is used.
   *
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly segmentId?: string | undefined;
  /**
   * The tag or component to render. It is a `<span>` by default.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   * @defaultValue 'span'
   */
  readonly as?: AsTag | Component | undefined;
}

/** The facts the caller gives the hook: the engine context without what the hook itself tracks. */
export type SegmentedFieldBase = Omit<SegmentedFieldContext, 'value' | 'generatedId' | 'field' | 'focused'>;

/** What a block gives `useSegmentedField`: a getter of the engine context, the model and the hooks. */
export interface SegmentedFieldArgs<R extends string = never> {
  /** The name of the block, for development messages, such as `DateField`. */
  readonly componentName: string;
  /** Reads the engine context of the block without the tracked facts. Read in `computed`, so it may use props. */
  readonly context: () => SegmentedFieldBase;
  /** The model of the value (`useDefaultModel` in the block): a `Date`, an ISO text or `null`. */
  readonly model: Ref<Date | string | null | undefined>;
  /**
   * The ids of the form field, for a field that is a part of a picker: it claims nothing, but the ids of the picker
   * name its segments.
   */
  readonly groupIds?: (() => FormFieldIds | undefined) | undefined;
  /** The id of the form that owns the hidden input. */
  readonly form: () => string | undefined;
  /** Called after each change of the model the hook makes: a user edit, a form reset and a `setValue` call. */
  readonly onChange?: ((value: Date | null, reason: 'user' | 'form-reset' | R) => void) | undefined;
  /**
   * Whether a value shows what the segments already show, so the segments keep their typing buffer. When not set, the
   * same time is the same value. A block that reports a changed value, such as the first day of a month, widens it.
   */
  readonly isSameValue?: ((shown: Date | null, value: Date | null) => boolean) | undefined;
  /** Called for each `edge` effect of the engine: focus stayed because no segment lies further on. */
  readonly onEdge?: ((edge: SegmentedFieldEdge) => void) | undefined;
  /**
   * Called for each `keydown` on a segment that nobody prevented, before the engine reads it. Return `true` to take
   * the key: the engine then gets no event and the default is not prevented.
   */
  readonly onKeyDown?: ((event: KeyboardEvent, segment: FieldSegment) => boolean) | undefined;
  /** Called when focus enters the field, or one of the registered elements, from outside all of them. */
  readonly onFocus?: ((event: FocusEvent) => void) | undefined;
  /** Called when focus leaves the field and every registered element. */
  readonly onBlur?: ((event: FocusEvent) => void) | undefined;
}

/** What `useSegmentedField` returns. */
export interface SegmentedFieldHandle<R extends string = never> {
  /** The segments in reading order. */
  readonly segments: ComputedRef<readonly FieldSegment[]>;
  /** The segments as the root gives them to its default slot. */
  readonly slotItems: ComputedRef<readonly SegmentedFieldSlotItem[]>;
  /** The machine's props of the field: the root, the hidden input, the field control. */
  readonly parts: ComputedRef<SegmentedFieldParts>;
  /** The function ref of the root part: it receives the component instance of the `Primitive`. */
  readonly setRoot: (instance: Element | ComponentPublicInstance | null) => void;
  /** The attributes of the root: the author's attrs under the theme, then the machine's facts and the focus listeners. */
  readonly rootBound: (attrs: Record<string, unknown>, themeAttrs: Record<string, unknown>) => Record<string, unknown>;
  /** The hidden form input; it follows the last segment. */
  readonly hiddenInputs: () => VNode[];
  /** The attributes and listeners of one segment, in Vue names. Give them to the `SegmentElement`. */
  readonly getSegmentProps: (segment: FieldSegment) => Record<string, unknown>;
  /** Sets the value with a reason of the block: the segments show it and one change is emitted. */
  readonly setValue: (value: Date | null, reason: R) => void;
  /**
   * Counts an element as part of the field: focus moving between it and the field reports no blur, and focus
   * entering it from outside is focus in the field. Returns the function that stops counting it.
   */
  readonly registerInside: (element: Element) => () => void;
  /** The engine state the segments show: a block that builds on it (a picker) reads the value and the parts from it. */
  readonly state: Readonly<ShallowRef<SegmentedFieldState>>;
  /** The engine context: the facts, the value, the ids and the field context. */
  readonly context: ComputedRef<SegmentedFieldContext>;
  /** The element a list lines up with: the Form field's input wrapper while this control is its primary one. */
  readonly anchor: ComputedRef<HTMLElement | null>;
  /** Moves the focus to the first editable segment. */
  readonly focus: (options?: FocusOptions) => void;
  /** Clears the touched, dirty and submitted facts and shows the value again. The value does not change. */
  readonly reset: () => void;
  /** The root DOM element; `null` before mount. */
  readonly element: () => Element | null;
}
