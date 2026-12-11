import { Directive, forwardRef, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type TreeOptions = CocokitsThemeConfig['components']['tree'];

/** The `size` values of the cocokits theme. */
export type CckTreeSize = TreeOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type CckTreeItemColor = TreeOptions['color']['values'][number];

/**
 * The cocokits theme options of the Tree. It sits on the same element as the base component (`cck-tree`) and
 * provides the value to it; the base renders the `data-size` attribute on the root, and the theme sizes the nodes
 * from it. The size resolves in order: the input, then the `provideCckTheme` override, then the config default;
 * `null` removes the attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-tree aria-label="Files" size="sm" [items]="files" [getKey]="getKey" [getChildren]="getChildren" />
 * @cckPart root
 */
@Directive({
  selector: 'cck-tree',
  host: {
    '[attr.size]': 'null',
  },
  providers: [
    provideThemeOptions(
      'tree',
      forwardRef(() => CckTreeTheme),
      (theme: CckTreeTheme) => ({ size: theme.size }),
    ),
  ],
})
export class CckTreeTheme {
  /**
   * Height of the rows, size of the icons and of the text.
   */
  readonly size = input<CckTreeSize | null>();
}

/**
 * The cocokits theme option of the Tree item. It sits on the same element as the base item (`cck-tree-item`) and
 * provides the value to it; the base renders the `data-color` attribute. The option resolves in order: the `tone` of
 * the `nodeConfig` of the tree, then the input, then the `provideCckTheme` override, then the config default; `null`
 * removes the attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-tree-item [node]="node" color="danger">{{ node.item.name }}</cck-tree-item>
 * @cckPart item
 */
@Directive({
  selector: 'cck-tree-item',
  host: {
    '[attr.color]': 'null',
  },
  providers: [
    provideThemeOptions(
      'tree',
      forwardRef(() => CckTreeItemTheme),
      (theme: CckTreeItemTheme) => ({ color: theme.color }),
    ),
  ],
})
export class CckTreeItemTheme {
  /**
   * Color of the node: the text color, or the danger color for a node that cannot be used.
   */
  readonly color = input<CckTreeItemColor | null>();
}
