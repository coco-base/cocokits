import { deepActiveElement } from '../deep-active-element';
import { whenFocusLeaves } from './focus-leave';

type IsInside = (node: EventTarget | null) => boolean;

/** Tells when the focus starts and ends a visit of a group of elements. @internal */
export interface FocusVisit {
  /** The focus is on its way back or to another element of the group: the next `focusin` starts no new visit. */
  returns: boolean;
  /** Runs the task when this `focusin` starts a visit. */
  enter(event: Pick<FocusEvent, 'relatedTarget'>, isInside: IsInside, task: () => void): void;
  /** Runs the task when this `focusout` ends the visit. */
  leave(event: FocusEvent, isInside: IsInside, task: () => void): void;
  /**
   * Call it when a popup of the group has closed and has returned the focus. When the focus did not come back, the
   * browser told nobody that the visit ended: this sends the missing `focusout` from the root, with the element that
   * has the focus now.
   */
  settle(root: HTMLElement, isInside: IsInside): void;
}

/**
 * Creates the counter of the visits of one group: each visit has one start and one end.
 *
 * @remarks
 * It does not remember that a visit is running, as a focused element can go away without an event. It remembers that
 * the focus is on its way back.
 *
 * @returns The counter, before the first visit.
 * @example
 * const visit = createFocusVisit();
 * root.addEventListener('focusin', (event) => visit.enter(event, isInside, () => console.log('focus')));
 * root.addEventListener('focusout', (event) => visit.leave(event, isInside, () => console.log('blur')));
 * @internal
 */
export function createFocusVisit(): FocusVisit {
  return {
    returns: false,
    enter(event, isInside, task) {
      const starts = !this.returns && !isInside(event.relatedTarget);
      this.returns = false;
      if (starts) task();
    },
    leave(event, isInside, task) {
      this.returns = true;
      whenFocusLeaves(event, isInside, () => {
        this.returns = false;
        task();
      });
    },
    settle(root, isInside) {
      const active = deepActiveElement(root.ownerDocument);
      if (!this.returns || isInside(active)) return;
      // As in an event of the browser: `null` when no element has the focus.
      const relatedTarget = active === root.ownerDocument.body ? null : active;
      root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget }));
    },
  };
}
