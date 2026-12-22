/** A stable cache key of a locale and options: option keys are sorted, so key order does not matter. */
export function cacheKey(locale: string, options: object | undefined): string {
  const entries = Object.entries(options ?? {})
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `${locale}|${JSON.stringify(entries)}`;
}

/** The most entries one cache holds; the least recently used entry goes first. */
export const CACHE_LIMIT = 50;

/**
 * Returns the value cached for a locale and options, or creates and caches it. A cache holds at most
 * `CACHE_LIMIT` entries, so a locale taken from user input cannot grow it without a bound.
 */
export function cached<T>(cache: Map<string, T>, locale: string, options: object | undefined, create: () => T): T {
  const key = cacheKey(locale, options);
  const held = cache.get(key);
  if (held !== undefined) {
    // Re-insert so the map keeps the least recently used key first.
    cache.delete(key);
    cache.set(key, held);
    return held;
  }
  const value = create();
  if (cache.size >= CACHE_LIMIT) {
    for (const oldest of cache.keys()) {
      cache.delete(oldest);
      break;
    }
  }
  cache.set(key, value);
  return value;
}
