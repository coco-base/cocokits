import { composedParent } from '@cocokits/utils';

/** The trigger an overlay host was created for. The adapters forget it on close, but a later overlay may still ask. */
const hostTriggers = new WeakMap<Element, Element>();

/** The trigger of a dialog. Kept apart from its host, because a removed dialog is no longer in the host. */
const dialogTriggers = new WeakMap<Node, Element>();

/** Notes the trigger of a new overlay host. */
export function rememberHostTrigger(host: Element, trigger: Element): void {
  hostTriggers.set(host, trigger);
}

/** Notes the trigger of a dialog that is shown in an overlay host. */
export function rememberDialogTrigger(dialog: Element): void {
  const host = dialog.closest('[popover]');
  const trigger = host && hostTriggers.get(host);
  if (trigger) dialogTriggers.set(dialog, trigger);
}

function triggerOfHolder(element: Element): Element | null {
  for (let node: Node | null = element; node; node = composedParent(node)) {
    const trigger = dialogTriggers.get(node);
    if (trigger) return trigger;
  }
  return null;
}

/**
 * The trigger itself while it is in the document, else the trigger of the dialog that held it, step by step.
 *
 * @param trigger - The trigger of an overlay.
 * @returns An element of the document, or `null` when none is left.
 */
export function liveTrigger(trigger: Element | null): Element | null {
  // Two kept dialogs can hold the trigger of each other.
  const seen = new Set<Element>();
  let current = trigger;
  while (current && !current.isConnected && !seen.has(current)) {
    seen.add(current);
    current = triggerOfHolder(current);
  }
  return current?.isConnected ? current : null;
}
