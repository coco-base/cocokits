import { DestroyRef, effect, inject, untracked, type ElementRef, type Signal } from '@angular/core';
import {
  deepActiveElement,
  focusAfterClose,
  isFocused,
  moveFocusInFrame,
  scheduleFocus,
  whenFocusLeaves,
} from '@cocokits/cdk/focus';
import { containsDeep } from '@cocokits/utils';
import type { SelectContentFocus } from './select-content';

/** What {@link createSelectLeave} reads and calls. @internal */
export interface SelectLeaveOptions {
  readonly trigger: Signal<ElementRef<HTMLElement> | undefined>;
  /** The list, portaled out of the Select. It holds the search. */
  readonly content: Signal<HTMLElement | null>;
  readonly search: Signal<HTMLElement | null>;
  readonly isOpen: Signal<boolean>;
  /** Whether the Select is read-only and not disabled, so that its trigger can take the focus. */
  readonly isReadOnly: () => boolean;
  /** Reports that the user came to the Select. */
  readonly onFocus: () => void;
  /** Reports that the user left the Select. Without a visit it does nothing. */
  readonly onLeave: () => void;
  /** The focus went from the search to another part of the page and no press is being decided. */
  readonly onSearchBlur: (event: FocusEvent) => void;
}

/** What {@link createSelectLeave} gives the controller. @internal */
export interface SelectLeave {
  /** The focus events of the list. */
  readonly contentFocus: SelectContentFocus;
  /** Whether a focus event moves the focus to another part of the Select. */
  readonly staysInside: (event: FocusEvent) => boolean;
  /** Moves the focus to the trigger after a frame. The visit goes on. `byKey` is whether a key asked for it. */
  readonly returnFocus: (byKey: boolean) => void;
  /**
   * Moves a focus in the list to the trigger at once. The browser then moves it on from there: to the next Tab stop, or
   * to what the user pressed.
   */
  readonly passFocus: () => void;
  /**
   * Keeps the focus in the search while the user presses the trigger. WebKit gives it to the page, and the click would
   * find a closed list and open it again.
   */
  readonly onTriggerPress: (event: MouseEvent) => void;
  /** The element of the Select that holds the focus, else the one that gets it back when a press is refused. */
  readonly focusHolder: () => HTMLElement | null;
  /** Waits with the report of a leave while a press outside is being decided: a refused press gives the focus back. */
  readonly holdFocusOut: (held: boolean) => void;
  /** Whether a press outside is being decided. */
  readonly focusOutHeld: () => boolean;
}

/**
 * Tells when the focus leaves the list of a Select. The trigger and the list with its search are one place for the
 * focus. A lock takes the search away: a read-only Select then gives the focus to its trigger, a disabled one is left.
 * Call it in an injection context.
 *
 * @internal
 */
export function createSelectLeave(o: SelectLeaveOptions): SelectLeave {
  const destroyRef = inject(DestroyRef);
  let returning = false;
  let held = false;
  let leftWhileHeld = false;
  /** A Select that is gone reports nothing: Chromium sends the events of its list when that is removed. */
  const leave = (): void => {
    if (!destroyRef.destroyed) o.onLeave();
  };
  const isInside = (node: EventTarget | null): boolean =>
    node instanceof Node &&
    [o.trigger()?.nativeElement, o.content()].some((part) => part != null && containsDeep(part, node));
  /** The focused element while it is in the list. */
  const focusInList = (): HTMLElement | null => {
    const content = o.content();
    const active = content && deepActiveElement(content.ownerDocument);
    return active && containsDeep(content, active) ? (active as HTMLElement) : null;
  };

  const returnFocus = (byKey: boolean): void => {
    const trigger = o.trigger()?.nativeElement;
    if (!trigger) return;
    returning = true;
    scheduleFocus(trigger.ownerDocument, () => {
      returning = false;
      moveFocusInFrame(trigger, () => {
        focusAfterClose(trigger, byKey);
      });
      if (!isFocused(trigger)) leave();
    });
  };

  const contentFocus: SelectContentFocus = {
    focusIn: o.onFocus,
    focusOut: (event) => {
      const { target } = event;
      whenFocusLeaves(event, isInside, () => {
        // Chromium sends the event also when a closed list is removed, before the trigger has the focus.
        if (returning) return;
        if (held) {
          leftWhileHeld = true;
          return;
        }
        if (target === o.search() && o.search()?.isConnected && !destroyRef.destroyed) o.onSearchBlur(event);
        leave();
      });
    },
  };

  // Runs before the closed list is removed: Firefox and WebKit send no event for the search that goes with it.
  effect(() => {
    if (o.isOpen()) return;
    untracked(() => {
      if (returning || !focusInList()) return;
      if (o.isReadOnly()) returnFocus(false);
      else o.onLeave();
    });
  });
  return {
    contentFocus,
    staysInside: (event) => isInside(event.relatedTarget),
    returnFocus,
    passFocus: () => {
      if (focusInList()) focusAfterClose(o.trigger()?.nativeElement, false);
    },
    onTriggerPress: (event) => {
      if (focusInList()) event.preventDefault();
    },
    focusHolder: () => {
      const trigger = o.trigger()?.nativeElement ?? null;
      const inList = focusInList();
      if (inList || (trigger && isFocused(trigger))) return inList ?? trigger;
      return o.search() ?? trigger;
    },
    holdFocusOut: (next) => {
      held = next;
      if (held || !leftWhileHeld) return;
      leftWhileHeld = false;
      // A press that closes the list ends the hold before the value is written. The leave comes after both.
      queueMicrotask(() => {
        const doc = o.trigger()?.nativeElement.ownerDocument;
        if (doc && !isInside(deepActiveElement(doc))) leave();
      });
    },
    focusOutHeld: () => held,
  };
}
