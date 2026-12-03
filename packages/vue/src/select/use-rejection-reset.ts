import { watch, type Ref, type WatchSource } from 'vue';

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
