/** The built-in texts of a component: a string, or a function when the text holds a value. */
export type ComponentLabels = Readonly<Record<string, string | ((details: never) => string)>>;

/** What an item config function may return besides the component's own state key. */
export interface ItemConfig {
  /** The value of the theme option the component names for this item; the base never renders it. */
  readonly tone?: string | undefined;
  /** A short text for the item, rendered as the attribute the component declares. */
  readonly description?: string | undefined;
}

const LABELS_KEY = 'labels';

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Merges the levels of a component config by the precedence rule: for each key the first level that sets it
 * (not `undefined`) wins, then `defaults`. The key `labels` merges one more level, one text at a time. Every other
 * value (a function, an array, an object) is replaced as a whole. Pure: no input is mutated.
 *
 * @param defaults - The built-in defaults, the lowest level.
 * @param levels - The other levels from the highest (the instance) to the lowest; `undefined` levels are skipped.
 * @returns A new config object.
 */
export function mergeComponentConfig<C extends object>(defaults: C, ...levels: readonly (Partial<C> | undefined)[]): C {
  const ordered: readonly Readonly<Record<string, unknown>>[] = [
    ...levels.filter((level): level is Partial<C> => level !== undefined),
    defaults,
  ] as readonly Readonly<Record<string, unknown>>[];
  const result: Record<string, unknown> = {};
  for (const level of ordered) {
    for (const key of Object.keys(level)) {
      if (key in result) continue;
      const value = key === LABELS_KEY ? mergeLabels(ordered) : level[key];
      if (value !== undefined) result[key] = value;
    }
  }
  return result as C;
}

function mergeLabels(ordered: readonly Readonly<Record<string, unknown>>[]): Record<string, unknown> | undefined {
  const labels: Record<string, unknown> = {};
  let found = false;
  for (const level of ordered) {
    const own = level[LABELS_KEY];
    if (!isRecord(own)) continue;
    found = true;
    for (const [name, text] of Object.entries(own)) {
      if (!(name in labels) && text !== undefined) labels[name] = text;
    }
  }
  return found ? labels : undefined;
}
