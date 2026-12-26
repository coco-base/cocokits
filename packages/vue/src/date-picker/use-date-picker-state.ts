import { computed, getCurrentInstance, ref, shallowRef, watch, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import { isPropWritten } from '@cocokits/vue-core';
import { createRangeDraft, type DatePickerValue, type RangeDraft } from '@cocokits/machines/date-picker';
import { useDefaultModel } from '../internal/use-default-model';
import { coerceValue, keyOf, type DatePickerRootInput } from './date-picker-values';

/** Why a value was set: the user typed or picked, or the form was reset. */
type CommitReason = 'user' | 'form-reset';

/** The facts the picker tracks itself. */
export interface DatePickerTracked {
  /** Focus is in a segment. */
  readonly focused: Ref<boolean>;
  /** Focus left the picker. */
  readonly touched: Ref<boolean>;
  /** The user changed the value. */
  readonly dirty: Ref<boolean>;
  /** The browser blocked a submit because a hidden input was invalid. */
  readonly blocked: Ref<boolean>;
  /** Nothing is touched, dirty or blocked: a reset. */
  readonly clear: () => void;
}

/** What {@link useDatePickerValue} returns. */
export interface DatePickerValueState {
  /** The value now. */
  readonly value: ComputedRef<DatePickerValue>;
  /** The value at mount: a form reset restores it. */
  readonly mountValue: DatePickerValue;
  /** What each field of a range picker reported last. */
  readonly draft: ShallowRef<RangeDraft>;
  /** Sets the value and reports it. */
  readonly commit: (next: DatePickerValue, reason: CommitReason) => void;
}

/**
 * The facts a picker tracks: focus, touched, dirty and a blocked submit.
 *
 * @returns The facts.
 */
export function useDatePickerTracked(): DatePickerTracked {
  const focused = ref(false);
  const touched = ref(false);
  const dirty = ref(false);
  const blocked = ref(false);
  return {
    focused,
    touched,
    dirty,
    blocked,
    clear: () => {
      touched.value = false;
      dirty.value = false;
      blocked.value = false;
    },
  };
}

/**
 * The value of a picker, controlled or not, and the draft of the two fields of a range picker. A value written from
 * outside, or picked in the calendar, makes the draft the two sides of the value.
 *
 * @param range - `true` for a range picker.
 * @param props - The value props.
 * @param tracked - The facts the user's change touches.
 * @returns The value, the draft and how to commit.
 */
export function useDatePickerValue(
  range: boolean,
  props: DatePickerRootInput,
  tracked: DatePickerTracked,
): DatePickerValueState {
  const model = useDefaultModel(props, 'modelValue', props.defaultValue);
  // A computed that keeps its previous object while the day or both days are the same instant.
  const value = computed<DatePickerValue>((previous) => {
    const next = coerceValue(range, model.value);
    return previous !== undefined && keyOf(previous) === keyOf(next) ? previous : next;
  });
  const draft = shallowRef<RangeDraft>(createRangeDraft(value.value));
  watch(
    () => keyOf(value.value),
    () => {
      draft.value = createRangeDraft(value.value);
    },
    { flush: 'sync' },
  );
  return {
    value,
    mountValue: value.value,
    draft,
    commit: (next, reason) => {
      if (reason === 'user') {
        tracked.dirty.value = true;
        tracked.blocked.value = false;
      }
      model.value = next;
    },
  };
}

/** What {@link useDatePickerOpen} returns. */
export interface DatePickerOpenState {
  /** Whether the popup is open: the model, unless the picker cannot open it now. */
  readonly open: ComputedRef<boolean>;
  /** Opens or closes the popup as the user asked. An open that the picker cannot do is ignored. */
  readonly setOpen: (next: boolean) => void;
}

/**
 * The open state of the popup, bound or not. The popup closes, without an emit, while the picker is disabled or
 * read-only. Without a bound `open` it stays closed after that until the user opens it again, and that opening emits
 * `update:open`. A bound `open` that is still `true` opens it again.
 *
 * @param props - The open props.
 * @param cannotOpen - Whether the picker is disabled or read-only.
 * @returns The open state and its setter.
 */
export function useDatePickerOpen(props: DatePickerRootInput, cannotOpen: ComputedRef<boolean>): DatePickerOpenState {
  const instance = getCurrentInstance();
  const model = useDefaultModel(props, 'open', props.defaultOpen);
  // The model still holds `true`, but the lock closed the popup.
  const closedByState = shallowRef(false);
  const open = computed(() => model.value === true && !closedByState.value && !cannotOpen.value);
  watch(
    cannotOpen,
    (blocked) => {
      if (blocked && model.value === true && !isPropWritten(instance, 'open')) closedByState.value = true;
    },
    { immediate: true, flush: 'sync' },
  );
  return {
    open,
    setOpen: (next) => {
      if ((next && cannotOpen.value) || next === open.value) return;
      const stale = closedByState.value && model.value === next;
      closedByState.value = false;
      // The model holds `next` already, so writing it would emit nothing.
      if (stale) instance?.emit('update:open', next);
      else model.value = next;
    },
  };
}
