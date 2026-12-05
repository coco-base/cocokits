import { watch, type Ref, type ShallowRef, type WatchSource } from 'vue';

/**
 * Drops the rejection of a blocked submit when it is over: the value changed, or the owner resets what it passes
 * (`touched` or `submitted` goes from `true` back to `false`), as an author does with a Reset button while the value
 * stays the same.
 *
 * @param rejected - The flag of the rejection.
 * @param value - The model of the Select.
 * @param flags - The `touched` and `submitted` the owner passes.
 */
export function watchRejectionReset(
  rejected: Ref<boolean>,
  value: WatchSource,
  flags: () => readonly (boolean | undefined)[],
): void {
  watch(value, () => {
    rejected.value = false;
  });
  watch(flags, (next, prev) => {
    if (next.some((flag, index) => prev[index] === true && flag === false)) rejected.value = false;
  });
}

/**
 * Takes the `invalid` event of the hidden input of a Select: the trigger shows the state and the browser's message
 * until the value changes.
 *
 * @param event - The `invalid` event of the hidden input.
 * @param rejected - The flag of the rejection; set to `true`.
 * @param rejection - The message of the browser; set from the input.
 * @param triggerElement - The trigger, which takes the focus back from the invalid input.
 */
export function rejectSubmit(
  event: Event,
  rejected: Ref<boolean>,
  rejection: Ref<string>,
  triggerElement: Readonly<ShallowRef<HTMLElement | null>>,
): void {
  rejected.value = true;
  rejection.value = (event.target as HTMLInputElement).validationMessage;
  // The browser focuses the invalid input right after the event, so the trigger takes the focus back after it.
  triggerElement.value?.focus();
  setTimeout(() => {
    triggerElement.value?.focus();
  }, 0);
}
