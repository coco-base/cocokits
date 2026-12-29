import { onBeforeUnmount, watch, type Ref, type ShallowRef } from 'vue';
import { deepActiveElement, focusAfterClose, isFocused, moveFocusInFrame, whenFocusLeaves } from '@cocokits/cdk/focus';
import { containsDeep } from '@cocokits/utils';

/** What {@link useSelectLeave} reads. */
export interface SelectLeaveOptions {
  /** The trigger element. */
  readonly triggerElement: Readonly<ShallowRef<HTMLElement | null>>;
  /** The content element, portaled out of the trigger; `null` while the list is closed. It holds the search. */
  readonly contentElement: Readonly<Ref<HTMLElement | null>>;
  /** The search input; `null` while it is not rendered. */
  readonly searchElement: Readonly<ShallowRef<HTMLElement | null>>;
  /** Whether the focus is in the Select. */
  readonly focused: Ref<boolean>;
  /** Set to `true` when the focus leaves. */
  readonly touched: Ref<boolean>;
  /** The `emit` of the root: it emits `blur` once when the focus leaves the trigger and the content together. */
  readonly emit: (name: 'blur', event: FocusEvent) => void;
  /** Whether the list is open. */
  readonly isOpen: Readonly<Ref<boolean>>;
  /** Whether the Select is disabled, by itself or by its field, so that its trigger cannot take the focus. */
  readonly isDisabled: () => boolean;
  /** The focus went from the search to another part of the page and no press is being decided. */
  readonly onSearchBlur: (event: FocusEvent) => void;
}

/** What {@link useSelectLeave} returns. */
export interface SelectLeave {
  /** Hears the `blur` of the trigger. */
  readonly onTriggerBlur: (event: FocusEvent) => void;
  /**
   * Keeps the focus in the search while the user presses the trigger. WebKit gives it to the page, and the click would
   * find a closed list and open it again.
   */
  readonly onTriggerPress: (event: MouseEvent) => void;
  /**
   * Moves a focus in the list to the trigger at once. The browser then moves it on from there: to the next Tab stop, or
   * to what the user pressed.
   */
  readonly passFocus: () => void;
  /**
   * Moves the focus to the trigger when the list closes, while the search is still in the document: Chromium reports a
   * leave for a focused element that is removed. A handler of the app that has moved it to another element keeps it
   * there. `byKey` is whether a key closed the list.
   */
  readonly returnFocus: (byKey: boolean) => void;
  /** The element of the Select that holds the focus, else the one that gets it back when a press is refused. */
  readonly focusHolder: () => HTMLElement | null;
  /** Waits with the report of a leave while a press outside is being decided: a refused press gives the focus back. */
  readonly holdFocusOut: (held: boolean) => void;
  /** Whether a press outside is being decided. */
  readonly isFocusOutHeld: () => boolean;
}

/**
 * Tells when the focus leaves the Select: the trigger and the content (the search included) are one place for the
 * focus, so a move between them is no leave. This composable listens on the content itself, which is portaled out of
 * the root.
 *
 * A lock or an owner that closes the list takes the search away. The trigger then gets the focus, and the visit goes
 * on. The trigger of a disabled Select cannot take it, so the visit ends.
 *
 * @internal
 * @param options - The elements, the facts of the focus and what to emit.
 * @returns The handler of the trigger and what the dismiss layer of the list needs.
 */
export function useSelectLeave(options: SelectLeaveOptions): SelectLeave {
  const { triggerElement, contentElement, searchElement, focused, touched, emit, isOpen } = options;
  let held = false;
  let leftWhileHeld: FocusEvent | null = null;

  const isInside = (node: EventTarget | null): boolean =>
    node instanceof Node &&
    [triggerElement.value, contentElement.value].some((part) => part !== null && containsDeep(part, node));
  /** The focused element while it is in the list. */
  const focusInList = (): HTMLElement | null => {
    const content = contentElement.value;
    const active = content && deepActiveElement(content.ownerDocument);
    return active && containsDeep(content, active) ? (active as HTMLElement) : null;
  };
  const leave = (event: FocusEvent): void => {
    focused.value = false;
    touched.value = true;
    emit('blur', event);
  };

  const onFocusin = (): void => {
    focused.value = true;
  };
  const onFocusout = (event: FocusEvent): void => {
    const { target } = event;
    // The window lost the focus and the element keeps it: no part of the Select was left.
    if (event.relatedTarget === null && target instanceof Element && isFocused(target)) return;
    whenFocusLeaves(event, isInside, () => {
      if (held) {
        leftWhileHeld = event;
        return;
      }
      if (target === searchElement.value) options.onSearchBlur(event);
      leave(event);
    });
  };

  // Before the render that takes the search away: Firefox and WebKit send no event for a removed element.
  watch(isOpen, (open) => {
    const active = open ? null : focusInList();
    if (!active) return;
    if (options.isDisabled()) active.blur();
    else {
      moveFocusInFrame(triggerElement.value, () => {
        focusAfterClose(triggerElement.value, false);
      });
    }
  });
  const stop = watch(
    contentElement,
    (element, _before, onCleanup) => {
      if (!element) return;
      element.addEventListener('focusin', onFocusin);
      element.addEventListener('focusout', onFocusout);
      onCleanup(() => {
        element.removeEventListener('focusin', onFocusin);
        element.removeEventListener('focusout', onFocusout);
      });
    },
    { flush: 'post', immediate: true },
  );
  onBeforeUnmount(stop);

  return {
    onTriggerBlur: (event) => {
      // With no new element the trigger is left, as any control. Only the search takes the focus on purpose.
      if (event.relatedTarget === null && !(isOpen.value && searchElement.value)) leave(event);
      else {
        whenFocusLeaves(event, isInside, () => {
          leave(event);
        });
      }
    },
    onTriggerPress: (event) => {
      if (focusInList()) event.preventDefault();
    },
    passFocus: () => {
      if (focusInList()) focusAfterClose(triggerElement.value, false);
    },
    returnFocus: (byKey) => {
      const trigger = triggerElement.value;
      const active = trigger && deepActiveElement(trigger.ownerDocument);
      if (!active || active === trigger.ownerDocument.body || focusInList()) focusAfterClose(trigger, byKey);
    },
    focusHolder: () => {
      const trigger = triggerElement.value;
      const inList = focusInList();
      if (inList || (trigger && isFocused(trigger))) return inList ?? trigger;
      return searchElement.value ?? trigger;
    },
    holdFocusOut: (next) => {
      held = next;
      const event = leftWhileHeld;
      if (next || !event) return;
      leftWhileHeld = null;
      const doc = triggerElement.value?.ownerDocument;
      if (doc && !isInside(deepActiveElement(doc))) leave(event);
    },
    isFocusOutHeld: () => held,
  };
}
