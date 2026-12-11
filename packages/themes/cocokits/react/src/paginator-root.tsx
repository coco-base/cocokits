'use client';

import { useMemo, type ReactElement } from 'react';
import {
  Paginator as BasePaginator,
  type PaginatorRootProps as BasePaginatorRootProps,
} from '@cocokits/react/paginator';
import { ThemeOptionsProvider, useThemeAttrs } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { PaginatorThemeContext } from './theme-contexts';

type PaginatorOptions = CocokitsThemeConfig['components']['paginator'];

/** The `size` values of the cocokits theme. */
export type PaginatorSize = PaginatorOptions['size']['values'][number];

/** Props of the themed {@link Paginator.Root}: the base props plus the cocokits `size`. */
export interface PaginatorRootProps extends BasePaginatorRootProps {
  /**
   * Size of the controls and the items, and of the page-size Select.
   */
  readonly size?: PaginatorSize | null | undefined;
}

/** Only the option names matter to the resolver: the size of the root, without the override of the own prop. */
const sizeAnatomy = { block: 'paginator', parts: { root: {} } } as const;

function ThemedPaginatorRoot({ size, ...props }: PaginatorRootProps): ReactElement {
  // The size the paginator would have without its own prop (override, then default), so the Select follows it.
  const fallback = useThemeAttrs(sizeAnatomy).root['data-size'] as PaginatorSize | undefined;
  const selectSize = size === undefined ? (fallback ?? null) : size;
  const inner = useMemo(() => ({ selectSize }), [selectSize]);
  return (
    <PaginatorThemeContext value={inner}>
      <ThemeOptionsProvider componentName="paginator" options={{ size }}>
        <BasePaginator.Root {...props} />
      </ThemeOptionsProvider>
    </PaginatorThemeContext>
  );
}

/** The themed {@link Paginator.Root} component and its `displayName`. */
export interface PaginatorRootComponent {
  (props: PaginatorRootProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Paginator root. It renders the base root and supplies `size` to it, which renders `data-size` on the
 * root; the theme sizes the controls and the items from it. The page-size Select takes the same size. The size
 * resolves in order: the prop, then the `ThemeProvider` override, then the config default; `null` removes the
 * attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Paginator.Root length={237} pageSizeOptions={[10, 25, 50]} size="md">
 *   <Paginator.RangeLabel />
 *   <Paginator.Controls><Paginator.Previous /><Paginator.Next /></Paginator.Controls>
 * </Paginator.Root>
 * @cckPart root
 */
export const PaginatorRoot: PaginatorRootComponent = Object.assign(ThemedPaginatorRoot, {
  displayName: 'Paginator.Root',
});
