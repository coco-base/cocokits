/**
 * Reads the native `disabled` of the author as Vue does when it sets the attribute: an empty string disables, every
 * other falsy value does not.
 *
 * @param value - The `disabled` in the attrs of a part.
 * @returns Whether the element is disabled.
 * @internal
 */
export function isDisabledAttr(value: unknown): boolean {
  return value === '' || Boolean(value);
}
