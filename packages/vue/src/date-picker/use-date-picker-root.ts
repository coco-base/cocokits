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
import { FIELD_ZONE_KEY, useFieldControl } from '../internal/use-field-control';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { useDatePickerConfig } from './date-picker.config';
import { DATE_PICKER_KEY, type DatePickerContextValue } from './date-picker.context';
import { NO_FIELD_FACTS, type DatePickerRootInput } from './date-picker-values';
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
  // `reset()` clears the submitted fact until the form is submitted again.
  const submittedCleared = shallowRef(false);
  const fields = shallowReactive<Partial<Record<DatePickerPosition, SegmentedFieldHandle | undefined>>>({});
  const tracked = useDatePickerTracked();
  const state = useDatePickerValue(range, props, tracked);
  const { value, draft, mountValue, commit } = state;

  const primary = useFieldControl(
    field,
    live.element,
    () => facts.value.control,
    'gets no generated id and no description from the field, and its state does not reach the field',
  );
  // The two fields of the picker are parts of it: they claim nothing and report nothing to the FormField.
  provide(FIELD_ZONE_KEY, true);
  const participation = useFormParticipation({
    elementRef: hiddenInput,
    getValue: () => facts.value.formInputs[0]?.values[0] ?? '',
    onReset: () => {
      tracked.clear();
      inputsKey.value += 1;
      draft.value = createRangeDraft(mountValue);
      commit(mountValue, 'form-reset');
      fields.start?.reset();
      fields.end?.reset();
    },
  });
  watch(participation.submits, () => {
    submittedCleared.value = false;
  });
  const disabled = computed(() => props.disabled === true || participation.fieldsetDisabled.value);
  // By the picker itself or by its FormField. The machine reads `open`, so it cannot be asked.
  const cannotOpen = computed(() => {
    const state = resolveFormFieldState(field?.own.value, { disabled: disabled.value, readOnly: props.readonly });
    return state.disabled || state.readOnly;
  });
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
    submitted: (props.submitted ?? (participation.submitted.value && !submittedCleared.value)) || tracked.blocked.value,
    focused: tracked.focused.value,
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
  const reset = (): void => {
    tracked.clear();
    submittedCleared.value = true;
    draft.value = createRangeDraft(value.value);
    fields.start?.reset();
    fields.end?.reset();
  };
  onMounted(() => {
    // A press on the box of a FormField focuses the first segment.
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

  // The popup is in the overlay container, not in the root: it is found by its class and the id the trigger names.
  const inContent = (node: EventTarget | null): boolean => {
    if (!(node instanceof Element)) return false;
    const popup = node.closest(`.${datePickerAnatomy.classes.content}`);
    const trigger = live.element.value?.querySelector(`.${datePickerAnatomy.classes.trigger}`);
    return popup !== null && popup.id === trigger?.getAttribute('aria-controls');
  };
  const isInside = (node: EventTarget | null): boolean =>
    (node instanceof Node && live.element.value?.contains(node) === true) || inContent(node);
  // Focus coming back from a closed popup has no related target, so a visit is told by this flag, not by the target.
  let visiting = false;
  const onFocusin = (event: FocusEvent): void => {
    if (visiting || isInside(event.relatedTarget)) return;
    visiting = true;
    events.focus(event);
  };
  // Focus moving between the segments, the trigger and the popup is not leaving the picker.
  const onFocusout = (event: FocusEvent): void => {
    if (isInside(event.relatedTarget)) return;
    // The popup closing removes the focused day; focus then returns to the trigger.
    if (event.relatedTarget === null && inContent(event.target)) return;
    tracked.touched.value = true;
    if (range && value.value !== null) draft.value = createRangeDraft(value.value);
    visiting = false;
    events.blur(event);
  };
  // A press on the box: in the root, but not on a segment or a button. The popup is outside the root.
  const isBoxPress = (event: MouseEvent): boolean => {
    const target = event.target as Element;
    return live.element.value?.contains(target) === true && target.closest('button, [role="spinbutton"]') === null;
  };
  // A press on the box takes no focus off a segment, so it is not leaving the picker.
  const onMousedown = (event: MouseEvent): void => {
    if (!disabled.value && isBoxPress(event)) event.preventDefault();
  };
  const onClick = (event: MouseEvent): void => {
    if (isBoxPress(event)) focusSegment('start', 'first');
  };
  const onInvalid = (): void => {
    tracked.blocked.value = true;
    // The browser focuses the invalid input right after the event, so the first segment takes the focus after it.
    focusSegment('start', 'first');
    setTimeout(() => {
      focusSegment('start', 'first');
    }, 0);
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
    onContentFocusout: onFocusout,
    calendar: computed(() => {
      const start = value.value === null || value.value instanceof Date ? value.value : value.value.start;
      return {
        value: value.value,
        min: props.min,
        max: props.max,
        isDateUnavailable: props.isDateUnavailable,
        dayConfig: props.dayConfig,
        defaultPlaceholder: start ?? props.defaultPlaceholder,
        defaultView: props.defaultView,
        minView: range ? undefined : props.minView,
        numberOfMonths: props.numberOfMonths,
        pagedNavigation: props.pagedNavigation,
        locale: locale.value,
        allowNonContiguousRanges: props.allowNonContiguousRanges,
      };
    }),
    onPick: (next: Date | DateRange) => {
      draft.value = createRangeDraft(next);
      commit(next, 'user');
      if (config.value.closeOnSelect !== false) setOpen(false);
    },
  };
  provide(DATE_PICKER_KEY, context);

  const bound = computed(() =>
    mergeProps(
      omit(attrs, 'class', ...ROOT_RESERVED),
      themeAttrs.value.root,
      omit(getRootProps(machine.value, facts.value), 'class'),
      { onFocusin, onFocusout, onMousedown, onClick },
      { class: [datePickerAnatomy.classes.root, attrs.class] },
    ),
  );
  return {
    focus,
    reset,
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
