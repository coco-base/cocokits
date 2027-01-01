import { computed, onMounted, watch, type ComputedRef } from 'vue';
import { useDefaultModel } from './use-default-model';

/** The open props of an overlay root. */
interface OpenProps {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
}

/** What {@link useLockableOpen} returns. */
export interface LockableOpen {
  /** Whether the overlay is open. It is `false` at once when the lock comes. */
  readonly open: ComputedRef<boolean>;
  /** Opens or closes, and emits `update:open`. It does nothing without a change, or for an opening while locked. */
  readonly setOpen: (next: boolean) => void;
}

/**
 * The open state of an overlay that a lock (disabled, read-only, nothing to show) closes, bound or not. The close emits
 * `update:open` with `false` once, and so does an `open` that the parent sets to `true` during the lock. An overlay that
 * is locked in its first render closes without an emit, because it was never shown.
 *
 * After the lock the overlay stays closed, also when the parent still passes `true`. The user opens it again, or the
 * parent does with a changed `open`.
 *
 * @internal
 * @param props - The props of the root.
 * @param locked - Whether the overlay cannot open now.
 * @returns The open state and its setter.
 */
export function useLockableOpen(props: OpenProps, locked: () => boolean): LockableOpen {
  let isMounted = false;
  const model = useDefaultModel(props, 'open', props.defaultOpen, { isSilent: () => !isMounted });
  // A bound `open` of `undefined` is closed too, so a write of `false` over it is no change.
  const isOpen = computed(() => model.value === true);
  const setOpen = (next: boolean): void => {
    if (next !== isOpen.value && !(next && locked())) model.value = next;
  };
  const closeWhenLocked = (): void => {
    if (locked()) setOpen(false);
  };
  // A disabled `fieldset` is known only after the mount.
  onMounted(() => {
    closeWhenLocked();
    isMounted = true;
  });
  // Before the render, so a parent that locks and closes in one render has passed both and gets no report.
  watch([locked, isOpen], closeWhenLocked);
  return { open: computed(() => isOpen.value && !locked()), setOpen };
}
