import {
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  type OnInit,
  type Signal,
} from '@angular/core';
import { bindAttrs, itemThemeAttrs } from '@cocokits/angular-core';
import {
  getTreeItemProps,
  getTreeNodeConfig,
  resolveTreeEntry,
  treeAnatomy,
  type TreeItemFacts,
  type TreeNode,
} from '@cocokits/machines/tree';
import { injectCckTree, type CckTreeItemRegistration } from './tree';

/** `true` or `false` as written; an attribute without a value is `true`; not set stays `undefined`. */
const optionalBoolean = (value: boolean | string | null | undefined): boolean | undefined =>
  value === undefined || value === null ? undefined : booleanAttribute(value);

/**
 * One node of the tree. You write one for each node of `nodes`, as a direct child of the `cck-tree`. Put the
 * indicator and the text of the node inside it.
 *
 * A click on the node selects it by the selection mode, then opens or closes it when it can open. A disabled node
 * ignores clicks and keys. The tree makes the item focusable: one node is the tab stop and the arrow keys move the
 * focus between the others.
 *
 * @example
 * <cck-tree-item [node]="node"><cck-tree-item-indicator />{{ node.item.name }}</cck-tree-item>
 * @cckPart item
 * @cckSlot default - The content of the node: the indicator, an icon and the text. When not set, the node is empty.
 */
@Component({
  selector: 'cck-tree-item',
  exportAs: 'cckTreeItem',
  encapsulation: ViewEncapsulation.None,
  host: {
    '[attr.node]': 'null',
    '[attr.disabled]': 'null',
    '[attr.expandable]': 'null',
    '[attr.textvalue]': 'null',
    '[class]': 'props().class',
    '[attr.id]': 'props().id',
    '[attr.role]': 'props().role',
    '[attr.tabindex]': 'props().tabIndex',
    '[attr.aria-level]': 'props()["aria-level"]',
    '[attr.aria-setsize]': 'props()["aria-setsize"]',
    '[attr.aria-posinset]': 'props()["aria-posinset"]',
    '[attr.aria-expanded]': 'props()["aria-expanded"]',
    '[attr.aria-selected]': 'props()["aria-selected"]',
    '[attr.aria-checked]': 'props()["aria-checked"]',
    '[attr.aria-disabled]': 'props()["aria-disabled"]',
    '[attr.aria-description]': 'ariaDescription() ?? props()["aria-description"]',
    '[attr.data-expandable]': 'props()["data-expandable"]',
    '[attr.data-expanded]': 'props()["data-expanded"]',
    '[attr.data-selected]': 'props()["data-selected"]',
    '[attr.data-indeterminate]': 'props()["data-indeterminate"]',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '[style.--tree-level]': 'props().style["--tree-level"]',
    '(click)': 'props().onClick($event)',
    '(keydown)': 'props().onKeyDown($event)',
    '(mousedown)': 'keepFocus($event)',
    '(focus)': 'root._onItemFocus(item)',
    '(blur)': 'root._onItemBlur(item)',
  },
  template: `<ng-content />`,
})
export class CckTreeItem implements CckTreeItemRegistration, OnInit {
  /**
   * The node of the list this element draws, one entry of the `nodes` of the tree.
   * @cckSemantic tree.item.node
   */
  readonly node = input.required<TreeNode>();

  /**
   * Whether the node is disabled: the keys skip it and a click does nothing. When not set, the `nodeConfig` of the tree decides.
   * @cckSemantic tree.item.disabled
   */
  readonly disabled = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
    transform: optionalBoolean,
  });

  /**
   * Whether the node can open, also while it has no children yet. A node that can open without children shows no
   * child until `getChildren` returns them: load them when the expanded keys change. When not set, a node can open
   * while it has children.
   * @cckSemantic tree.item.expandable
   */
  readonly expandable = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
    transform: optionalBoolean,
  });

  /**
   * The text a typed character is matched with. When not set, the text content of the node is used.
   * @cckSemantic tree.item.textValue
   */
  readonly textValue = input<string | undefined>(undefined);

  /**
   * The description of the node, as `aria-description`. It wins over the `description` of the `nodeConfig` of the
   * tree. When not set, `nodeConfig` decides.
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly ariaDescription = input<string | undefined>(undefined, { alias: 'aria-description' });

  /** The host element. @internal */
  readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** What the item says of itself; the tree reads it for every node. @internal */
  readonly _facts: Signal<TreeItemFacts> = computed(() => ({
    disabled: this.disabled(),
    expandable: this.expandable(),
    textValue: this.textValue(),
  }));

  /** The tree. @internal */
  protected readonly root = injectCckTree('cck-tree-item');
  private readonly destroyRef = inject(DestroyRef);
  private readonly itemTheme = itemThemeAttrs(treeAnatomy);

  /** The own facts the machine lets win over the registered ones. @internal */
  readonly _own = computed(() => ({ disabled: this.disabled(), expandable: this.expandable() }));

  /** The machine's facts of this node. @internal */
  readonly _entry = computed(() => resolveTreeEntry(this.root._state(), this.node(), this._own()));

  /** This item, for the host listeners. */
  protected readonly item = this;

  /** @internal */
  protected readonly props = computed(() =>
    getTreeItemProps(this.root._state(), this.node(), this._own(), this.root._send),
  );

  constructor() {
    bindAttrs(this._element, () =>
      this.itemTheme('item', { color: getTreeNodeConfig(this.root._state(), this.node()).tone }),
    );
  }

  /** Registers with the tree once the inputs are set: the tree reads `disabled`, `expandable` and `textValue`. @internal */
  ngOnInit(): void {
    this.destroyRef.onDestroy(this.root._register(this));
  }

  /** A disabled node takes no focus from the pointer. @internal */
  protected keepFocus(event: MouseEvent): void {
    if (this._entry().disabled) event.preventDefault();
  }
}

/**
 * Finds the item an indicator sits in.
 *
 * @param part - The calling part, for the error message.
 * @returns The item.
 * @internal
 */
export function injectCckTreeItem(part: string): CckTreeItem {
  const item = inject(CckTreeItem, { optional: true });
  if (!item) throw new Error(`CocoKits: ${part} must be placed inside a <cck-tree-item>.`);
  return item;
}
