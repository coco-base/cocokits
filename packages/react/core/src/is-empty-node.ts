import { Fragment, isValidElement, type ReactNode } from 'react';

/**
 * Tells whether React draws nothing for a node: `undefined`, `null`, a boolean, `''`, or an array or a Fragment of only
 * these. Use it to leave out the element around content that an author emptied.
 *
 * Any other element counts as content, also when its component returns `null`. React cannot tell before it renders.
 *
 * @param node - The content that an author gave.
 * @returns Whether the node draws nothing.
 * @internal
 */
export function isEmptyNode(node: ReactNode): boolean {
  if (Array.isArray(node)) return node.every((child: ReactNode) => isEmptyNode(child));
  if (isValidElement<{ readonly children?: ReactNode }>(node))
    return node.type === Fragment && isEmptyNode(node.props.children);
  return node === undefined || node === null || typeof node === 'boolean' || node === '';
}
