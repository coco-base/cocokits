import { omit } from './record';

/**
 * The machine's props of a content without the `aria-labelledby` and `aria-describedby` that the author gives: the
 * author's own ids win over those of the title and the description. An empty value counts as not given.
 *
 * @param props - The machine's props.
 * @param attrs - The author's attrs.
 * @returns A new record.
 */
export function withoutAuthorIds(props: object, attrs: Record<string, unknown>): Record<string, unknown> {
  return omit(props, ...['aria-labelledby', 'aria-describedby'].filter((name) => Boolean(attrs[name])));
}
