import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type {
  PaginatorChangeReason,
  PaginatorLabels,
  PaginatorPageDetails,
  PaginatorPageItem,
  PaginatorRangeDetails,
} from '@cocokits/machines/paginator';

export type { PaginatorChangeReason, PaginatorLabels, PaginatorPageDetails, PaginatorPageItem, PaginatorRangeDetails };

/**
 * Moves through a long list in pages. It renders a `<div>` with no role and holds the other parts, in the order you
 * write them. It has the page (`pageIndex`, 0-based), the page size and the count of items (`length`).
 *
 * `pageIndex` and `pageSize` are each bound with `v-model:page-index` and `v-model:page-size`, or uncontrolled with a
 * start value. An `update:` event is emitted only on a user action. When the user picks another page size,
 * `update:pageSize` is emitted first, then `update:pageIndex` when the page moved with it.
 *
 * Numbers and texts follow the app-wide `locale` and the `labels`.
 *
 * @example
 * <PaginatorRoot v-model:page-index="page" :length="237" :page-size-options="[10, 25, 50]">
 *   <PaginatorPageSizeLabel />
 *   <PaginatorPageSize />
 *   <PaginatorRangeLabel />
 *   <PaginatorControls>
 *     <PaginatorPrevious />
 *     <PaginatorNext />
 *   </PaginatorControls>
 * </PaginatorRoot>
 * @example
 * <PaginatorRoot :length="237" show-edges>
 *   <PaginatorControls>
 *     <PaginatorFirst />
 *     <PaginatorPrevious />
 *     <PaginatorList #default="{ items }">
 *       <template v-for="(item, index) in items" :key="index">
 *         <PaginatorItem v-if="item.type === 'page'" :page-index="item.pageIndex" />
 *         <PaginatorEllipsis v-else />
 *       </template>
 *     </PaginatorList>
 *     <PaginatorNext />
 *     <PaginatorLast />
 *   </PaginatorControls>
 * </PaginatorRoot>
 *
 * @cckPart root
 */
export interface PaginatorRootProps {
  /**
   * The current page, 0-based, bound with `v-model:page-index`. When not set, the paginator keeps its own page,
   * which starts as `defaultPageIndex`.
   *
   * @remarks
   * A value beyond the last page is kept as given: next and last cannot move, and nothing is changed for you.
   *
   * @defaultValue 0
   * @example
   * <PaginatorRoot v-model:page-index="page" :length="237">
   *   ...
   * </PaginatorRoot>
   * @cckSemantic paginator.pageIndex
   * @cckParity Bound with `v-model:page-index`.
   */
  readonly pageIndex?: number | undefined;
  /**
   * The modifiers of `v-model:page-index`. Vue fills it. The component declares it so the modifiers do not reach the
   * DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly pageIndexModifiers?: Record<string, true> | undefined;
  /**
   * The start page of a paginator whose `v-model:page-index` is not bound, 0-based. It is read once, when the
   * paginator is created.
   *
   * @defaultValue 0
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultPageIndex?: number | undefined;
  /**
   * Items per page, bound with `v-model:page-size`. When not set, the paginator keeps its own size, which starts as
   * `defaultPageSize`, else the config `pageSize`, else the first of `pageSizeOptions`, else 50.
   *
   * @remarks Without a `defaultPageSize` it follows the config and the options until the user picks a size.
   *
   * @defaultValue 50
   * @cckSemantic paginator.pageSize
   * @cckParity Bound with `v-model:page-size`.
   */
  readonly pageSize?: number | undefined;
  /**
   * The modifiers of `v-model:page-size`. Vue fills it. The component declares it so the modifiers do not reach the
   * DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly pageSizeModifiers?: Record<string, true> | undefined;
  /**
   * The start page size of a paginator whose `v-model:page-size` is not bound. It is read once, when the paginator
   * is created. When not set, the size comes from the config `pageSize`, else the first of `pageSizeOptions`, else
   * 50.
   *
   * @remarks When not set, it follows the config and the options until the user picks a size.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultPageSize?: number | undefined;
  /**
   * The count of all items.
   *
   * @defaultValue 0
   * @cckSemantic paginator.length
   */
  readonly length?: number | undefined;
  /**
   * The page sizes the user can pick, in any order. When not set, the `pageSizeOptions` of the config apply, else none.
   *
   * @remarks
   * The current size is added when it is missing. With fewer than two sizes, the size shows as plain text.
   *
   * @defaultValue []
   * @example
   * <PaginatorRoot :page-size-options="[10, 25, 50, 100]" :length="237">
   *   ...
   * </PaginatorRoot>
   * @cckSemantic paginator.pageSizeOptions
   */
  readonly pageSizeOptions?: readonly number[] | undefined;
  /**
   * Sizes the window of page items: it holds `2 * siblingCount + 1` pages, centered on the current page on the first
   * draw. It moves only when the current page leaves it. When not set, the `siblingCount` of the config applies, else 2.
   *
   * @remarks `siblingCount` is a whole number, 0 or more; with `0` the window holds one page.
   * @defaultValue 2
   * @cckSemantic paginator.siblingCount
   */
  readonly siblingCount?: number | undefined;
  /**
   * Whether the first and the last page always show in the list, with an ellipsis where pages are skipped. When not
   * set, the `showEdges` of the config applies, else `false`.
   *
   * @defaultValue false
   * @cckSemantic paginator.showEdges
   */
  readonly showEdges?: boolean | undefined;
  /**
   * Whether the paginator is disabled: every control, every item and the page-size select.
   *
   * @defaultValue false
   * @cckSemantic paginator.disabled
   */
  readonly disabled?: boolean | undefined;
  /**
   * The texts of the paginator. Give only the ones you change. When not set, the config and then the built-in
   * English texts are used.
   *
   * @remarks
   * Each text merges with the config and the defaults. `page` and `range` are functions of a details object with a
   * `format` for numbers in the locale of the app.
   *
   * @example
   * <PaginatorRoot :labels="{ pageSize: 'Rows' }" :length="237">
   *   ...
   * </PaginatorRoot>
   * @cckSemantic paginator.labels
   */
  readonly labels?: Partial<PaginatorLabels> | undefined;
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class and `data-*`
   * attributes. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. When
   * not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/** The events of the PaginatorRoot. */
export interface PaginatorRootEmits {
  /**
   * Emits the new page, 0-based, for `v-model:page-index` after the user goes to another page. A press on a control, an
   * item, or a page-size change that moves the page does it. It is not emitted when you change `pageIndex` yourself.
   *
   * It carries the new page only, and no reason.
   *
   * @example
   * <PaginatorRoot :page-index="page" @update:page-index="(next) => (page = next)" :length="237">
   *   ...
   * </PaginatorRoot>
   * @cckSemantic paginator.pageIndexChange
   * @cckParity The `update:pageIndex` event is the only change event of the page; it carries no reason.
   */
  'update:pageIndex': [pageIndex: number];
  /**
   * Emits the new page size for `v-model:page-size` after the user picks another size. It is not emitted when you
   * change `pageSize` yourself, and a form reset keeps the size.
   *
   * When the page changes with the size, `update:pageSize` is emitted first, then `update:pageIndex`.
   *
   * @example
   * <PaginatorRoot v-model:page-size="size" :length="237">
   *   ...
   * </PaginatorRoot>
   * @cckSemantic paginator.pageSizeChange
   * @cckParity The `update:pageSize` event is the only change event of the size; it carries no reason.
   */
  'update:pageSize': [pageSize: number];
}

/** The two props of a part that renders an element: the tag, and the merge onto a child. */
export interface PaginatorPartBase {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class and its
   * attributes. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * part then puts its own content inside the child. When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The visible text of the page-size control. It renders a `<span>` with `aria-hidden="true"`, and its text is
 * `labels.pageSize`. It takes no children.
 *
 * @example
 * <PaginatorPageSizeLabel />
 *
 * @cckPart pageSizeLabel
 */
export type PaginatorPageSizeLabelProps = PaginatorPartBase;

/**
 * The page-size control. It renders a `<div>` that holds the Select that picks the page size, named by
 * `labels.pageSize`. It takes no children.
 *
 * @remarks
 * With fewer than two sizes to pick from, it holds the size as plain text.
 *
 * @example
 * <PaginatorPageSize />
 *
 * @cckPart pageSize
 */
export type PaginatorPageSizeProps = PaginatorPartBase;

/**
 * The shown range, such as "1–10 of 237", in a `<div>` with `role="status"` so a change is read out.
 *
 * @remarks
 * The text is `labels.range`. The part takes no children.
 *
 * @example
 * <PaginatorRangeLabel />
 *
 * @cckPart rangeLabel
 */
export type PaginatorRangeLabelProps = PaginatorPartBase;

/**
 * The navigation landmark that holds the controls and the list. It renders a `<nav>` named by `aria-label`, or
 * `labels.controls` when you give none. With more than one paginator on a page, give each its own name.
 *
 * @example
 * <PaginatorControls aria-label="Orders pages">
 *   <PaginatorPrevious />
 *   <PaginatorList />
 *   <PaginatorNext />
 * </PaginatorControls>
 *
 * @cckPart controls
 */
export type PaginatorControlsProps = PaginatorPartBase;

/**
 * A control that goes to the first page. It renders a `<button>` named by `labels.firstPage`. It stays focusable when it cannot
 * move: it gets `aria-disabled`, `tabindex="-1"` and `data-disabled`, never a native `disabled`.
 *
 * @example
 * <PaginatorFirst />
 *
 * @cckPart first
 */
export type PaginatorFirstProps = PaginatorPartBase;

/**
 * A control that goes to the previous page. It renders a `<button>` named by `labels.previousPage`. It stays focusable when it cannot
 * move: it gets `aria-disabled`, `tabindex="-1"` and `data-disabled`, never a native `disabled`.
 *
 * @example
 * <PaginatorPrevious />
 *
 * @cckPart previous
 */
export type PaginatorPreviousProps = PaginatorPartBase;

/**
 * A control that goes to the next page. It renders a `<button>` named by `labels.nextPage`. It stays focusable when it cannot
 * move: it gets `aria-disabled`, `tabindex="-1"` and `data-disabled`, never a native `disabled`.
 *
 * @example
 * <PaginatorNext />
 *
 * @cckPart next
 */
export type PaginatorNextProps = PaginatorPartBase;

/**
 * A control that goes to the last page. It renders a `<button>` named by `labels.lastPage`. It stays focusable when it cannot
 * move: it gets `aria-disabled`, `tabindex="-1"` and `data-disabled`, never a native `disabled`.
 *
 * @example
 * <PaginatorLast />
 *
 * @cckPart last
 */
export type PaginatorLastProps = PaginatorPartBase;

/**
 * The items and the ellipses of the pages. It renders a `<div>` with no role.
 *
 * @example
 * <PaginatorList />
 *
 * @cckPart list
 */
export type PaginatorListProps = PaginatorPartBase;

/** What the slot of the {@link PaginatorListProps} receives. */
export interface PaginatorListSlotProps {
  /**
   * The items to draw: pages and ellipses, in order.
   *
   * @cckSemantic none
   * @cckParity Slot prop: the items of the list.
   */
  readonly items: readonly PaginatorPageItem[];
}

/**
 * A button that goes to one page. It renders a `<button>` named by `labels.page`. The current page has
 * `aria-current="page"` and `data-current`.
 *
 * @example
 * <PaginatorItem :page-index="2" />
 *
 * @cckPart item
 */
export interface PaginatorItemProps extends PaginatorPartBase {
  /**
   * The page this item goes to, 0-based.
   *
   * @example
   * <PaginatorItem :page-index="2" />
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly pageIndex: number;
}

/**
 * Decorative "…" where pages are skipped. It renders a `<span>` with `aria-hidden="true"`.
 *
 * @example
 * <PaginatorEllipsis />
 *
 * @cckPart ellipsis
 */
export type PaginatorEllipsisProps = PaginatorPartBase;
