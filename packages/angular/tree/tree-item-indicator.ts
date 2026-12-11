import { Component, ViewEncapsulation, computed } from '@angular/core';
import { injectPartIconName } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { getTreeItemIndicatorProps, treeAnatomy } from '@cocokits/machines/tree';
import { injectCckTree } from './tree';
import { injectCckTreeItem } from './tree-item';

/**
 * The open or closed sign inside an item. It is decorative, so it has `aria-hidden`: the keys act on the node. A
 * click on it opens or closes the node without selecting it.
 *
 * @remarks It is hidden while the node cannot open. Leave it empty to draw the icon the theme names for it, else `chevron-down`, or put your own icon in it.
 *
 * @example
 * <cck-tree-item [node]="node"><cck-tree-item-indicator />{{ node.item.name }}</cck-tree-item>
 * @cckPart itemIndicator
 * @cckSlot default - The sign. When not set, the indicator draws the icon the theme names for it, else `chevron-down`.
 */
@Component({
  selector: 'cck-tree-item-indicator',
  exportAs: 'cckTreeItemIndicator',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: {
    '[class]': 'props().class',
    '[attr.aria-hidden]': 'props()["aria-hidden"]',
    '[attr.hidden]': 'props().hidden === true ? "" : null',
    '[attr.data-expanded]': 'props()["data-expanded"]',
    '(click)': 'props().onClick($event)',
  },
  template: `<ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content>`,
})
export class CckTreeItemIndicator {
  private readonly root = injectCckTree('cck-tree-item-indicator');
  private readonly item = injectCckTreeItem('cck-tree-item-indicator');
  /** @internal */
  protected readonly props = computed(() =>
    getTreeItemIndicatorProps(this.root._state(), this.item.node(), this.item._own(), this.root._send),
  );
  /** The theme's icon when registered, else the default; drawn when you give no content. */
  protected readonly iconName = injectPartIconName(treeAnatomy.block, 'itemIndicator');
}
