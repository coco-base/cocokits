import { computed, ref, shallowRef, watch, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import { isSameDateValue } from '@cocokits/cdk/date';
import { createRangeDraft, type DatePickerValue, type RangeDraft } from '@cocokits/machines/date-picker';
import { useDefaultModel } from '../internal/use-default-model';
import { useLockableOpen } from '../internal/use-lockable-open';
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
  /** The browser blocked a submit because a hidden input was invalid, and the value is the same since then. */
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
 * outside, or picked in the calendar, makes the draft the two sides of the value and ends the look of a blocked submit.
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
  const model = useDefaultModel(props, 'modelValue', props.defaultValue, {
    isSameValue: (a, b) => isSameDateValue(coerceValue(range, a), coerceValue(range, b)),
  });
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
      tracked.blocked.value = false;
    },
    { flush: 'sync' },
  );
  return {
    value,
    mountValue: value.value,
    draft,
    commit: (next, reason) => {
      if (reason === 'user') tracked.dirty.value = true;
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
 * read-only. It stays closed after that until the user opens it again, and that opening emits `update:open`. Only a
 * bound `open` that is `true` when the picker can open again opens it by itself.
 *
 * @param props - The open props.
 * @param cannotOpen - Whether the picker is disabled or read-only. It must not read the open state.
 * @returns The open state and its setter.
 */
export function useDatePickerOpen(props: DatePickerRootInput, cannotOpen: ComputedRef<boolean>): DatePickerOpenState {
  const { open, setOpen } = useLockableOpen(props, () => cannotOpen.value);
  return { open: computed(() => open.value && !cannotOpen.value), setOpen };
}
