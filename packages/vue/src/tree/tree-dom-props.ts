import { toVueListeners } from '../internal/listeners';

/**
 * Turns the props of a machine part into what Vue binds: listeners named as a template names them, and the
 * `tabindex` attribute in the name HTML writes it, so the server and the client render the same markup.
 *
 * @internal
 * @param props - The props of a machine part.
 * @returns A new record.
 */
export function toTreeDomProps(props: object): Record<string, unknown> {
  const { tabIndex, ...rest } = toVueListeners(props);
  return tabIndex === undefined ? rest : { ...rest, tabindex: tabIndex };
}
