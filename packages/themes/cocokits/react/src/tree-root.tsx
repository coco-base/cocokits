'use client';

import type { ReactElement } from 'react';
import { Tree as BaseTree, type TreeRootProps as BaseTreeRootProps } from '@cocokits/react/tree';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type TreeOptions = CocokitsThemeConfig['components']['tree'];

/** The `size` values of the cocokits theme. */
export type TreeSize = TreeOptions['size']['values'][number];

/** Props of the themed {@link Tree.Root}: the base props plus the cocokits `size`. */
export interface TreeRootProps<T = unknown> extends BaseTreeRootProps<T> {
  /**
   * Height of the rows, size of the icons and of the text.
   */
  readonly size?: TreeSize | null | undefined;
}

function ThemedTreeRoot<T>({ size, ...props }: TreeRootProps<T>): ReactElement {
  return (
    <ThemeOptionsProvider componentName="tree" options={{ size }}>
      <BaseTree.Root<T> {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link Tree.Root} component, generic over the item type, and its `displayName`. */
export interface TreeRootComponent {
  <T>(props: TreeRootProps<T>): ReactElement;
  displayName: string;
}

/**
 * The cocokits Tree root. It renders the base Tree root and supplies `size` to it, which renders `data-size` on the
 * root. The option resolves in order: the prop, then the `ThemeProvider` override, then the config default; `null`
 * removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Tree.Root<FileItem> aria-label="Files" size="sm" items={files} getKey={(file) => file.id} getChildren={(file) => file.children}>
 *   {(nodes) => nodes.map((node) => <Tree.Item key={node.key} node={node}>{node.item.name}</Tree.Item>)}
 * </Tree.Root>
 * @cckPart root
 */
export const TreeRoot: TreeRootComponent = Object.assign(ThemedTreeRoot, {
  displayName: 'Tree.Root',
});
