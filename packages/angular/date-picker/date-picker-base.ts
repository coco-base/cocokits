import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
  type ModelSignal,
  type Signal,
  type TemplateRef,
} from '@angular/core';
import {
  IdGenerator,
  checkNameWhenAttached,
  injectFormParticipation,
  injectLocale,
  injectPartIconName,
  themeAttrs,
} from '@cocokits/angular-core';
import { injectCalendarConfig } from '@cocokits/angular/calendar';
import { injectDateFieldConfig } from '@cocokits/angular/date-field';
import { handleHiddenInputInvalid } from '@cocokits/angular/form-control';
import { CckPopover } from '@cocokits/angular/popover';
import type { DateRange } from '@cocokits/cdk/date';
import { whenFocusLeaves } from '@cocokits/cdk/focus';
import type { SegmentedFieldContext, SegmentedFieldEdge } from '@cocokits/machines/date-field';
import {
  createRangeDraft,
  datePickerAnatomy,
  getContentProps,
  getDatePickerFacts,
  getEdgeFocus,
  getFieldContext,
  getFieldProps,
  getPeriodStart,
  getRootProps,
  getSeparatorProps,
  getTriggerIconProps,
  getTriggerProps,
  joinRangeDraft,
  type DatePickerContext,
  type DatePickerFacts,
  type DatePickerFieldProps,
  type DatePickerPosition,
  type DatePickerRootProps,
  type DatePickerValue,
  type RangeDraft,
} from '@cocokits/machines/date-picker';
import type { FormFieldControlState } from '@cocokits/machines/form-field';
import type { ValueChangeDetails } from '@cocokits/shared';
import { visuallyHiddenStyleText } from '@cocokits/utils';
import { injectDatePickerConfig } from './date-picker-config';
import { copy, coerceValue } from './date-picker-values';
import type { DatePickerHost } from './date-picker-host';
import { CckDatePickerField } from './date-picker-field';
import { CckDatePickerInputs } from './date-picker-inputs';

/**
 * Why the value of a picker changed.
 * @cckValue 'user' - The user typed or stepped a segment, or picked a day.
 * @cckValue 'form-reset' - The form that holds the picker was reset.
 */
export type DatePickerChangeReason = 'user' | 'form-reset';

/** What the picker machine gives its root: the root props and the report to the form field. */
interface DatePickerParts {
  readonly root: DatePickerRootProps;
  readonly control: FormFieldControlState;
}

/**
 * The picker logic that the Date picker and the Date range picker share: the one form control of the picker, its
 * value and open state, the draft of a range, the popup and the hidden inputs. The two roots extend it, add the
 * value model and the selector, and draw the same layout from one template file.
 *
 * Not for direct use or extension outside CocoKits: it is exported only so that both pickers are one entry point.
 * @typeParam V - The type of the value: `Date` or `DateRange`.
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
    '[attr.data-state]': 'parts().root["data-state"]',
    '[attr.name]': 'null',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
    '(mousedown)': 'onPress($event)',
    '(click)': 'onPress($event)',
  },
})
export abstract class CckDatePickerBase<V extends Date | DateRange>
  extends CckDatePickerInputs
  implements DatePickerHost
{
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly idGenerator = inject(IdGenerator);
  private readonly appLocale = injectLocale();
  private readonly popover = viewChild(CckPopover);
  private readonly calendar = viewChild<{ focusActiveCell(): void }>('calendar');
  private readonly fields = viewChildren(CckDatePickerField);
  private readonly hiddenElements = viewChildren<string, ElementRef<HTMLInputElement>>('hidden', { read: ElementRef });
  private mountValue: DatePickerValue = null;

  /** The value. Each root types it: a `Date`, or a `DateRange`. @internal */
  abstract readonly value: ModelSignal<V | null>;

  /**
   * Emits after the user changes the value, and after a form reset. It sends the new `value` (a new `Date` or range, or `null`), the `reason` and the `event`.
   * @remarks It never emits when the parent or a forms library changes the value. A half-typed value is not reported.
   * @example
   * <cck-date-picker aria-label="Birthday" (valueChangeDetails)="onChange($event.value, $event.reason)" />
   * <!-- In the class: onChange(value: Date | null, reason: DatePickerChangeReason) { console.log(value, reason); } -->
   * @cckSemantic *.valueChange
   */
  readonly valueChangeDetails = output<ValueChangeDetails<V | null, DatePickerChangeReason>>();

  /** Whether the picker is a range picker. */
  protected abstract readonly range: boolean;

  /** The text between the two fields of a range picker. */
  protected abstract readonly separatorText: Signal<string>;

  /** What only the range picker has: the two names and the flag of non-contiguous ranges. */
  protected rangeContext(): Pick<DatePickerContext, 'startName' | 'endName' | 'allowNonContiguousRanges'> {
    return {};
  }

  /** The template of the trigger icon that the author wrote. @internal */
  readonly _triggerIconTemplate = signal<TemplateRef<void> | null>(null);

  private readonly config = injectDatePickerConfig(() => ({
    closeOnSelect: this.closeOnSelect(),
    labels: this.labels(),
  }));
  private readonly fieldConfig = injectDateFieldConfig();
  private readonly calendarConfig = injectCalendarConfig(() => ({
    dayConfig: this.dayConfig(),
  }));

  /** The value as a `Date` or a range. Anything that is not one is `null`. */
  protected readonly valueNow = computed<DatePickerValue>(() => {
    return coerceValue(this.range, this.value());
  });

  /** What each field of a range picker holds. It shows the value again when the value changes. */
  protected readonly draft = linkedSignal<DatePickerValue, RangeDraft>({
    source: this.valueNow,
    computation: (value) => createRangeDraft(value),
  });

  /** The popup is open. It follows `opened`; a close the picker makes itself is not reported. */
  protected readonly openState = linkedSignal(() => this.opened());

  private readonly blockedSubmit = linkedSignal<unknown, boolean>({
    source: () => this.value(),
    computation: () => false,
  });
  private readonly generatedId = computed(() => this.idGenerator.getId(datePickerAnatomy.classes.root));
  private readonly cannotOpen = computed(() => this.triggerProps().disabled === true);

  /** What the machine needs: the facts of the control, the author's inputs and the state. */
  protected readonly context = computed<DatePickerContext>(() => {
    const filter = this.dateFilter();
    return {
      ...this.facts(),
      ...(this.blockedSubmit() ? { invalid: true, submitted: true } : {}),
      ...this.rangeContext(),
      minView: this.minViewValue(),
      id: this.id(),
      range: this.range,
      locale: this.locale() ?? this.appLocale(),
      value: this.valueNow(),
      draft: this.range ? this.draft() : undefined,
      labels: this.config().labels,
      fieldLabels: this.fieldConfig().labels,
      min: this.min(),
      max: this.max(),
      isDateUnavailable: filter === undefined ? undefined : (date) => !filter(date),
      dayConfig: this.calendarConfig().dayConfig,
      open: this.openState(),
      side: this.side(),
      align: this.align(),
      generatedId: this.generatedId(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledBy: this.ariaLabelledBy(),
      field: this.fieldContext(),
    };
  });

  /** The facts of the picker, joined from its fields. */
  protected readonly datePickerFacts = computed<DatePickerFacts>(() =>
    getDatePickerFacts(
      this.fields()
        .map((field) => field._facts())
        .filter((facts) => facts !== undefined),
      this.range ? this.draft() : null,
      this.context(),
    ),
  );

  protected readonly parts: Signal<DatePickerParts> = computed(() => ({
    root: getRootProps(this.context(), this.datePickerFacts()),
    control: this.datePickerFacts().control,
  }));

  protected readonly theme = themeAttrs(datePickerAnatomy);
  protected readonly iconName = injectPartIconName(datePickerAnatomy.block, 'triggerIcon');
  protected readonly hiddenStyle = visuallyHiddenStyleText;
  protected readonly separatorProps = getSeparatorProps();
  protected readonly triggerIconProps = getTriggerIconProps();
  protected readonly triggerProps = computed(() => getTriggerProps(this.context()));
  protected readonly contentProps = computed(() => getContentProps(this.context()));

  /** The engine context and the part props of each field. Computed once, so a field's inputs keep their identity. */
  protected readonly fieldInputs = computed(() => {
    const context = this.context();
    const positions: readonly DatePickerPosition[] = this.range ? ['start', 'end'] : ['start'];
    return Object.fromEntries(
      positions.map((position) => [
        position,
        { engine: getFieldContext(context, position), props: getFieldProps(context, position) },
      ]),
    ) as Readonly<Record<DatePickerPosition, { engine: SegmentedFieldContext; props: DatePickerFieldProps }>>;
  });

  /** The hidden inputs that have a name: one for a Date picker, up to two for a range picker. */
  protected readonly hiddenInputs = computed(() =>
    this.datePickerFacts()
      .formInputs.map((input, index) => ({ input, index, text: input.values[0] ?? '' }))
      .filter(({ input }) => input.name),
  );

  protected readonly participation = injectFormParticipation({
    element: () => this.hiddenElements()[0]?.nativeElement,
    getValue: () => this.hiddenInputs()[0]?.text ?? '',
    onReset: (event) => {
      this.onNativeReset(event);
    },
  });

  /** The date of a field: the draft side of a range, else the value. */
  protected readonly sideValues = computed<Readonly<Record<DatePickerPosition, Date | null>>>(() => {
    if (this.range) {
      const { start, end } = this.draft();
      return { start, end };
    }
    const value = this.valueNow();
    return { start: value instanceof Date ? value : null, end: null };
  });

  /** The value for the Calendar of a Date picker. */
  protected readonly singleValue = computed(() => {
    const value = this.valueNow();
    return value instanceof Date ? value : null;
  });
  /** The value for the Range calendar of a range picker. */
  protected readonly rangeValue = computed(() => {
    const value = this.valueNow();
    return value === null || value instanceof Date ? null : value;
  });
  /** The day the calendar opens on when it has no value: the value (range: its start), else `startAt`. */
  protected readonly calendarStart = computed(() => {
    const value = this.valueNow();
    return (value instanceof Date || value === null ? value : value.start) ?? this.startAt();
  });

  constructor() {
    super();
    afterNextRender(() => {
      this.mountValue = copy(untracked(this.valueNow));
    });
    checkNameWhenAttached(
      () => this.element,
      () => {
        this.warnWithoutName();
      },
    );
    // The popup lines up with the box of a form field, else with the picker, and opens on the calendar's day.
    effect(() => {
      const popover = this.popover();
      if (!popover) return;
      popover._anchor.set(this.fieldAnchor() ?? this.element);
      popover._openFocus.set(() => {
        this.calendar()?.focusActiveCell();
      });
    });
    effect(() => {
      if (this.openState() && this.cannotOpen())
        untracked(() => {
          this.openState.set(false);
        });
    });
    inject(DestroyRef).onDestroy(() => {
      this._triggerIconTemplate.set(null);
    });
  }

  /**
   * Opens the popup. A disabled or read-only picker never opens. It does not emit `openedChange`.
   * @example
   * // picker = viewChild.required(CckDatePicker)
   * this.picker().open();
   * @cckSemantic none
   * @cckParity The methods follow the open state; there is no open event for them.
   */
  open(): void {
    if (!this.cannotOpen()) this.openState.set(true);
  }

  /**
   * Closes the popup. It does not emit `openedChange`.
   * @example
   * // picker = viewChild.required(CckDatePicker)
   * this.picker().close();
   * @cckSemantic none
   * @cckParity The methods follow the open state; there is no open event for them.
   */
  close(): void {
    this.openState.set(false);
  }

  /**
   * Moves the focus to the first editable segment. Signal Forms calls it to focus the first invalid field.
   * @example
   * // picker = viewChild.required(CckDatePicker)
   * this.picker().focus();
   * @cckSemantic *.focus
   */
  override focus(options?: FocusOptions): void {
    super.focus(options);
  }

  /**
   * Clears the touched, dirty and submitted state that the picker keeps itself, and shows the value again. It does not change the value. Signal Forms calls it when the field resets.
   * @example
   * // picker = viewChild.required(CckDatePicker)
   * this.picker().reset();
   * @cckSemantic *.reset
   */
  override reset(): void {
    super.reset();
    this.showValueAgain();
  }

  /** A field reported: a reason `form-reset` is the picker's own reset. @internal */
  _onFieldChange(position: DatePickerPosition, details: ValueChangeDetails<Date | null, string>): void {
    if (details.reason !== 'form-reset') this._onFieldValue(position, details.value, details.event);
  }

  /** @internal */
  _onFieldValue(position: DatePickerPosition, date: Date | null, event: Event | null): void {
    if (!this.range) {
      this.commit(date && getPeriodStart(untracked(this.context), date), event);
      return;
    }
    const join = joinRangeDraft(this.draft(), position, date, this.valueNow());
    this.draft.set(join.draft);
    if (join.emit) this.commit(join.emit.value, event);
  }

  /** @internal */
  _onFieldEdge(position: DatePickerPosition, edge: SegmentedFieldEdge): void {
    const target = getEdgeFocus(this.range ? position : undefined, edge);
    if (target) this.focusSegment(target.position, target.segment);
  }

  /** @internal */
  _openFromField(): void {
    if (!this.cannotOpen() && !this.openState()) this._onPopoverOpen(true);
  }

  /** @internal */
  _onPopoverOpen(next: boolean): void {
    if (next === this.openState() || (next && this.cannotOpen())) return;
    this.openState.set(next);
    this.openedChange.emit(next);
  }

  /** @internal */
  _onPick(value: Date | DateRange | null): void {
    if (value === null) return;
    this.commit(value, null);
    if (this.config().closeOnSelect !== false) this._onPopoverOpen(false);
  }

  /** @internal */
  _onHiddenInvalid(event: Event): void {
    handleHiddenInputInvalid(event, () => {
      this.focus();
    });
    this.blockedSubmit.set(true);
  }

  protected controlElement(): HTMLElement | null {
    return this.element.querySelector<HTMLElement>('[role="spinbutton"]');
  }

  protected restoreMount(event: Event): void {
    const value = copy(this.mountValue) as V | null;
    this.value.set(value);
    this.valueChangeDetails.emit({ value, reason: 'form-reset', event });
    this.showValueAgain();
  }

  protected onFocusIn(event: FocusEvent): void {
    this.focused.set(this.isSegment(event.target));
  }

  protected onFocusOut(event: FocusEvent): void {
    if (this.isSegment(event.target)) this.focused.set(false);
    // Opening makes the page inert and closing removes the focused day: both send the focus to no element.
    if (event.relatedTarget === null && (this.openState() || this.inContent(event.target))) return;
    // Else, with no new element named, the check waits to see where focus ends.
    whenFocusLeaves(
      event,
      (node) => this.isInside(node),
      () => {
        const value = this.valueNow();
        if (this.range && value !== null) this.draft.set(createRangeDraft(value));
        this.onBlur();
      },
    );
  }

  /** A press on the box outside a segment and the trigger takes no focus off a segment, and focuses the first one. */
  protected onPress(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Element) || target.closest('button, [role="spinbutton"]') !== null) return;
    if (event.type === 'click') this.focusSegment('start', 'first');
    else if (!this.parts().root['aria-disabled']) event.preventDefault();
  }

  private commit(value: DatePickerValue, event: Event | null): void {
    const next = copy(value) as V | null;
    this.value.set(next);
    this.dirtyState.set(true);
    this.valueChangeDetails.emit({ value: copy(next), reason: 'user', event });
  }

  private showValueAgain(): void {
    this.draft.set(createRangeDraft(untracked(this.valueNow)));
    this.fields().forEach((field) => {
      field.reset();
    });
  }

  private focusSegment(position: DatePickerPosition, which: 'first' | 'last'): void {
    const field = this.element.querySelector<HTMLElement>(
      this.range ? `[data-position="${position}"]` : `.${datePickerAnatomy.classes.field}`,
    );
    const segments = field?.querySelectorAll<HTMLElement>('[role="spinbutton"]');
    if (!segments || segments.length === 0) return;
    segments[which === 'first' ? 0 : segments.length - 1].focus();
  }

  private contentElement(): HTMLElement | null {
    return this.popover()?._content()?.element ?? null;
  }

  private inContent(node: EventTarget | null): boolean {
    return node instanceof Node && this.contentElement()?.contains(node) === true;
  }

  /** Inside: the picker, the popup, or the focus guards the modal popup puts around it. */
  private isInside(node: EventTarget | null): boolean {
    if (!(node instanceof Node)) return false;
    if (this.element.contains(node) || this.inContent(node)) return true;
    const host = this.contentElement()?.parentElement;
    return this.openState() && !!host && host !== this.element.ownerDocument.body && host.contains(node);
  }

  private isSegment(node: EventTarget | null): boolean {
    return node instanceof Element && node.closest('[role="spinbutton"]') !== null;
  }

  private warnWithoutName(): void {
    if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
    const { root } = this.parts();
    if (root['aria-label'] || root['aria-labelledby']) return;
    const fix = this.field
      ? 'Add a <label cckLabel> with text to the FormField, or an aria-label or an aria-labelledby that points to an element with text.'
      : 'Add an aria-label or an aria-labelledby that points to an element with text.';
    console.warn(`CocoKits: a ${datePickerAnatomy.classes.root} has no accessible name. ${fix}`);
  }
}
