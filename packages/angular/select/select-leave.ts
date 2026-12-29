import { DestroyRef, effect, inject, untracked, type ElementRef, type Signal } from '@angular/core';
import { deepActiveElement, focusAfterClose, isFocused, moveFocusInFrame, scheduleFocus } from '@cocokits/cdk/focus';
import { containsDeep } from '@cocokits/utils';
import type { SelectContentFocus } from './select-content';

/** What {@link createSelectLeave} reads and calls. @internal */
export interface SelectLeaveOptions {
  readonly trigger: Signal<ElementRef<HTMLElement> | undefined>;
  /** The list, portaled out of the Select. It holds the search. */
  readonly content: Signal<HTMLElement | null>;
  readonly isOpen: Signal<boolean>;
  /** Whether the Select is read-only and not disabled, so that its trigger can take the focus. */
  readonly isReadOnly: () => boolean;
  /** Reports that the user came to the Select. */
  readonly onFocus: () => void;
  /** Reports that the user left the Select. Without a visit it does nothing. */
  readonly onLeave: () => void;
}

/** What {@link createSelectLeave} gives the controller. @internal */
export interface SelectLeave {
  /** The focus events of the list. */
  readonly contentFocus: SelectContentFocus;
  /** Whether a focus event moves the focus to another part of the Select. */
  readonly staysInside: (event: FocusEvent) => boolean;
  /** Moves the focus to the trigger after a frame. The visit goes on. `byKey` is whether a key asked for it. */
  readonly returnFocus: (byKey: boolean) => void;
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
  /** A Select that is gone reports nothing: Chromium sends the events of its list when that is removed. */
  const leave = (): void => {
    if (!destroyRef.destroyed) o.onLeave();
  };
  const staysInside = ({ relatedTarget }: FocusEvent): boolean =>
    relatedTarget instanceof Node &&
    [o.trigger()?.nativeElement, o.content()].some((part) => part && containsDeep(part, relatedTarget));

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
      // Chromium sends the event also when a closed list is removed, before the trigger has the focus.
      if (!returning && !staysInside(event)) leave();
    },
  };

  // Runs before the closed list is removed: Firefox and WebKit send no event for the search that goes with it.
  effect(() => {
    if (o.isOpen()) return;
    untracked(() => {
      const content = o.content();
      if (returning || !content || !containsDeep(content, deepActiveElement(content.ownerDocument))) return;
      if (o.isReadOnly()) returnFocus(false);
      else o.onLeave();
    });
  });
  return { contentFocus, staysInside, returnFocus };
}
