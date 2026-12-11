'use client';

import type { ReactElement } from 'react';
import { Tree as BaseTree, type TreeItemProps as BaseTreeItemProps } from '@cocokits/react/tree';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type TreeOptions = CocokitsThemeConfig['components']['tree'];

/** The `color` values of the cocokits theme. */
export type TreeItemColor = TreeOptions['color']['values'][number];

/** Props of the themed {@link Tree.Item}: the base props plus the cocokits `color`. */
export interface TreeItemProps extends BaseTreeItemProps {
  /**
   * Color of the node: the text color, or the danger color for a node that cannot be used.
   */
  readonly color?: TreeItemColor | null | undefined;
}

function ThemedTreeItem({ color, ...props }: TreeItemProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="tree" options={{ color }}>
      <BaseTree.Item {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link Tree.Item} component and its `displayName`. */
export interface TreeItemComponent {
  (props: TreeItemProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Tree item. It renders the base item and supplies `color` to it, which renders `data-color` on the
 * item. The option resolves in order: the `tone` of the `nodeConfig` of the tree, then the prop, then the
 * `ThemeProvider` override, then the config default; `null` removes the attribute. The theme needs a
 * `ThemeProvider`.
 *
 * @example
 * <Tree.Item node={node} color="danger">{node.item.name}</Tree.Item>
 * @cckPart item
 */
export const TreeItem: TreeItemComponent = Object.assign(ThemedTreeItem, {
  displayName: 'Tree.Item',
});
