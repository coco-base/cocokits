import { getCurrentInstance, type ComponentInternalInstance, type VNode } from 'vue';

/**
 * The scope attributes of the author's `<style scoped>` block for a part that portals its content. Vue
 * gives them only to a component's root element, and the root of such a part is a `Portal`, so the content
 * element gets none. The ids are those Vue's own `setScopeId` walk gives a root element: the `scopeId` and
 * the `slotScopeIds` of the part's vnode, then of the parent's vnode while the vnode is the parent's
 * `subTree` (a single-root wrapper between the author and the part). Call it once at the top of `setup`.
 *
 * @internal
 * @returns One empty attribute per scope id, to merge into the content element's attributes.
 */
export function useScopeAttrs(): Record<string, ''> {
  const attrs: Record<string, ''> = {};
  let instance: ComponentInternalInstance | null = getCurrentInstance();
  while (instance) {
    // `slotScopeIds` is internal to Vue's types; `setScopeId` reads it the same way.
    const vnode = instance.vnode as VNode & { slotScopeIds?: string[] | null };
    for (const id of [vnode.scopeId, ...(vnode.slotScopeIds ?? [])]) if (id) attrs[id] = '';
    const parent: ComponentInternalInstance | null = instance.parent;
    if (parent?.subTree !== vnode) break;
    instance = parent;
  }
  return attrs;
}
