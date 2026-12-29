import { computed, getCurrentInstance, shallowRef, watch, type ComputedRef } from 'vue';
import { useDefaultModel } from './use-default-model';

/** The open props of an overlay root. */
interface OpenProps {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
}

/** What {@link useLockableOpen} returns. */
export interface LockableOpen {
  /** The open state after a close by a lock. A bound `open` of `true` stays `true` here also while locked. */
  readonly open: ComputedRef<boolean>;
  /**
   * Opens or closes for the user and emits `update:open`. It does nothing without a change, or for an opening while
   * locked. `shown` is the state the user sees, when a request before the next render already changed it.
   */
  readonly setOpen: (next: boolean, shown?: boolean) => void;
  /** Closes as a lock does, for a blur that comes before the overlay knows that its `fieldset` is disabled. */
  readonly closeQuietly: () => void;
}

/**
 * The open state of an overlay that a lock (disabled, read-only, nothing to show) closes, bound or not. The lock closes
 * without an emit, because no user caused it. After the lock the overlay stays closed until the user opens it again,
 * and that opening emits `update:open`. Only a bound `open` that is still `true` opens it again by itself.
 *
 * @internal
 * @param props - The props of the root.
 * @param locked - Whether the overlay cannot open now.
 * @returns The open state and its setter.
 */
export function useLockableOpen(props: OpenProps, locked: () => boolean): LockableOpen {
  const instance = getCurrentInstance();
  const model = useDefaultModel(props, 'open', props.defaultOpen);
  // The model still holds `true`, but the lock closed the overlay: a write to the model would emit.
  const closedByLock = shallowRef(false);
  const open = computed(() => model.value === true && (props.open === true || !closedByLock.value));
  const closeQuietly = (): void => {
    if (model.value === true) closedByLock.value = true;
  };
  watch(
    locked,
    (isLocked) => {
      if (isLocked) closeQuietly();
    },
    { immediate: true, flush: 'sync' },
  );
  return {
    open,
    closeQuietly,
    setOpen: (next, shown = open.value) => {
      if ((next && locked()) || next === shown) return;
      const stale = closedByLock.value && model.value === next;
      closedByLock.value = false;
      // The model holds `next` already, so a write to it would emit nothing.
      if (stale) instance?.emit('update:open', next);
      else model.value = next;
    },
  };
}
