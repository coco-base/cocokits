/**
 * The shadow roots around an element, from the closest out. They are found from the inside, so closed ones too.
 *
 * @internal
 */
export function shadowRootsAround(element: Element | null | undefined): ShadowRoot[] {
  const found: ShadowRoot[] = [];
  let root = element?.getRootNode();
  while (root && 'host' in root) {
    found.push(root as ShadowRoot);
    root = (root as ShadowRoot).host.getRootNode();
  }
  return found;
}
