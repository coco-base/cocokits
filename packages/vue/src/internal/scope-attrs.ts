import { Comment, getCurrentInstance, isVNode, type ComponentInternalInstance, type VNode } from 'vue';

/** The patch flag of a fragment that is the root of a dev render: `PatchFlags.DEV_ROOT_FRAGMENT` of Vue. */
const DEV_ROOT_FRAGMENT_FLAG = 2048;

/**
 * The one vnode among `children` that is not a comment (a `v-if` placeholder comment counts), as Vue's
 * `filterSingleRoot` finds it; none when there are two or more, or a child that is not a vnode. When that vnode is
 * itself a dev root fragment, the search goes on in its children.
 */
function filterSingleRoot(children: unknown[]): VNode | undefined {
  let singleRoot: VNode | undefined;
  for (const child of children) {
    if (!isVNode(child)) return undefined;
    if (child.type === Comment && child.children !== 'v-if') continue;
    if (singleRoot) return undefined;
    singleRoot = child;
    if (isDevRootFragment(singleRoot)) return filterSingleRoot(Array.isArray(child.children) ? child.children : []);
  }
  return singleRoot;
}

function isDevRootFragment(vnode: VNode): boolean {
  return vnode.patchFlag > 0 && (vnode.patchFlag & DEV_ROOT_FRAGMENT_FLAG) !== 0;
}

/**
 * The root vnode of a component's `subTree`, as Vue's `setScopeId` finds it: for a dev root fragment, the single
 * vnode among its children, however many dev root fragments are nested; else, or when there is none, the `subTree`.
 */
function singleRootOf(subTree: VNode): VNode {
  if (!isDevRootFragment(subTree)) return subTree;
  return filterSingleRoot(Array.isArray(subTree.children) ? subTree.children : []) ?? subTree;
}

/** Whether `root` is a `Suspense` that holds `vnode` as its content or its fallback, as Vue's `setScopeId` checks. */
function suspenseHolds(root: VNode, vnode: VNode): boolean {
  const suspense = root as VNode & { ssContent?: VNode | null; ssFallback?: VNode | null };
  return (
    (root.type as { __isSuspense?: boolean }).__isSuspense === true &&
    (suspense.ssContent === vnode || suspense.ssFallback === vnode)
  );
}

/**
 * The scope attributes of the author's `<style scoped>` block for a part that portals its content. Vue
 * gives them only to a component's root element, and the root of such a part is a `Portal`, so the content
 * element gets none. The ids are those Vue's own `setScopeId` walk gives a root element: the `scopeId` and
 * the `slotScopeIds` of the part's vnode, then of the parent's vnode while the vnode is the parent's
 * `subTree` (a single-root wrapper between the author and the part), also when that wrapper's root is a dev root
 * fragment around the part or a `Suspense` that holds it. Call it once at the top of `setup`.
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
    if (!parent?.subTree) break;
    const root = singleRootOf(parent.subTree);
    if (root !== vnode && !suspenseHolds(root, vnode)) break;
    instance = parent;
  }
  return attrs;
}
