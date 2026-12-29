/** The guards that pass the focus on, one function for each connection. A guard can render after the connection. */
const connections = new Set<() => readonly (HTMLElement | null)[]>();

/**
 * Notes the guards of an overlay that Tab leaves, so the layers wait for the place where a guard sends the focus.
 *
 * @internal
 */
export function addPassingGuards(getGuards: () => readonly (HTMLElement | null)[]): () => void {
  // Own function: two connections may share the one of the caller.
  const connection = (): readonly (HTMLElement | null)[] => getGuards();
  connections.add(connection);
  return () => {
    connections.delete(connection);
  };
}

/** @internal Whether the node is a guard that passes the focus on. */
export function isPassingGuard(node: Node | null): boolean {
  return node !== null && [...connections].some((getGuards) => getGuards().some((guard) => guard === node));
}
