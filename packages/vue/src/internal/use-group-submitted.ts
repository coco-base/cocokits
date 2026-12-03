import { computed, nextTick, onMounted, onUpdated, ref, shallowRef, watch, type Ref, type WatchSource } from 'vue';
import { useFormParticipation } from '@cocokits/vue-core';

/** What {@link useGroupSubmitted} returns. */
export interface GroupSubmitted {
  /** Whether the owner form was submitted since its last reset, and nobody has started over since. */
  readonly submitted: Readonly<Ref<boolean>>;
  /** Forgets the submit until the form is submitted again. */
  readonly clear: () => void;
  /** Runs `write`, a write of the model by the group itself (a click of the user): it does not start over. */
  readonly ownWrite: (write: () => void) => void;
}

/**
 * Whether the owner form of a group of radios or checkboxes was submitted since its last reset. A group has no
 * native control of its own, so the first radio or checkbox inside it stands for it: the form owns them all.
 *
 * A group has no `submitted` prop, so an author's Reset button (`type="button"`) cannot say "not submitted". The
 * group starts over, as the single controls do when told `submitted` is `false`, when the model changes by anything
 * but its own write: the owner set the value from outside.
 *
 * @param element - The root element of the group; `null` before mount.
 * @param model - The model of the group.
 * @param onStartOver - Called when the owner set the model from outside, after `submitted` was cleared.
 * @returns The submitted ref, `clear`, and `ownWrite`.
 */
export function useGroupSubmitted(
  element: Readonly<Ref<HTMLElement | null>>,
  model: WatchSource,
  onStartOver?: () => void,
): GroupSubmitted {
  const control = shallowRef<HTMLInputElement | null>(null);
  const refresh = (): void => {
    control.value =
      element.value?.querySelector<HTMLInputElement>('input[type="radio"], input[type="checkbox"]') ?? null;
  };
  onMounted(refresh);
  onUpdated(refresh);
  // Only the submit and reset facts are used: the checked state is never written, so it reads back as it is.
  const participation = useFormParticipation({
    elementRef: control,
    getChecked: () => control.value?.checked ?? false,
  });
  // A new submit counts again.
  const cleared = ref(false);
  watch(participation.submits, () => {
    cleared.value = false;
  });
  const clear = (): void => {
    cleared.value = true;
  };

  let own = false;
  watch(
    model,
    () => {
      if (own) return;
      clear();
      onStartOver?.();
    },
    { flush: 'sync' },
  );
  const ownWrite = (write: () => void): void => {
    own = true;
    write();
    // The parent applies the write in the flush that follows; the flag ends after it, also when it refuses.
    void nextTick(() => {
      own = false;
    });
  };

  return { submitted: computed(() => participation.submitted.value && !cleared.value), clear, ownWrite };
}
