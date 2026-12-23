import { Component, ViewEncapsulation, computed } from '@angular/core';
import { injectPartIconName } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { getTreeItemCheckboxProps, treeAnatomy } from '@cocokits/machines/tree';
import { injectCckTree } from './tree';
import { injectCckTreeItem } from './tree-item';

/**
 * The box inside an item that shows whether the node is selected, or partly selected when a node below it is. It is
 * decorative, so it has `aria-hidden`: the item carries the state. A click on it selects or unselects the node, with
 * the cascade of the root, and never opens or closes it.
 *
 * @remarks It is hidden unless the root is in the `multiple` mode. Left empty, it draws the icon the theme names for it, else `check`, while the node is selected and not indeterminate. You can also put your own icon in it.
 *
 * @example
 * <cck-tree-item [node]="node"><cck-tree-item-checkbox />{{ node.item.name }}</cck-tree-item>
 * @cckPart itemCheckbox
 * @cckSlot default - The mark. When not set, a selected node that is not indeterminate shows the theme's icon, else `check`.
 */
@Component({
  selector: 'cck-tree-item-checkbox',
  exportAs: 'cckTreeItemCheckbox',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: {
    '[class]': 'props().class',
    '[attr.aria-hidden]': 'props()["aria-hidden"]',
    '[attr.hidden]': 'props().hidden === true ? "" : null',
    '[attr.data-selected]': 'props()["data-selected"]',
    '[attr.data-indeterminate]': 'props()["data-indeterminate"]',
    '(click)': 'props().onClick($event)',
  },
  template: `<ng-content>
    @if (props()['data-selected'] !== undefined && props()['data-indeterminate'] === undefined) {
      <cck-svg-icon [iconName]="iconName()" />
    }
  </ng-content>`,
})
export class CckTreeItemCheckbox {
  private readonly root = injectCckTree('cck-tree-item-checkbox');
  private readonly item = injectCckTreeItem('cck-tree-item-checkbox');
  /** @internal */
  protected readonly props = computed(() =>
    getTreeItemCheckboxProps(this.root._state(), this.item.node(), this.item._own(), this.root._send),
  );
  /** The theme's icon when registered, else the default; drawn when you give no content and the node is selected, not indeterminate. */
  protected readonly iconName = injectPartIconName(treeAnatomy.block, 'itemCheckbox');
}
