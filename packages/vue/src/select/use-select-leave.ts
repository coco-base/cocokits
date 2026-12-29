import { onBeforeUnmount, watch, type Ref, type ShallowRef } from 'vue';
import { deepActiveElement, moveFocusInFrame } from '@cocokits/cdk/focus';

/** What {@link useSelectLeave} reads. */
export interface SelectLeaveOptions {
  /** The trigger element. */
  readonly triggerElement: Readonly<ShallowRef<HTMLElement | null>>;
  /** The content element, portaled out of the trigger; `null` while the list is closed. It holds the search. */
  readonly contentElement: Readonly<Ref<HTMLElement | null>>;
  /** Set to `true` when the focus leaves. */
  readonly touched: Ref<boolean>;
  /** The `emit` of the root: it emits `blur` once when the focus leaves the trigger and the content together. */
  readonly emit: (name: 'blur', event: FocusEvent) => void;
  /** Whether the Select reacts to the user. When it stops, the list closes and its search goes away. */
  readonly interactive: Readonly<Ref<boolean>>;
  /** Whether the Select is disabled, so the trigger cannot take the focus of the search. */
  readonly isLeft: () => boolean;
  /** Moves the focus to the trigger. */
  readonly focusTrigger: () => void;
}

/**
 * Tells when the focus leaves the Select: the trigger and the content (the search included) are one place for the
 * focus, so a move between them is no leave. The trigger reports through the returned function; this composable
 * listens on the content itself, which is portaled out of the root.
 *
 * A lock takes the search away. A read-only Select then gives its focus to the trigger, and the visit goes on. A
 * disabled Select ends the visit.
 *
 * @internal
 * @param options - The trigger, the content, the touched flag and what to emit.
 * @returns The function the trigger calls with its `blur` event.
 */
export function useSelectLeave({
  triggerElement,
  contentElement,
  touched,
  emit,
  interactive,
  isLeft,
  focusTrigger,
}: SelectLeaveOptions): (event: FocusEvent) => void {
  const leave = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    const inside =
      next instanceof Node && [triggerElement.value, contentElement.value].some((part) => part?.contains(next));
    if (inside) return;
    touched.value = true;
    emit('blur', event);
  };
  // Before the render that takes the search away: Firefox and WebKit send no event for a removed element.
  watch(interactive, (isInteractive) => {
    const content = contentElement.value;
    const active = content && deepActiveElement(content.ownerDocument);
    if (isInteractive || !active || !content.contains(active)) return;
    if (isLeft()) (active as HTMLElement).blur();
    else moveFocusInFrame(triggerElement.value, focusTrigger);
  });
  const stop = watch(
    contentElement,
    (element, _before, onCleanup) => {
      if (!element) return;
      element.addEventListener('focusout', leave);
      onCleanup(() => {
        element.removeEventListener('focusout', leave);
      });
    },
    { flush: 'post', immediate: true },
  );
  onBeforeUnmount(stop);
  return leave;
}
