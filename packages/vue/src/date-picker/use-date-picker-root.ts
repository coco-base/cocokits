import {
  computed,
  mergeProps,
  onMounted,
  provide,
  shallowReactive,
  shallowRef,
  useAttrs,
  useId,
  watch,
  type ComputedRef,
  type VNode,
} from 'vue';
import { createFocusVisit, deepActiveElement, focusOnPress } from '@cocokits/cdk/focus';
import {
  createRangeDraft,
  datePickerAnatomy,
  getDatePickerFacts,
  getEdgeFocus,
  getPeriodStart,
  getRootProps,
  joinRangeDraft,
  type DatePickerContext as DatePickerMachineContext,
  type DatePickerPosition,
} from '@cocokits/machines/date-picker';
import { formFieldStateAttrs, resolveFormFieldState } from '@cocokits/machines/form-field';
import { useFormParticipation, useLocale, useThemeAttrs } from '@cocokits/vue-core';
import type { DateRange } from '../calendar';
import { useCalendarConfig } from '../internal/calendar-config';
import { useDateFieldConfig } from '../internal/date-field-config';
import { useFormFieldContext } from '../internal/form-field-context';
import { formHiddenInputs } from '../internal/form-hidden-inputs';
import { liveElementRef } from '../internal/live-element';
import { omit } from '../internal/record';
import type { SegmentedFieldHandle } from '../internal/segmented-field.types';
import { FIELD_ZONE_KEY, firstSegment, useFieldControl } from '../internal/use-field-control';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { watchTouchedReset } from '../internal/watch-touched-reset';
import { useDatePickerConfig } from './date-picker.config';
import { DATE_PICKER_KEY, type DatePickerContextValue } from './date-picker.context';
import { NO_FIELD_FACTS, keyOf, type DatePickerRootInput } from './date-picker-values';
import { useDatePickerOpen, useDatePickerTracked, useDatePickerValue } from './use-date-picker-state';

const NAME_FIX =
  'Put the picker in a FormField with a Label, or add an aria-label, or an aria-labelledby that points to an element with text.';

/** The attributes the machine owns on the root; an author's value can never replace them. */
const ROOT_RESERVED: readonly string[] = [...formFieldStateAttrs, 'role'];

/** What the root tells its author: focus entering and leaving the whole picker. */
export interface DatePickerRootEvents {
  readonly focus: (event: FocusEvent) => void;
  readonly blur: (event: FocusEvent) => void;
}

/** What the template of a root binds. */
export interface DatePickerRoot {
  /** The attributes of the root element: theme, the author's attrs, the machine props and the handlers. */
  readonly bound: ComputedRef<Record<string, unknown>>;
  /** Follows the element of the root; give it to the `ref` of the primitive. */
  readonly follow: (instance: unknown) => void;
  /** Whether the popup is open. */
  readonly open: ComputedRef<boolean>;
  /** The popover reports an open state the user asked for. */
  readonly onPopoverOpen: (open: boolean) => void;
  /** The hidden form inputs. */
  readonly hiddenInputs: () => VNode[];
  /** Moves the focus to the first editable segment. Does nothing before mount. */
  readonly focus: (options?: FocusOptions) => void;
  /** Clears the touched, dirty and submitted facts and shows the value again. The value does not change. */
  readonly reset: () => void;
  /** The element of the root now, `null` when there is none. */
  readonly element: () => HTMLElement | null;
}

/**
 * Everything a root does: the value and the open state, the two fields, the form, the popup anchor and the focus facts.
 * It provides the context to the parts and returns what the template binds.
 *
 * @internal
 * @param range - `true` for the Date range picker.
 * @param props - The props of the root.
 * @param events - Tells the author that focus entered or left the whole picker.
 * @returns What the template needs.
 */
export function useDatePickerRoot(
  range: boolean,
  props: DatePickerRootInput,
  events: DatePickerRootEvents,
): DatePickerRoot {
  const attrs = useAttrs();
  const field = useFormFieldContext();
  const themeAttrs = useThemeAttrs(datePickerAnatomy);
  const config = useDatePickerConfig(() => ({
    ...(props.closeOnSelect === undefined ? {} : { closeOnSelect: props.closeOnSelect }),
    ...(props.labels === undefined ? {} : { labels: props.labels }),
  }));
  const fieldConfig = useDateFieldConfig();
  const calendarConfig = useCalendarConfig(() => ({
    ...(props.dayConfig === undefined ? {} : { dayConfig: props.dayConfig }),
  }));
  const locale = useLocale(() => props.locale);
  const generatedId = useId();
  const live = liveElementRef();
  const hiddenInput = shallowRef<HTMLInputElement | null>(null);
  // A new key makes the hidden inputs again, so the browser's reset (which clears them) cannot leave one empty.
  const inputsKey = shallowRef(0);
  const fields = shallowReactive<Partial<Record<DatePickerPosition, SegmentedFieldHandle | undefined>>>({});
  const tracked = useDatePickerTracked();
  const state = useDatePickerValue(range, props, tracked);
  const { value, draft, mountValue, commit } = state;

  const primary = useFieldControl(
    field,
    live.element,
    () => facts.value.control,
    'gets no generated id and no description from the field, and its state does not reach the field',
    firstSegment,
  );
  // The two fields of the picker are parts of it: they claim nothing and report nothing to the FormField.
  provide(FIELD_ZONE_KEY, true);
  const participation = useFormParticipation({
    elementRef: hiddenInput,
    getValue: () => facts.value.formInputs[0]?.values[0] ?? '',
    onReset: () => {
      tracked.clear();
      inputsKey.value += 1;
      if (keyOf(value.value) !== keyOf(mountValue)) commit(mountValue, 'form-reset');
      // The value that holds now: a parent can refuse the reset, and a write of the parent updates the draft.
      showValue();
    },
  });
  const disabled = computed(() => props.disabled === true || participation.fieldsetDisabled.value);
  // By the picker itself or by its FormField. The machine reads `open`, so it cannot be asked.
  const access = computed(() =>
    resolveFormFieldState(field?.own.value, { disabled: disabled.value, readOnly: props.readonly }),
  );
  const cannotOpen = computed(() => access.value.disabled || access.value.readOnly);
  const { open, setOpen } = useDatePickerOpen(props, cannotOpen);

  const machine = computed<DatePickerMachineContext>(() => ({
    range,
    locale: locale.value,
    value: value.value,
    draft: range ? draft.value : undefined,
    startName: props.startName,
    endName: props.endName,
    labels: config.value.labels,
    fieldLabels: fieldConfig.value.labels,
    min: props.min,
    max: props.max,
    minView: range ? undefined : props.minView,
    isDateUnavailable: props.isDateUnavailable,
    dayConfig: calendarConfig.value.dayConfig,
    allowNonContiguousRanges: props.allowNonContiguousRanges,
    generatedId,
    id: props.id,
    name: props.name,
    ariaLabel: props.ariaLabel,
    ariaLabelledBy: props.ariaLabelledby,
    ariaDescribedBy: props.ariaDescribedby,
    disabled: disabled.value,
    readOnly: props.readonly,
    required: props.required,
    invalid: props.invalid === true || tracked.blocked.value,
    pending: props.pending,
    touched: props.touched ?? tracked.touched.value,
    dirty: props.dirty ?? tracked.dirty.value,
    submitted: (props.submitted ?? participation.submitted.value) || tracked.blocked.value,
    // A disabled picker shows no focus. The visit goes on until the browser takes the focus away.
    focused: tracked.focused.value && !access.value.disabled,
    hidden: props.hidden,
    open: open.value,
    field: field
      ? { ids: primary.value ? field.ids.value : undefined, state: field.own.value, hasLabel: field.hasLabel.value }
      : undefined,
  }));
  const fieldFacts = (position: DatePickerPosition) => fields[position]?.parts.value.facts ?? NO_FIELD_FACTS;
  const facts = computed(() =>
    getDatePickerFacts(
      range ? [fieldFacts('start'), fieldFacts('end')] : [fieldFacts('start')],
      range ? draft.value : null,
      machine.value,
    ),
  );
  // The description of the picker reaches each segment: the field's own ids are not given to a field.
  const describedBy = computed(
    () => getRootProps(machine.value, getDatePickerFacts([], null, machine.value))['aria-describedby'],
  );
  useUnnamedWarning(range ? 'DateRangePicker' : 'DatePicker', live.element, { fix: NAME_FIX });

  function focusSegment(position: DatePickerPosition, which: 'first' | 'last', options?: FocusOptions): void {
    const spinbuttons = fields[position]?.element()?.querySelectorAll<HTMLElement>('[role="spinbutton"]');
    if (spinbuttons === undefined || spinbuttons.length === 0) return;
    spinbuttons[which === 'first' ? 0 : spinbuttons.length - 1].focus(options);
  }
  const focus = (options?: FocusOptions): void => {
    focusSegment('start', 'first', options);
  };
  // The fields show the value again: what the user typed may not be in it.
  const showValue = (): void => {
    draft.value = createRangeDraft(value.value);
    fields.start?.reset();
    fields.end?.reset();
  };
  // The popup is a part of the picker. In a window without the focus the user is in no field.
  const isVisited = (): boolean => {
    const root = live.element.value;
    return open.value || (root?.matches(':focus-within') === true && root.ownerDocument.hasFocus());
  };
  watchTouchedReset(() => props.touched, isVisited, showValue);
  const reset = (): void => {
    tracked.clear();
    participation.clearSubmitted();
    showValue();
  };
  onMounted(() => {
    // `focus()` on the root element focuses the first segment, as the exposed method does.
    if (live.element.value) {
      Object.assign(live.element.value, { focus });
    }
  });

  const onSide = (position: DatePickerPosition, date: Date | null): void => {
    if (!range) {
      commit(date === null ? null : getPeriodStart(machine.value, date), 'user');
      return;
    }
    const join = joinRangeDraft(draft.value, position, date, value.value);
    draft.value = join.draft;
    if (join.emit) commit(join.emit.value, 'user');
  };
  const sideOf = (position: DatePickerPosition): Date | null => {
    if (range) return draft.value[position];
    return position === 'start' && value.value instanceof Date ? value.value : null;
  };

  const visit = createFocusVisit();
  const isInside = (node: EventTarget | null): boolean =>
    node instanceof Node && live.element.value?.contains(node) === true;
  /** Whether the event comes from a closed popup whose visit has ended: its exit animation can keep the focused day. */
  const isAfterVisit = (event: FocusEvent): boolean => !open.value && !visit.returns && !isInside(event.target);
  // The root and the popup both report here. The popup is modal: while it is open the focus is the picker's, wherever
  // it is, and closing decides whether the user left.
  const onFocusin = (event: FocusEvent): void => {
    if (isAfterVisit(event)) return;
    visit.enter(event, isInside, () => {
      events.focus(event);
    });
    // The closing popup takes the focus away, and not every browser tells it.
    if (!isInside(event.target)) visit.returns = true;
  };
  const onFocusout = (event: FocusEvent): void => {
    if (isAfterVisit(event)) return;
    // The popup is open, or it has just closed and its focused day was removed.
    if (open.value || (event.relatedTarget === null && !isInside(event.target))) {
      visit.returns = true;
      return;
    }
    visit.leave(event, isInside, () => {
      tracked.touched.value = true;
      if (range && value.value !== null) draft.value = createRangeDraft(value.value);
      events.blur(event);
    });
  };
  // Another `minView` or locale can remove or move the segment that has the focus, and a browser may send no `focusout`.
  watch(
    [() => props.minView, locale],
    () => {
      const active = deepActiveElement(live.element.value?.ownerDocument ?? document);
      if (tracked.focused.value && !isInside(active)) tracked.focused.value = false;
    },
    { flush: 'post' },
  );
  const onMousedown = (event: MouseEvent): void => {
    const root = live.element.value;
    if (root) focusOnPress(event, root, Array.from(root.querySelectorAll<HTMLElement>('[role="spinbutton"]')));
  };
  const onInvalid = (): void => {
    tracked.blocked.value = true;
    // The browser focuses the invalid input right after the event, so the first segment takes the focus after it.
    focusSegment('start', 'first');
    setTimeout(() => {
      focusSegment('start', 'first');
    }, 0);
  };

  const closeAfterPick = (): void => {
    if (config.value.closeOnSelect !== false) setOpen(false);
  };
  const context: DatePickerContextValue = {
    range,
    machine,
    facts,
    describedBy,
    sideModel: (position) =>
      computed({
        get: () => sideOf(position),
        set: (date) => {
          onSide(position, date);
        },
      }),
    fieldHooks: (position) => ({
      onEdge: (edge) => {
        const target = getEdgeFocus(range ? position : undefined, edge);
        if (target !== undefined) focusSegment(target.position, target.segment);
      },
      // Alt and Arrow Down open the popup.
      onKeyDown: (event) => {
        if (event.key !== 'ArrowDown' || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
          return false;
        event.preventDefault();
        setOpen(true);
        return true;
      },
      onFocus: () => {
        tracked.focused.value = true;
      },
      onBlur: () => {
        tracked.focused.value = false;
      },
    }),
    registerField: (position, handle) => {
      fields[position] = handle;
      return () => {
        if (fields[position] === handle) fields[position] = undefined;
      };
    },
    anchor: computed(() => (primary.value ? field?.inputWrapper.value : null) ?? live.element.value ?? undefined),
    onContentFocusin: onFocusin,
    onContentFocusout: onFocusout,
    onContentClosed: () => {
      if (live.element.value) visit.settle(live.element.value, isInside);
    },
    calendar: computed(() => {
      const start = value.value === null || value.value instanceof Date ? value.value : value.value.start;
      return {
        value: value.value,
        min: props.min,
        max: props.max,
        isDateUnavailable: props.isDateUnavailable,
        dayConfig: props.dayConfig,
        defaultFocusedValue: start ?? props.defaultFocusedValue,
        defaultView: props.defaultView,
        minView: range ? undefined : props.minView,
        numberOfMonths: props.numberOfMonths,
        pagedNavigation: props.pagedNavigation,
        locale: locale.value,
        allowNonContiguousRanges: props.allowNonContiguousRanges,
      };
    }),
    onPick: (next: Date | DateRange) => {
      commit(next, 'user');
      // The value that holds now, as in a form reset. It also fills a side that the user had cleared.
      draft.value = createRangeDraft(value.value);
      closeAfterPick();
    },
    onPickedAgain: closeAfterPick,
  };
  provide(DATE_PICKER_KEY, context);

  const bound = computed(() =>
    mergeProps(
      omit(attrs, 'class', ...ROOT_RESERVED),
      themeAttrs.value.root,
      omit(getRootProps(machine.value, facts.value), 'class'),
      { onFocusin, onFocusout, onMousedown },
      { class: [datePickerAnatomy.classes.root, attrs.class] },
    ),
  );
  return {
    focus,
    reset,
    element: () => live.element.value,
    bound,
    follow: (instance) => {
      live.follow(instance as Parameters<typeof live.follow>[0]);
    },
    open,
    onPopoverOpen: setOpen,
    hiddenInputs: () =>
      facts.value.formInputs.flatMap((formInput, index) =>
        formHiddenInputs({
          entries: formInput.values,
          formInput,
          form: props.form,
          autocomplete: 'off',
          generation: inputsKey.value * 2 + index,
          onInvalid,
          inputRef: index === 0 ? hiddenInput : undefined,
        }),
      ),
  };
}
