import type { Component } from 'vue';
import type { PaginatorRootProps as BasePaginatorRootProps } from '@cocokits/vue/paginator';
import type { AsTag } from '@cocokits/vue-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type PaginatorOptions = CocokitsThemeConfig['components']['paginator'];

/** The `size` values of the cocokits theme. */
export type PaginatorSize = PaginatorOptions['size']['values'][number];

/**
 * Props of the cocokits PaginatorRoot. It renders the base PaginatorRoot and supplies `size` to it, which renders
 * `data-size` on the root; the theme sizes the controls and the items from it. The page-size Select takes the same
 * size. The size resolves as own option, then `ThemeProvider` override, then config default; `null` removes the
 * attribute. Bind the page with `v-model:page-index` and the page size with `v-model:page-size`; native attributes
 * and listeners fall through to the base.
 *
 * @example
 * <PaginatorRoot v-model:page-index="page" :length="237" :page-size-options="[10, 25, 50]" size="md">
 *   <PaginatorRangeLabel />
 *   <PaginatorControls><PaginatorPrevious /><PaginatorNext /></PaginatorControls>
 * </PaginatorRoot>
 * @cckPart root
 */
export interface PaginatorRootProps extends BasePaginatorRootProps {
  /**
   * Size of the controls and the items, and of the page-size Select.
   */
  readonly size?: PaginatorSize | null | undefined;
}

/**
 * Props of the cocokits PaginatorPageSize. It renders the base PaginatorPageSize and supplies the `size` of its
 * `PaginatorRoot` to the Select inside. The part has no option of its own and renders no theme attribute.
 *
 * @example
 * <PaginatorPageSize />
 * @cckPart pageSize
 */
export interface PaginatorPageSizeProps {
  /**
   * The tag or component to render in place of the element of the part. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   * @cckSemantic none
   * @cckParity The render mode only passes through to the base part; it is no theme option.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. When not
   * set, the part renders its own element.
   * @cckSemantic none
   * @cckParity The render mode only passes through to the base part; it is no theme option.
   */
  readonly asChild?: boolean | undefined;
}
