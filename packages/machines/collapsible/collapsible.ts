import { dataAttr } from '@cocokits/utils';
import { collapsibleAnatomy } from './collapsible.anatomy';
import type {
  CollapsibleContentSizeVariables,
  CollapsibleEffect,
  CollapsibleEvent,
  CollapsibleParts,
  CollapsibleState,
  CollapsibleTransition,
} from './collapsible.types';

/** The custom properties the adapter passes to the cdk `writeContentSize` for the content part. */
export const collapsibleContentSizeVariables: CollapsibleContentSizeVariables = {
  height: '--collapsible-content-height',
  width: '--collapsible-content-width',
};

/**
 * Derives the id of the content, the value of the trigger's `aria-controls`.
 *
 * @param rootId - The id of the root, from the adapter's id generator.
 * @returns The content id.
 */
export function collapsibleContentId(rootId: string): string {
  return `${rootId}-content`;
}

/** The focus effect: closing while the content holds the focus moves it to an enabled trigger. */
function closingEffects(state: CollapsibleState, next: boolean): readonly CollapsibleEffect[] {
  return state.open && !next && state.focusInContent === true && state.triggerEnabled === true ? ['focusTrigger'] : [];
}

/**
 * Computes what the adapter does after an event. Pure.
 *
 * - A trigger click toggles the state and asks for `notify`, unless the collapsible is disabled or the author's
 *   handler called `preventDefault()`.
 * - `OPEN.SET` (a bound write) takes the written value and asks for no `notify`.
 * - When the content closes by either, while focus is inside it and an enabled trigger outside it exists, the effects
 *   hold `focusTrigger`. Opening never moves focus.
 *
 * @param state - The collapsible state; `focusInContent` and `triggerEnabled` are read from the DOM when the event is sent.
 * @param event - The event an adapter sent.
 * @returns The new open state and the effects.
 */
export function transitionCollapsible(state: CollapsibleState, event: CollapsibleEvent): CollapsibleTransition {
  if (event.type === 'OPEN.SET') {
    return { open: event.open, effects: closingEffects(state, event.open) };
  }
  if (state.disabled === true || event.event.defaultPrevented) return { open: state.open, effects: [] };
  const next = !state.open;
  return { open: next, effects: ['notify', ...closingEffects(state, next)] };
}

function onKeyDown(send: (event: CollapsibleEvent) => void) {
  return (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    // Sent first: the transition ignores an event whose default is already prevented.
    send({ type: 'TRIGGER.CLICK', event });
    event.preventDefault();
  };
}

/**
 * Computes the props of the four parts. Pure: no DOM, same result on the server and the client. The handlers send
 * events; they compute nothing while the props are computed.
 *
 * @param state - The author's props and the tracked facts.
 * @param send - Receives the events of the trigger handlers; pass them to {@link transitionCollapsible}.
 * @returns The props of the root, trigger, indicator and content.
 */
export function getCollapsibleProps(
  state: CollapsibleState,
  send: (event: CollapsibleEvent) => void,
): CollapsibleParts {
  const { classes } = collapsibleAnatomy;
  const disabled = state.disabled === true;
  const native = state.nativeButton !== false;
  const stateAttr = state.open ? 'open' : 'closed';
  const shared = { 'data-state': stateAttr, 'data-disabled': dataAttr(disabled) } as const;
  return {
    root: { class: classes.root, ...shared },
    trigger: {
      class: classes.trigger,
      ...shared,
      type: native ? 'button' : undefined,
      role: native ? undefined : 'button',
      tabindex: native ? undefined : 0,
      'aria-expanded': state.open ? 'true' : 'false',
      'aria-controls': collapsibleContentId(state.id),
      'aria-disabled': !native && disabled ? 'true' : undefined,
      disabled: native && disabled ? true : undefined,
      onClick: (event) => {
        send({ type: 'TRIGGER.CLICK', event });
      },
      onKeyDown: native ? undefined : onKeyDown(send),
    },
    indicator: { class: classes.indicator, 'data-state': stateAttr, 'aria-hidden': 'true' },
    content: {
      class: classes.content,
      ...shared,
      id: collapsibleContentId(state.id),
      hidden: (state.contentPresent ?? state.open) ? undefined : true,
    },
  };
}
