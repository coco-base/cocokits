'use client';

import { useContext, type ReactElement } from 'react';
import { Paginator as BasePaginator, type PaginatorPageSizeProps } from '@cocokits/react/paginator';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import { PaginatorThemeContext } from './theme-contexts';

function ThemedPaginatorPageSize(props: PaginatorPageSizeProps): ReactElement {
  const root = useContext(PaginatorThemeContext);
  return (
    <ThemeOptionsProvider componentName="select" options={{ size: root.selectSize }}>
      <BasePaginator.PageSize {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link Paginator.PageSize} component and its `displayName`. */
export interface PaginatorPageSizeComponent {
  (props: PaginatorPageSizeProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Paginator page-size part. It renders the base part and supplies the `size` of its `Paginator.Root` to
 * the Select inside. The part takes no option of its own and renders no theme attribute: the Select is the one that
 * shows the size.
 *
 * @example
 * <Paginator.PageSize />
 * @cckPart pageSize
 */
export const PaginatorPageSize: PaginatorPageSizeComponent = Object.assign(ThemedPaginatorPageSize, {
  displayName: 'Paginator.PageSize',
});
