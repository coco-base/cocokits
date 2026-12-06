/** A stable cache key of a locale and options: option keys are sorted, so key order does not matter. */
export function cacheKey(locale: string, options: object | undefined): string {
  const entries = Object.entries(options ?? {})
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `${locale}|${JSON.stringify(entries)}`;
}
