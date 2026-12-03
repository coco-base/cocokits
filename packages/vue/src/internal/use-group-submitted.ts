import { onMounted, onUpdated, shallowRef, type Ref } from 'vue';
import { useFormParticipation } from '@cocokits/vue-core';

/**
 * Whether the owner form of a group of radios or checkboxes was submitted since its last reset. A group has no
 * native control of its own, so the first radio or checkbox inside it stands for it: the form owns them all.
 *
 * @param element - The root element of the group; `null` before mount.
 * @returns A ref that is `true` after a submit of the owner form and `false` after its reset.
 */
export function useGroupSubmitted(element: Readonly<Ref<HTMLElement | null>>): Readonly<Ref<boolean>> {
  const control = shallowRef<HTMLInputElement | null>(null);
  const refresh = (): void => {
    control.value =
      element.value?.querySelector<HTMLInputElement>('input[type="radio"], input[type="checkbox"]') ?? null;
  };
  onMounted(refresh);
  onUpdated(refresh);
  // Only the submit and reset facts are used: the checked state is never written, so it reads back as it is.
  return useFormParticipation({ elementRef: control, getChecked: () => control.value?.checked ?? false }).submitted;
}
