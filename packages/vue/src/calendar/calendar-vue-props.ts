import { toVueListeners } from '../internal/listeners';
import { omit } from '../internal/record';
import type { ButtonPartKind } from '../internal/button-part';

/** The machine props that are not attributes: the text to render and the style that the part binds itself. */
const NOT_ATTRIBUTES = ['text', 'style'];

/**
 * The machine props of a part as Vue props: handlers with the names Vue binds, `tabindex` in lower case, and no
 * prop that is not an attribute or has no value.
 *
 * @internal
 * @param props - The props the machine computed for one part.
 * @returns A new record.
 */
export function toCalendarVueProps(props: object): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(toVueListeners(omit(props, ...NOT_ATTRIBUTES)))) {
    if (value !== undefined) result[name === 'tabIndex' ? 'tabindex' : name] = value;
  }
  return result;
}

/**
 * The machine props of a button part for what the part renders: `type` and `disabled` belong to the native button
 * only. A calendar that is disabled still says so with `aria-disabled` on any other element.
 *
 * @internal
 * @param kind - What the part renders.
 * @param props - The props the machine computed.
 * @returns The Vue props.
 */
export function toCalendarButtonProps(kind: ButtonPartKind, props: object): Record<string, unknown> {
  const vueProps = toCalendarVueProps(props);
  if (kind === 'native') return vueProps;
  const rest = omit(vueProps, 'type', 'disabled');
  return vueProps.disabled === true ? { ...rest, 'aria-disabled': 'true' } : rest;
}

/**
 * The names of the props that win over the own props of an `asChild` child: the facts the part states. Classes and
 * handlers merge instead.
 *
 * @internal
 * @param props - The Vue props of the part.
 * @returns The attribute names.
 */
export function priorityOf(props: object): string[] {
  return Object.keys(props).filter((name) => name !== 'class' && !/^on[A-Z]/.test(name));
}

/**
 * The Vue props of a part without the computed name when the author names the part: an `aria-label` replaces both
 * naming attributes, an `aria-labelledby` replaces its own. An empty one counts as not given.
 *
 * @internal
 * @param props - The Vue props of the part.
 * @param attrs - The author's attrs.
 * @returns The props to merge after the attrs.
 */
export function withAuthorName(
  props: Record<string, unknown>,
  attrs: Record<string, unknown>,
): Record<string, unknown> {
  if (attrs['aria-label']) return omit(props, 'aria-label', 'aria-labelledby');
  return attrs['aria-labelledby'] ? omit(props, 'aria-labelledby') : props;
}
