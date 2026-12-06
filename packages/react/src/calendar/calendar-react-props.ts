import type { SyntheticEvent } from 'react';

/** The machine prop that carries text for the part to render, not an attribute. */
const NOT_ATTRIBUTES = new Set(['text', 'style']);

/**
 * The machine props of a part as React props: `class` is `className`, a handler gets the native event (the machine
 * reads `key`, `shiftKey` and `isComposing` from it), and the props that are not attributes are dropped.
 *
 * @param props - The props the machine computed for one part.
 * @returns A new record with React names.
 */
export function toCalendarReactProps(props: object): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(props)) {
    if (NOT_ATTRIBUTES.has(name) || value === undefined) continue;
    if (name === 'class') result.className = value;
    else if (/^on[A-Z]/.test(name) && typeof value === 'function') {
      result[name] = (event: SyntheticEvent): void => {
        (value as (event: Event) => void)(event.nativeEvent);
      };
    } else result[name] = value;
  }
  return result;
}
