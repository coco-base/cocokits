import { isShadowRoot } from '@cocokits/utils';

/**
 * The shadow roots around a node, from the closest out. They are found from the inside, so closed ones too.
 *
 * @internal
 */
export function shadowRootsAround(node: Node | null | undefined): ShadowRoot[] {
  const found: ShadowRoot[] = [];
  let root = node?.getRootNode() ?? null;
  // A detached node is its own root, and a link has a `host` too.
  while (isShadowRoot(root)) {
    found.push(root);
    root = root.host.getRootNode();
  }
  return found;
}
