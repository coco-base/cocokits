import {
  Component,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { IdGenerator, checkNameWhenAttached, injectComponentConfig, themeAttrs } from '@cocokits/angular-core';
import { moveFocusInFrame } from '@cocokits/cdk/focus';
import { createTypeahead } from '@cocokits/cdk/roving-focus';
import {
  flattenTree,
  getTreeProps,
  resolveTreeFocusTarget,
  resolveTreeTabStop,
  transitionTree,
  treeAnatomy,
  treeCascades,
  type TreeEvent,
  type TreeItemFacts,
  type TreeNode,
  type TreeNodeConfig,
  type TreeSelectionMode,
  type TreeState,
} from '@cocokits/machines/tree';
import { CCK_TREE_CONFIG, type CckTreeConfig } from './tree-config';

const NO_CONFIG: CckTreeConfig = {};

/** What a Tree knows about one `cck-tree-item`. */
export interface CckTreeItemRegistration {
  /** The node the item draws. */
  readonly node: Signal<TreeNode>;
  /** What the item says of itself. */
  readonly _facts: Signal<TreeItemFacts>;
  /** The host element. */
  readonly _element: HTMLElement;
}

/**
 * A list of nodes that open and close, such as a file explorer or a nested navigation. You give the root your data
 * with `items`, `getKey` and `getChildren`. The root works out the visible nodes as one flat list, `nodes`, and you
 * write one `cck-tree-item` for each node with `@for`.
 *
 * Name the tree with `aria-label` or `aria-labelledby`. The arrow keys move between the nodes. ArrowRight and
 * ArrowLeft open and close them, and Home and End go to the ends. Enter clicks the node and Space selects it. The `*`
 * key opens the siblings. A typed character finds a node by its text. A tree needs at least one node, so show a
 * message in place of an empty tree.
 *
 * @example
 * <cck-tree #tree="cckTree" aria-label="Files" [items]="files" [getKey]="key" [getChildren]="children" [(expandedKeys)]="open">
 *   @for (node of tree.nodes(); track node.key) {
 *     <cck-tree-item [node]="node"><cck-tree-item-indicator /><cck-tree-item-checkbox />{{ node.item.name }}</cck-tree-item>
 *   }
 * </cck-tree>
 * @cckPart root
 * @cckSlot default - The `cck-tree-item` elements, one for each node of `nodes`. When not set, the tree is empty.
 */
@Component({
  selector: 'cck-tree',
  exportAs: 'cckTree',
  encapsulation: ViewEncapsulation.None,
  host: {
    '[attr.items]': 'null',
    '[attr.getkey]': 'null',
    '[attr.getchildren]': 'null',
    '[attr.selectionmode]': 'null',
    '[attr.nodeconfig]': 'null',
    '[attr.propagateselect]': 'null',
    '[attr.bubbleselect]': 'null',
    '[attr.value]': 'null',
    '[attr.expandedkeys]': 'null',
    '[class]': 'props().class',
    '[attr.role]': 'props().role',
    '[attr.tabindex]': 'props().tabIndex',
    '[attr.aria-multiselectable]': 'props()["aria-multiselectable"]',
  },
  template: `<ng-content />`,
})
export class CckTree<T = unknown> {
  private readonly config = injectComponentConfig('tree', CCK_TREE_CONFIG, NO_CONFIG, () => ({
    nodeConfig: this.nodeConfig() as CckTreeConfig['nodeConfig'],
  }));

  /**
   * The root items of the tree. Each item can have children, which `getChildren` returns.
   * @cckSemantic tree.items
   */
  readonly items = input.required<readonly T[]>();

  /**
   * Gives the key of an item. A key is unique in the whole tree and is a string.
   * @cckSemantic tree.getKey
   */
  readonly getKey = input.required<(item: T) => string>();

  /**
   * Gives the children of an item. Return `null`, `undefined` or an empty list for an item without children.
   * @cckSemantic tree.getChildren
   */
  readonly getChildren = input.required<(item: T) => readonly T[] | null | undefined>();

  /**
   * What a click or a key selects: nothing, at most one node or any number of nodes.
   * @defaultValue 'none'
   * @cckSemantic tree.selectionMode
   */
  readonly selectionMode = input<TreeSelectionMode>('none');

  /**
   * The keys of the selected nodes, in both selection modes. Use `[(value)]` to read and change them.
   * @defaultValue []
   * @cckSemantic tree.value
   */
  readonly value = model<readonly string[]>([]);

  /**
   * The keys of the open nodes. Use `[(expandedKeys)]` to read and change them. A key no node has is kept as it is.
   * @defaultValue []
   * @cckDefaultDiffers The model holds the start value itself.
   * @cckSemantic tree.expandedKeys
   */
  readonly expandedKeys = model<readonly string[]>([]);

  /**
   * Gives one node a tone, a disabled state or a description. When not set, the Tree config gives the function.
   * @remarks A `disabled` input on the item wins over it. The `tone` is a value of the theme's `color` option for the item.
   * @cckSemantic tree.nodeConfig
   */
  readonly nodeConfig = input<((node: TreeNode<T>) => TreeNodeConfig) | undefined>(undefined);

  /**
   * Whether selecting a node also selects every node below it and unselecting it unselects them. It works in the
   * `multiple` mode only, and reads the whole data, closed and disabled nodes too. With both this and `bubbleSelect`
   * off, a node is checked on its own.
   * @defaultValue false
   * @cckSemantic tree.propagateSelect
   */
  readonly propagateSelect = input(false, { transform: booleanAttribute });

  /**
   * Whether a node is selected while all its children are, and a parent with some of them selected shows as
   * indeterminate. It works in the `multiple` mode only, and reads the whole data.
   * @defaultValue false
   * @cckSemantic tree.bubbleSelect
   */
  readonly bubbleSelect = input(false, { transform: booleanAttribute });

  /**
   * The visible nodes in order: each root item, and after an open node its children. Read it through a template
   * reference, `#tree="cckTree"`, in a `@for` that writes one `cck-tree-item` for each node.
   * @example
   * <cck-tree #tree="cckTree" aria-label="Files" [items]="files" [getKey]="key" [getChildren]="children">
   *   @for (node of tree.nodes(); track node.key) {
   *     <cck-tree-item [node]="node">{{ node.item.name }}</cck-tree-item>
   *   }
   * </cck-tree>
   * @cckSemantic none
   * @cckParity Read through a template reference of the root.
   */
  readonly nodes: Signal<readonly TreeNode<T>[]> = computed(() =>
    flattenTree(this.items(), {
      getKey: this.getKey(),
      getChildren: this.getChildren(),
      expandedKeys: this.expandedKeys(),
      value: this.value(),
      cascade: treeCascades({
        selectionMode: this.selectionMode(),
        propagateSelect: this.propagateSelect(),
        bubbleSelect: this.bubbleSelect(),
      }),
    }),
  );

  /** The theme attributes of the root; they are applied to the host. @internal */
  readonly _theme = themeAttrs(treeAnatomy);

  private readonly id = inject(IdGenerator).getId(treeAnatomy.classes.root);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly typeahead = createTypeahead();
  private readonly activeKey = signal<string | undefined>(undefined);
  private readonly registered = signal<ReadonlySet<CckTreeItemRegistration>>(new Set());
  private focused: CckTreeItemRegistration | undefined;
  private previousNodes: readonly TreeNode<T>[] = [];

  /** What the mounted items say of themselves, by key. */
  private readonly itemFacts = computed(() => {
    const facts: Record<string, TreeItemFacts> = {};
    for (const item of this.registered()) facts[item.node().key] = item._facts();
    return facts;
  });

  /** The machine state. @internal */
  readonly _state: Signal<TreeState<T>> = computed(() => {
    const state: TreeState<T> = {
      id: this.id,
      nodes: this.nodes(),
      selectionMode: this.selectionMode(),
      value: this.value(),
      propagateSelect: this.propagateSelect(),
      bubbleSelect: this.bubbleSelect(),
      items: this.items(),
      getKey: this.getKey(),
      getChildren: this.getChildren(),
      expandedKeys: this.expandedKeys(),
      nodeConfig: this.config().nodeConfig,
      itemFacts: this.itemFacts(),
      activeKey: this.activeKey(),
      readText: (key) => this.textOf(key),
      typeahead: this.typeahead,
    };
    // Inside the computed, so a signal that `nodeConfig` reads moves the tab stop.
    return { ...state, tabStop: resolveTreeTabStop(state) };
  });

  /** @internal */
  protected readonly props = computed(() => getTreeProps(this._state()));

  constructor() {
    // The focus table: when the focused node leaves the list, the focus moves to its nearest enabled ancestor, else
    // to the tab stop, else to the root. Nothing else moves the focus.
    afterRenderEffect({
      write: () => {
        const state = this._state();
        untracked(() => {
          const focused = this.focused;
          if (focused && !focused._element.isConnected) {
            this.focused = undefined;
            const target = resolveTreeFocusTarget(state, this.previousNodes, focused.node().key);
            if (target.kind === 'item') moveFocusInFrame(this.itemOf(target.key)?._element);
            else if (target.kind === 'root') moveFocusInFrame(this.host);
          }
          this.previousNodes = state.nodes;
        });
      },
    });
    checkNameWhenAttached(
      () => this.host,
      (host) => {
        if (host.hasAttribute('aria-label') || host.hasAttribute('aria-labelledby')) return;
        console.warn(
          'CocoKits: <cck-tree> has no accessible name. Add `aria-label` or `aria-labelledby` to name the tree.',
        );
      },
    );
  }

  /**
   * Registers an item once its inputs are set, so the root knows its own facts.
   *
   * @param item - The item.
   * @returns The function that unregisters it.
   * @internal
   */
  _register(item: CckTreeItemRegistration): () => void {
    this.registered.update((items) => new Set(items).add(item));
    return () => {
      if (this.focused === item && item._element.isConnected) this.focused = undefined;
      this.registered.update((items) => {
        const next = new Set(items);
        next.delete(item);
        return next;
      });
    };
  }

  /**
   * Runs an event of an item through the machine and applies the result: the value first, then the expanded keys,
   * then the focus and the click.
   *
   * @param event - The event.
   * @internal
   */
  readonly _send = (event: TreeEvent): void => {
    const result = transitionTree(this._state(), event);
    if (result.active !== undefined) this.activeKey.set(result.active);
    if (result.value) this.value.set(result.value);
    if (result.expandedKeys) this.expandedKeys.set(result.expandedKeys);
    if (result.focus !== undefined) this.itemOf(result.focus)?._element.focus();
    if (result.click !== undefined) this.itemOf(result.click)?._element.click();
  };

  /**
   * Remembers the item that has focus, so the focus can follow it when it leaves the list.
   *
   * @param item - The item that took focus.
   * @internal
   */
  _onItemFocus(item: CckTreeItemRegistration): void {
    this.focused = item;
    this._send({ type: 'ITEM.FOCUS', key: item.node().key });
  }

  /**
   * Forgets the focused item when it lost focus while it is still in the document; an item that left the document
   * keeps its place until the focus has followed it.
   *
   * @param item - The item that lost focus.
   * @internal
   */
  _onItemBlur(item: CckTreeItemRegistration): void {
    if (this.focused === item && item._element.isConnected) this.focused = undefined;
  }

  private itemOf(key: string): CckTreeItemRegistration | undefined {
    for (const item of this.registered()) if (item.node().key === key) return item;
    return undefined;
  }

  private textOf(key: string): string {
    return this.itemOf(key)?._element.textContent.trim() ?? '';
  }
}

/**
 * Finds the Tree an item sits in.
 *
 * @param part - The calling part, for the error message.
 * @returns The Tree.
 * @internal
 */
export function injectCckTree(part: string): CckTree {
  const root = inject(CckTree, { optional: true });
  if (!root) throw new Error(`CocoKits: ${part} must be placed inside a <cck-tree>.`);
  return root;
}
