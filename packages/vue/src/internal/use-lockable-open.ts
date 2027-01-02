import { computed, getCurrentInstance, onMounted, shallowRef, watch, type ComputedRef, type Ref } from 'vue';
import { isPropWritten } from '@cocokits/vue-core';
import { isFieldsetDisabled } from './is-fieldset-disabled';
import { useDefaultModel } from './use-default-model';

/** The open props of an overlay root. */
interface OpenProps {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
}

/** A lock that the overlay hears of one render late: a `fieldset`, or a part inside the overlay root. */
export interface LateLock {
  /** Whether it locks, as far as the overlay has heard. Reactive. */
  readonly known: () => boolean;
  /** Whether it locks now, read after a render or in an event. */
  readonly now: () => boolean;
}

/**
 * The lock of a `fieldset` around a control.
 *
 * @internal
 * @param known - Whether the control has heard that its `fieldset` disables it.
 * @param element - The element of the control.
 * @returns The lock, for {@link useLockableOpen}.
 */
export const fieldsetLock = (known: Readonly<Ref<boolean>>, element: Readonly<Ref<HTMLElement | null>>): LateLock => ({
  known: () => known.value,
  now: () => isFieldsetDisabled(element.value),
});

/** How a lock of {@link useLockableOpen} starts and ends. */
export interface LockableOpenOptions {
  /** A second lock that is heard of late. */
  readonly late?: LateLock | undefined;
  /**
   * Whether the overlay starts again with the `open` or `defaultOpen` of the parent when the lock ends, without an
   * emit. A submenu does, because each opening of its menu starts it anew. An item or a press outside closes it just
   * before its menu, so that close counts as the one that the lock emits.
   */
  readonly isNewAfterLock?: boolean | undefined;
}

/** What {@link useLockableOpen} returns. */
export interface LockableOpen {
  /** Whether the overlay is open. It is `false` at once when the lock comes. */
  readonly open: ComputedRef<boolean>;
  /** Opens or closes, and emits `update:open`. It does nothing without a change, or for an opening while locked. */
  readonly setOpen: (next: boolean) => void;
}

/**
 * The open state of an overlay that a lock (disabled, read-only, nothing to show) closes, bound or not. An overlay that
 * is locked in its first render closes without an emit, because it was never shown.
 *
 * Each lock emits `update:open` with `false` once: when it closes the overlay, or when the parent opens the overlay
 * during the lock. Later openings in the same lock are refused without an emit, because a parent that opens again after
 * each one would loop. When the parent still passes such an `open` at the end of the lock, `false` is emitted then. An
 * opening that comes in one render with the end of the lock is not refused.
 *
 * After the lock the overlay stays closed, also when the parent still passes `true`. The user opens it again, or the
 * parent does with a changed `open`.
 *
 * @internal
 * @param props - The props of the root.
 * @param locked - Whether the overlay cannot open now. Reactive.
 * @param options - A lock that is heard of late, and how the overlay starts after a lock.
 * @returns The open state and its setter.
 */
export function useLockableOpen(
  props: OpenProps,
  locked: () => boolean,
  { late, isNewAfterLock = false }: LockableOpenOptions = {},
): LockableOpen {
  const instance = getCurrentInstance();
  // Nothing is emitted before the mount.
  let isSilent = true;
  // Whether the parent has heard of the current lock, and whether the lock refused an opening after that.
  let isTold = false;
  let hasUntold = false;
  // Whether the overlay closed by itself just before its lock, and nothing was rendered since.
  let hasJustClosed = false;
  const closings = shallowRef(0);
  const model = useDefaultModel(props, 'open', props.defaultOpen, { isSilent: () => isSilent });
  // A bound `open` of `undefined` is closed too, so a write of `false` over it is no change.
  const isOpen = computed(() => model.value === true);
  const isLocked = (): boolean => locked() || late?.known() === true;
  const isLockedNow = (): boolean => locked() || late?.now() === true;

  const setSilently = (next: boolean): void => {
    if (next === isOpen.value) return;
    const wasSilent = isSilent;
    isSilent = true;
    model.value = next;
    isSilent = wasSilent;
  };
  const closeByLock = (): void => {
    // Before the mount the overlay was never shown, so the parent hears nothing and a later opening is the first one.
    if (isTold || isSilent) {
      hasUntold = isTold;
      setSilently(false);
    } else {
      isTold = true;
      model.value = false;
    }
  };
  const setOpen = (next: boolean): void => {
    if (next === isOpen.value || (next && isLocked())) return;
    // A blur can come before the overlay knows of its lock: this close is the one that the lock emits.
    if (!next && isLockedNow()) {
      closeByLock();
      return;
    }
    hasJustClosed = isNewAfterLock && !next;
    // The watcher must hear of it, also when the parent answers with its first `true`.
    if (hasJustClosed) closings.value += 1;
    model.value = next;
  };
  const endLock = (wasLocked: boolean): void => {
    const isLate = hasUntold && !isOpen.value && props.open === true;
    hasUntold = false;
    // A blur can close the overlay before the lock is known, so a closed overlay without a lock forgets nothing.
    if (wasLocked || isOpen.value) isTold = false;
    if (!wasLocked) return;
    if (isNewAfterLock) setSilently((isPropWritten(instance, 'open') ? props.open : props.defaultOpen) === true);
    else if (isLate) instance?.emit('update:open', false);
  };

  // A disabled `fieldset` is known only after the mount.
  onMounted(() => {
    if (isLocked()) setSilently(false);
    isSilent = false;
  });
  // After the render, so a parent that changes the lock and `open` in one render has passed both.
  watch(
    // A parent that answers a close with its first `true` opens before this runs again. The count shows the change.
    [isLocked, isOpen, closings],
    ([isLockedNext, isOpenNext], [wasLocked]) => {
      if (hasJustClosed && isLockedNext && !wasLocked) isTold = true;
      hasJustClosed = false;
      if (!isLockedNext) endLock(wasLocked);
      // A late lock that has ended already refuses nothing: its end is heard of next.
      else if (isOpenNext && (!wasLocked || isLockedNow())) {
        closings.value += 1;
        closeByLock();
      }
    },
    { flush: 'post' },
  );
  return { open: computed(() => isOpen.value && !isLocked()), setOpen };
}
