import {
  Directive,
  ElementRef,
  Renderer2,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
  untracked,
  viewChild,
  type Signal,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { IdGenerator, checkNameWhenAttached, injectFormParticipation, injectLocale } from '@cocokits/angular-core';
import { coerceDate } from '@cocokits/cdk/date';
import { createFocusVisit, deepActiveElement, focusOnPress, leaveOnEmptyPress } from '@cocokits/cdk/focus';
import { handleHiddenInputInvalid, hiddenInputEntries, CckFormControlBase } from '@cocokits/angular/form-control';
import {
  createSegmentedFieldState,
  getFieldSegments,
  getSegmentProps,
  getSegmentedFieldKey,
  segmentedFieldReducer,
  type EditableUnit,
  type FieldSegment,
  type SegmentProps,
  type SegmentedFieldContext,
  type SegmentedFieldEdge,
  type SegmentedFieldEvent,
  type SegmentedFieldKey,
  type SegmentedFieldParts,
  type SegmentedFieldState,
} from '@cocokits/machines/date-field';
import type { ValueChangeDetails } from '@cocokits/shared';
import { CckFieldHiddenInput } from './field-segment';
import { asBound, sameTime, toShownState, warnWithoutName } from './segmented-field-helpers';
import type { SegmentedFieldHiddenProps, SegmentedFieldHost } from './segmented-field-host';

/** The props of a segmented field that the base collects; the block adds its anatomy, units and texts to them. */
type ContextProps = Omit<SegmentedFieldContext, 'anatomy' | 'units' | 'labels' | 'hourCycle'>;

/**
 * The control contract that the Date field and the Time field share, and that a block built on the same segments
 * (a picker) extends: the value model, the change output, the form participation, the engine state and the host
 * bindings; the model-free part is `CckFormControlBase`. A subclass adds its selector, its template (the segment
 * loop and the hidden input), its anatomy and units (`context`) and its machine call (`parts`), and provides
 * `CCK_SEGMENTED_FIELD`.
 *
 * Not for direct use or extension outside CocoKits: it is exported only because the blocks are separate entry
 * points and cannot share a relative file. Its members are the members of every block, so changing one weighs as
 * the same change on all of them.
 *
 * @typeParam R - The reasons a block adds to `'user'` and `'form-reset'` for its own `setValue` calls.
 * @internal
 */
@Directive({
  host: {
    '[attr.id]': 'parts().root.id',
    '[attr.role]': 'parts().root.role',
    '[attr.aria-label]': 'parts().root["aria-label"] ?? null',
    '[attr.aria-labelledby]': 'parts().root["aria-labelledby"] ?? null',
    '[attr.aria-describedby]': 'parts().root["aria-describedby"] ?? null',
    '[attr.aria-disabled]': 'parts().root["aria-disabled"] ?? null',
    '[attr.data-filled]': 'parts().root["data-filled"]',
    '[attr.name]': 'null',
    '[attr.form]': 'null',
    '[attr.disabled]': 'null',
    '[attr.readonly]': 'null',
    '[attr.required]': 'null',
    '[attr.value]': 'null',
    '[attr.min]': 'null',
    '[attr.max]': 'null',
    '[attr.locale]': 'null',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
    '(mousedown)': 'onPress($event)',
    '(document:mousedown)': 'onDocumentPress($event)',
  },
})
export abstract class CckSegmentedFieldBase<R extends string = never>
  extends CckFormControlBase
  implements FormValueControl<Date | null>, SegmentedFieldHost
{
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly idGenerator = inject(IdGenerator);
  private readonly appLocale = injectLocale();
  private readonly hiddenInput = viewChild(CckFieldHiddenInput, { read: ElementRef<HTMLInputElement> });
  private readonly inside = new Set<Element>();
  private readonly visit = createFocusVisit();
  private mountValue: Date | null = null;

  /**
   * The value: a `Date`, or `null` for an empty field. Use `[(value)]` to read and change it.
   * @remarks Changing the value from code never emits `valueChangeDetails`. A half-filled field keeps the last value, or holds `null` when it had none. Clearing every segment gives `null`.
   * @defaultValue null
   * @cckSemantic *.value
   */
  readonly value = model<Date | null>(null);

  /**
   * Emits after the user changes the value, and after a form reset that changes the value. It sends the new `value` (a new `Date`, or `null`), the `reason` and the `event`.
   * @remarks It never emits when the parent or a forms library changes the value.
   * @example
   * <cck-date-field aria-label="Date" (valueChangeDetails)="onChange($event.value, $event.reason)" />
   * <!-- In the class: onChange(value: Date | null, reason: DateFieldChangeReason) { console.log(value, reason); } -->
   * @cckSemantic *.valueChange
   */
  readonly valueChangeDetails = output<ValueChangeDetails<Date | null, 'user' | 'form-reset' | R>>();

  /**
   * Emits when the focus enters the field from outside, once in each visit. It does not emit while the focus moves between the parts of the field.
   * @remarks A window that loses the focus in between does not end the visit.
   * @example
   * <cck-date-field aria-label="Date" (focus)="onFocus($event)" />
   * <!-- In the class: onFocus(event: FocusEvent) { console.log(event.type); } -->
   * @cckSemantic none
   * @cckParity A native event of the element, called only when focus enters or leaves the whole field.
   */
  readonly focusEvent = output<FocusEvent>({ alias: 'focus' });

  /**
   * Emits when the focus leaves the field, once in each visit and after `touch`. It does not emit while the focus moves between the parts of the field.
   * @remarks A window that loses the focus in between does not end the visit.
   * @example
   * <cck-date-field aria-label="Date" (blur)="onBlur($event)" />
   * <!-- In the class: onBlur(event: FocusEvent) { console.log(event.type); } -->
   * @cckSemantic none
   * @cckParity A native event of the element, called only when focus enters or leaves the whole field.
   */
  readonly blurEvent = output<FocusEvent>({ alias: 'blur' });

  /**
   * The `id` of the field. When not set, the field gets `<fieldId>-control` inside a form field, or a generated id outside one.
   * @cckSemantic *.id
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * The BCP 47 language tag. It sets the order of the segments, the separators, the digits and the calendar. When not set, the app-wide locale gives the tag, then the locale of Angular.
   * @example
   * <cck-date-field locale="de-DE" aria-label="Date" />
   * @cckSemantic *.locale
   */
  readonly locale = input<string | undefined>(undefined);

  /**
   * The lowest allowed value. A value below it is still accepted; the field is then invalid. When not set, there is no lowest value.
   * @remarks A `Date` or an ISO text. The Time field also takes `'HH:mm'` or `'HH:mm:ss'`.
   * @cckSemantic *.min
   */
  readonly min = input<Date | undefined, unknown>(undefined, { transform: asBound });

  /**
   * The highest allowed value. A value above it is still accepted; the field is then invalid. When not set, there is no highest value.
   * @remarks A `Date` or an ISO text. The Time field also takes `'HH:mm'` or `'HH:mm:ss'`.
   * @cckSemantic *.max
   */
  readonly max = input<Date | undefined, unknown>(undefined, { transform: asBound });

  /**
   * The `id` of the form that the hidden input belongs to. Use it when the field is outside its form. When not set, the form around the field owns the input.
   * @cckSemantic *.form
   */
  readonly form = input<string | undefined>(undefined);

  /**
   * The accessible name of the field, as `aria-label`. When not set, name the field with the label of a form field or with `aria-labelledby`.
   * @cckSemantic *.ariaLabel
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the field, as `aria-labelledby`. When not set, no element names the field through this input.
   * @cckSemantic *.ariaLabelledBy
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * The `name` that `FormData` sends. When not set, the name is the path of the bound forms control, or empty without a forms library. Without a name, no hidden input is made.
   * @cckSemantic *.name
   * @defaultValue ''
   */
  override readonly name = input('');

  /**
   * The ids of the elements that describe the field, as `aria-describedby`. When not set, the field has no description of its own.
   * @remarks Inside a form field, the field adds the ids of its hints and errors after yours.
   * @cckSemantic *.ariaDescribedBy
   */
  override readonly ariaDescribedBy = input<string | undefined>(undefined, { alias: 'aria-describedby' });

  /** The class of the block, the start of a generated id. */
  protected abstract readonly idPrefix: string;

  /** The engine context of the block: `contextProps()` with its anatomy, units, texts and hour cycle. */
  protected abstract readonly context: Signal<SegmentedFieldContext>;

  /** The result of the subclass's machine call, from `shownState()` and `context()`. */
  protected abstract override readonly parts: Signal<SegmentedFieldParts>;

  /** The value as a `Date`: an ISO text is read as one, anything else that is not a valid `Date` is `null`. */
  protected readonly coercedValue = computed(() => coerceDate(this.value()));

  /** Whether a submit was blocked because the field is required and empty. Another time of the value clears it. */
  private readonly blockedSubmit = linkedSignal<unknown, boolean>({
    source: computed(() => this.coercedValue()?.getTime()),
    computation: () => false,
  });

  private readonly generatedId = computed(() => this.idGenerator.getId(this.idPrefix));

  /** What the engine needs from the control; a block adds its anatomy and units to it. */
  protected readonly contextProps = computed<ContextProps>(() => ({
    ...this.facts(),
    focused: this.focused() && !this.facts().disabled && !this.fieldContext()?.state?.disabled,
    ...(this.blockedSubmit() ? { invalid: true, submitted: true } : {}),
    id: this.id(),
    locale: this.locale() ?? this.appLocale(),
    value: this.coercedValue(),
    min: this.min(),
    max: this.max(),
    generatedId: this.generatedId(),
    ariaLabel: this.ariaLabel(),
    ariaLabelledBy: this.ariaLabelledBy(),
    field: this.fieldContext(),
  }));

  /** What a change of the layout depends on: the locale, the units and the hour cycle. */
  private readonly layoutKey = computed(() => {
    const { locale, units, hourCycle } = this.context();
    return `${locale}|${units.join()}|${String(hourCycle)}`;
  });

  /**
   * The state of the engine. It follows the value: a value written from outside, or a new layout, shows the
   * value again; a value the engine itself emitted changes nothing.
   */
  protected readonly segmentState = linkedSignal<
    { readonly value: Date | null; readonly layout: string },
    SegmentedFieldState
  >({
    source: () => ({ value: this.coercedValue(), layout: this.layoutKey() }),
    computation: ({ value, layout }, previous) => {
      const context = untracked(this.context);
      if (previous === undefined) return createSegmentedFieldState({ ...context, value });
      if (previous.source.layout === layout && this.isSameValue(previous.value.value, value)) return previous.value;
      return segmentedFieldReducer(previous.value, { type: 'VALUE.SYNC', value }, context).state;
    },
  });

  /** The engine state for the parts: a disabled field shows no focus, also before the browser takes it. */
  protected readonly shownState = computed(() => toShownState(this.segmentState(), this.context().focused));

  /** Whether a value shows what the engine already shows, so it changes nothing. A block that reports a changed value may widen it. @internal */
  protected isSameValue(shown: Date | null, value: Date | null): boolean {
    return sameTime(shown, value);
  }

  /** The segments of the field, for the `@for` of the block's template. */
  protected readonly segments = computed(() => getFieldSegments(this.segmentState(), this.context()));

  /** The text of the hidden input, one entry while the field has a `name`. */
  protected readonly hiddenEntries = computed(() => hiddenInputEntries(this.parts().formInput, false));

  protected readonly participation = injectFormParticipation({
    element: () => {
      return this.hiddenInput()?.nativeElement as HTMLInputElement | undefined;
    },
    getValue: () => this.parts().formInput.values[0] ?? '',
    onReset: (event) => {
      this.onNativeReset(event);
    },
  });

  /** @internal */
  readonly _hiddenProps = computed<SegmentedFieldHiddenProps>(() => {
    const { name, form, required, disabled } = { ...this.parts().formInput, form: this.form() };
    return { name, form, required, disabled };
  });

  constructor() {
    super();
    afterNextRender(() => {
      this.mountValue = this.coercedValue();
    });
    // A new layout can remove the segment that has the focus, and a browser may send no `focusout` for it.
    afterRenderEffect(() => {
      this.layoutKey();
      untracked(() => {
        if (!this.focused() || this.isInside(deepActiveElement(this.element.ownerDocument))) return;
        this.focused.set(false);
        this.dispatch({ type: 'FIELD.BLUR', today: new Date() }, null);
      });
    });
    checkNameWhenAttached(
      () => this.element,
      () => {
        if (!this.parts().named) warnWithoutName(this.idPrefix, this.field !== null);
      },
    );
  }

  /**
   * Moves the focus to the first editable segment. Signal Forms calls it to focus the first invalid field.
   * @example
   * // control = viewChild.required(<your form control class>)
   * this.control().focus();
   * @cckSemantic *.focus
   */
  override focus(options?: FocusOptions): void {
    super.focus(options);
  }

  /**
   * Clears the touched, dirty and submitted state that the control keeps itself, and shows the value again. It does not change the value. Signal Forms calls it when the field resets.
   * @example
   * // control = viewChild.required(<your form control class>)
   * this.control().reset();
   * @cckSemantic *.reset
   */
  override reset(): void {
    super.reset();
    this.segmentState.set(
      segmentedFieldReducer(
        this.segmentState(),
        { type: 'VALUE.SYNC', value: this.coercedValue() },
        untracked(this.context),
      ).state,
    );
  }

  /** Called for each `edge` effect of the engine: focus stayed because no segment lies further on. A block with two fields moves it. */
  protected handleEdge(edge: SegmentedFieldEdge): void;
  protected handleEdge(): void {
    // A field that stands alone has nowhere to move the focus.
  }

  /**
   * Called for each `keydown` on a segment that nobody prevented, before the engine reads it. Return `true` to take the key: the engine then gets no event and the default is not prevented.
   */
  protected handleKey(event: KeyboardEvent, segment: FieldSegment): boolean;
  protected handleKey(): boolean {
    return false;
  }

  /** Sets the value with a reason of the block. The segments show it and one change is emitted. */
  protected setValue(value: Date | null, reason: R): void {
    this.dispatch({ type: 'VALUE.SET', value, reason }, null);
  }

  /**
   * Counts an element as part of the field: focus moving between it and the field reports no blur, and
   * focus entering it from outside is focus in the field.
   *
   * It listens with `Renderer2.listen` because `host` listeners reach only the host and the document, not an element
   * outside the host (the focus boundary case of the host-bindings Exceptions table).
   *
   * @returns A function that stops counting it.
   */
  protected registerInside(element: Element): () => void {
    this.inside.add(element);
    const stopIn = this.renderer.listen(element, 'focusin', (event: FocusEvent) => {
      this.onFocusIn(event);
    });
    const stopOut = this.renderer.listen(element, 'focusout', (event: FocusEvent) => {
      this.onFocusOut(event);
    });
    return () => {
      this.inside.delete(element);
      stopIn();
      stopOut();
    };
  }

  protected controlElement(): HTMLElement | null {
    return this.segmentElements().find((element) => element.getAttribute('role') === 'spinbutton') ?? null;
  }

  protected override onNativeReset(event: Event): void {
    this.blockedSubmit.set(false);
    super.onNativeReset(event);
  }

  protected override clearSubmitted(): void {
    super.clearSubmitted();
    this.blockedSubmit.set(false);
  }

  protected restoreMount(event: Event): void {
    this.dispatch({ type: 'FORM.RESET', value: this.mountValue }, event);
  }

  protected onFocusIn(event: FocusEvent): void {
    this.visit.enter(event, this.isInside, () => {
      this.focused.set(true);
      this.focusEvent.emit(event);
    });
  }

  protected onFocusOut(event: FocusEvent): void {
    // A `focus()` call gives no related target: the check waits to see where focus ends.
    this.visit.leave(event, this.isInside, () => {
      this.dispatch({ type: 'FIELD.BLUR', today: new Date() }, event);
      this.onBlur();
      this.blurEvent.emit(event);
    });
  }

  protected onPress(event: MouseEvent): void {
    focusOnPress(event, this.element, this.segmentElements());
  }

  protected onDocumentPress(event: MouseEvent): void {
    leaveOnEmptyPress(
      event,
      this.segmentElements(),
      (node) => this.isInside(node) || !!this.fieldAnchor()?.contains(node),
    );
  }

  /** @internal */
  _segmentProps(segment: FieldSegment): SegmentProps {
    return getSegmentProps(segment, this.segmentState(), this.context());
  }

  /** @internal */
  _onSegmentKeyDown(event: KeyboardEvent, segment: FieldSegment): void {
    if (event.defaultPrevented || this.handleKey(event, segment)) return;
    if (event.key === 'Enter') event.preventDefault();
    const key = getSegmentedFieldKey(event);
    if (key === null) return;
    event.preventDefault();
    this.dispatchKey(event, segment, key);
  }

  /** @internal */
  _onSegmentBeforeInput(event: InputEvent, segment: FieldSegment): void {
    if (event.isComposing) return;
    event.preventDefault();
    const { inputType, data } = event;
    if (inputType === 'deleteContentBackward') this.dispatchKey(event, segment, 'Backspace');
    else if (inputType === 'deleteContentForward') this.dispatchKey(event, segment, 'Delete');
    else if (inputType === 'insertText' && data) {
      this.dispatch({ type: 'SEGMENT.TYPE', unit: segment.type as EditableUnit, text: data, today: new Date() }, event);
    }
  }

  /** @internal */
  _onSegmentFocus(segment: FieldSegment): void {
    this.dispatch({ type: 'SEGMENT.FOCUS', unit: segment.type as EditableUnit }, null);
  }

  /** @internal */
  _onHiddenInvalid(event: Event): void {
    handleHiddenInputInvalid(event, () => {
      this.focus();
    });
    this.blockedSubmit.set(true);
  }

  private dispatchKey(event: Event, segment: FieldSegment, key: SegmentedFieldKey): void {
    this.dispatch({ type: 'SEGMENT.KEY', unit: segment.type as EditableUnit, key, today: new Date() }, event);
  }

  private dispatch(event: SegmentedFieldEvent<R>, source: Event | null): void {
    const { state, effects } = segmentedFieldReducer<R>(this.segmentState(), event, this.context());
    this.segmentState.set(state);
    const { emit, focus, edge } = effects;
    if (emit) {
      this.value.set(emit.value && new Date(emit.value.getTime()));
      if (emit.reason !== 'form-reset') this.dirtyState.set(true);
      this.valueChangeDetails.emit({ value: emit.value, reason: emit.reason, event: source });
    }
    if (focus !== undefined) this.focusUnit(focus);
    if (edge !== undefined) this.handleEdge(edge);
  }

  /** The element whose children are the segments: the host, or the field part of a picker. */
  protected segmentHost(): HTMLElement {
    return this.element;
  }

  private segmentElements(): HTMLElement[] {
    return Array.from(this.segmentHost().children).filter((child) => child instanceof HTMLElement);
  }

  private focusUnit(unit: EditableUnit): void {
    this.segmentElements()
      .find((element) => element.dataset.type === unit)
      ?.focus();
  }

  private readonly isInside = (node: EventTarget | null): boolean =>
    node instanceof Node && [this.element, ...this.inside].some((element) => element.contains(node));
}
