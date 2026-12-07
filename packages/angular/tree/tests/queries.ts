/** Returns the value, or fails the test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
}

/** The tree item of a key. */
export function item(key: string): HTMLElement {
  return must(document.querySelector<HTMLElement>(`[role="treeitem"][id$="-item-${key}"]`));
}

/** The keys of the rendered items, in order. */
export function keys(): string[] {
  return [...document.querySelectorAll('[role="treeitem"]')].map((own) => own.id.replace(/^.*-item-/, ''));
}
