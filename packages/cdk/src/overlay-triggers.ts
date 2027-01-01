import { composedParent } from '@cocokits/utils';

/** The trigger an overlay host was created for. The adapters forget it on close, but a later overlay may still ask. */
const hostTriggers = new WeakMap<Node, Element>();

/** The trigger of a dialog. Kept apart from its host, because a removed dialog is no longer in the host. */
const dialogTriggers = new WeakMap<Node, Element>();

/** What was around a trigger while it was in the document, the closest first. */
const surroundings = new WeakMap<Element, ReadonlySet<Node>>();

/** Notes the trigger of a new overlay host. */
export function rememberHostTrigger(host: Element, trigger: Element): void {
  hostTriggers.set(host, trigger);
}

/** Whether an element is in an overlay host, which is in the top layer: no ancestor of the host clips it. */
export function isInOverlayHost(element: Element): boolean {
  const host = element.closest('[popover]');
  return host !== null && hostTriggers.has(host);
}

/** Notes the trigger of a dialog that is shown in an overlay host. */
export function rememberDialogTrigger(dialog: Element): void {
  const host = dialog.closest('[popover]');
  const trigger = host && hostTriggers.get(host);
  if (trigger) dialogTriggers.set(dialog, trigger);
}

/** The trigger and what is around it. It goes on from an overlay to the trigger of that overlay, not to its container. */
function around(trigger: Element): ReadonlySet<Node> {
  // A set: two kept dialogs can hold the trigger of each other.
  const found = new Set<Node>();
  let node: Node | null = trigger;
  while (node && !found.has(node)) {
    found.add(node);
    const known = node.isConnected ? undefined : surroundings.get(node as Element);
    if (known) return new Set([...found, ...known]);
    node = hostTriggers.get(node) ?? composedParent(node) ?? dialogTriggers.get(node) ?? null;
  }
  return found;
}

/**
 * The trigger itself while it is in the document, else the closest element that was around it and still is. For a
 * trigger in an overlay that is gone, that leads to the trigger of that overlay, step by step.
 *
 * @param trigger - The trigger of an overlay.
 * @returns An element of the document, or `null` when none is left.
 */
export function liveTrigger(trigger: Element | null): Element | null {
  if (!trigger) return null;
  const nodes = around(trigger);
  // What is left of an overlay that is going away gets less with each step, so the first answer is kept.
  if (trigger.isConnected || !surroundings.has(trigger)) surroundings.set(trigger, nodes);
  return [...nodes].find((node): node is Element => node.nodeType === 1 && node.isConnected) ?? null;
}
