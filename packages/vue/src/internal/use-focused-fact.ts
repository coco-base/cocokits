import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
  type ShallowRef,
} from 'vue';
import { isFocused, scheduleFocus } from '@cocokits/cdk/focus';
import type { FormFieldContextValue } from './form-field-context';

/**
 * Sends the blur that Firefox and WebKit do not report: they send no event when the focused element is removed, or
 * moved in the page, in the render that disables it. Chromium reports both, and all three report an element that is
 * only disabled. The element gets `blur` and `focusout`, so every handler, the author's too, runs once as after Tab.
 *
 * It looks two frames after the lock, because a browser that does report takes the focus after a frame. When the
 * control is enabled again before the focus is lost, the visit goes on. A new visit ends a lost one first.
 *
 * @internal
 * @param elementRef - The element that has or holds the focus.
 * @param isDisabled - Whether the control is disabled. A focused element that goes away meanwhile ends the visit too.
 * @returns Whether the element that has the focus is disabled, also when only this one element of the control is.
 */
export function useLostFocus(
  elementRef: Readonly<Ref<Element | null>>,
  isDisabled: () => boolean,
): Readonly<ShallowRef<boolean>> {
  // The element whose blur is still to come, and whether it was disabled since its focus.
  let held: Element | null = null;
  const isHeldLocked = shallowRef(false);
  let observer: MutationObserver | undefined;
  let cancelCheck: (() => void) | undefined;

  const hold = (target: Element | null): void => {
    held = target;
    isHeldLocked.value = false;
    observer?.disconnect();
    if (target === null) return;
    // An item can be disabled while nothing changes for its group: Firefox, a chip disabled while its list is moved.
    observer ??= new MutationObserver(look);
    observer.observe(target, { attributeFilter: ['disabled'] });
  };
  const endVisit = (): void => {
    const target = held;
    hold(null);
    // An element that left the control reaches no handler, so the root tells it: the remove button of a chip. A
    // control that a KeepAlive put away still holds the element, and all the hooks around it hear the one event.
    const sender = elementRef.value?.contains(target) ? target : elementRef.value;
    if (sender === target) sender?.dispatchEvent(new FocusEvent('blur', { composed: true }));
    sender?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
  };
  const checkLater = (doc: Document): void => {
    cancelCheck?.();
    cancelCheck = scheduleFocus(doc, () => {
      cancelCheck = scheduleFocus(doc, () => {
        if (held !== null && isHeldLocked.value && !isFocused(held)) endVisit();
      });
    });
  };
  /** Runs after a render that locks or unlocks. */
  function look(): void {
    if (held === null) return;
    if (held.matches(':disabled') || (isDisabled() && !held.isConnected)) {
      isHeldLocked.value = true;
      checkLater(held.ownerDocument);
    } else if (!isHeldLocked.value) {
      if (!held.isConnected) hold(null);
    } else if (isFocused(held)) {
      isHeldLocked.value = false;
    } else if (held.isConnected) {
      // Enabled again. The events of the browser may still come, so a moved element is told after the frame too.
      checkLater(held.ownerDocument);
    } else {
      endVisit();
    }
  }

  // `focus` comes before `focusin`, so the blur of a lost visit is told before anyone hears of the new one.
  const onFocus = (event: Event): void => {
    if (held !== null && isHeldLocked.value) endVisit();
    hold(event.target as Element);
  };
  // The browser reports the loss. Vue can render, and a handler can focus again, before the `focusout` that follows.
  const onBlur = (): void => {
    held = null;
  };
  const onFocusout = (): void => {
    hold(null);
  };

  onMounted(() => {
    watch(
      elementRef,
      (element, _previous, onCleanup) => {
        if (element === null) return;
        element.addEventListener('focus', onFocus, true);
        element.addEventListener('blur', onBlur, true);
        element.addEventListener('focusout', onFocusout, true);
        // An element with `autofocus` had the focus before the listener.
        const { activeElement } = element.getRootNode() as Document | ShadowRoot;
        if (held === null && element.contains(activeElement)) hold(activeElement);
        onCleanup(() => {
          element.removeEventListener('focus', onFocus, true);
          element.removeEventListener('blur', onBlur, true);
          element.removeEventListener('focusout', onFocusout, true);
        });
      },
      { immediate: true, flush: 'post' },
    );
    watch(isDisabled, look, { flush: 'post' });
  });
  onBeforeUnmount(() => {
    hold(null);
    cancelCheck?.();
  });
  return isHeldLocked;
}

/**
 * Whether the focus is in a control, as its focus and blur handlers set it. A disabled control never shows the focus,
 * also before the browser takes it. A blur that no browser event told is sent, see {@link useLostFocus}.
 *
 * @internal
 * @param elementRef - The element that has or holds the focus.
 * @param selfDisabled - Whether the control is disabled by its own prop, its group or a `fieldset`.
 * @param field - The FormField of the control, if any. A disabled field disables the control.
 * @returns The fact. Set it from the focus and blur handlers. A blur leaves it when the focus is back in the element.
 */
export function useFocusedFact(
  elementRef: Readonly<Ref<Element | null>>,
  selfDisabled: () => boolean,
  field: MaybeRefOrGetter<FormFieldContextValue | undefined>,
): Ref<boolean> {
  const isInside = ref(false);
  const isDisabled = (): boolean => selfDisabled() || toValue(field)?.own.value.disabled === true;
  const isHeldLocked = useLostFocus(elementRef, isDisabled);
  return computed({
    get: () => isInside.value && !isHeldLocked.value && !isDisabled(),
    set: (next) => {
      const element = elementRef.value;
      // A blur handler of the app can enable the control and focus it again before the `focusout`. In a window that
      // loses the focus the element only stays the active one.
      const isBack = element?.ownerDocument.hasFocus() === true && element.matches(':focus-within');
      isInside.value = next || isBack;
    },
  });
}
