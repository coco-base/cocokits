import { onMounted, onUpdated, shallowRef, type Ref } from 'vue';
import { useFormParticipation } from '@cocokits/vue-core';

/**
 * Whether the owner form of a group of radios or checkboxes was submitted since its last reset. A group has no
 * native control of its own, so the first radio or checkbox inside it stands for it: the form owns them all. A
 * native reset of the form clears it. A `submitted` the author passes to the group wins over it.
 *
 * @param element - The root element of the group; `null` before mount.
 * @param onReset - Called when the owner form is reset, so the group clears what else it tracks.
 * @returns Whether the owner form was submitted.
 */
export function useGroupSubmitted(
  element: Readonly<Ref<HTMLElement | null>>,
  onReset?: () => void,
): Readonly<Ref<boolean>> {
  const control = shallowRef<HTMLInputElement | null>(null);
  const refresh = (): void => {
    control.value =
      element.value?.querySelector<HTMLInputElement>('input[type="radio"], input[type="checkbox"]') ?? null;
  };
  onMounted(refresh);
  onUpdated(refresh);
  // Only the submit and reset facts are used: the checked state is never written, so it reads back as it is.
  return useFormParticipation({
    elementRef: control,
    getChecked: () => control.value?.checked ?? false,
    onReset,
  }).submitted;
}
