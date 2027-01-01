import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, RefCallback } from 'react';
import type {
  PaginatorChangeDetails,
  PaginatorChangeReason,
  PaginatorLabels,
  PaginatorPageDetails,
  PaginatorPageItem,
  PaginatorRangeDetails,
} from '@cocokits/machines/paginator';
import type { RenderProp } from '../internal/render-element';

export type {
  PaginatorChangeDetails,
  PaginatorChangeReason,
  PaginatorLabels,
  PaginatorPageDetails,
  PaginatorPageItem,
  PaginatorRangeDetails,
};

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass
 * all of them, `ref` included, to one element.
 */
export interface PaginatorRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute, such as `data-disabled`, `data-current` and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part, the `ref` of the rendered element and the `ref` of the part itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/** The state of the Root that the function form of `render` receives. */
export interface PaginatorRootState {
  /** The current page, 0-based. */
  readonly pageIndex: number;
  /** Items per page. */
  readonly pageSize: number;
  /** The count of pages. */
  readonly pageCount: number;
  /** Whether the paginator is disabled. */
  readonly disabled: boolean;
}

/** The state of a control or an item that the function form of `render` receives. */
export interface PaginatorButtonState {
  /** Whether the control cannot be used: it cannot move, or the paginator is disabled. */
  readonly disabled: boolean;
}

/** The state of an item that the function form of `render` receives. */
export interface PaginatorItemState extends PaginatorButtonState {
  /** Whether the item is the page of `pageIndex`. */
  readonly current: boolean;
}

/** The `render` prop of a part that has no state of its own. */
type PartRender = RenderProp<PaginatorRenderProps, undefined> | undefined;

/**
 * Props of the {@link PaginatorRoot}. Native `div` props pass through.
 */
export interface PaginatorRootProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'color' | 'defaultValue' | 'onChange' | 'dir'
> {
  /**
   * The parts of the paginator, in the order you want them: `Paginator.PageSizeLabel`, `Paginator.PageSize`,
   * `Paginator.RangeLabel` and `Paginator.Controls`. When not set, the root is empty.
   *
   * @example
   * <Paginator.Root length={237} pageSizeOptions={[10, 25, 50]}>
   *   <Paginator.PageSizeLabel />
   *   <Paginator.PageSize />
   *   <Paginator.RangeLabel />
   *   <Paginator.Controls>
   *     <Paginator.Previous />
   *     <Paginator.Next />
   *   </Paginator.Controls>
   * </Paginator.Root>
   * @cckSemantic paginator.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The current page, 0-based. Setting it makes the page controlled. If you do not update it after
   * `onPageIndexChange`, the change still shows.
   *
   * @remarks
   * A value beyond the last page is kept as given: next and last cannot move, and nothing is changed for you.
   *
   * @defaultValue 0
   * @example
   * <Paginator.Root pageIndex={page} onPageIndexChange={setPage} length={237}>
   *   ...
   * </Paginator.Root>
   * @cckSemantic paginator.pageIndex
   */
  readonly pageIndex?: number | undefined;
  /**
   * The start page of a paginator that you do not control with `pageIndex`, 0-based.
   *
   * @defaultValue 0
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultPageIndex?: number | undefined;
  /**
   * Called when the user goes to another page, with the new page index and a details object with the `reason` and
   * the `event`. A press on a control or an item calls it, and so does a page-size change that moves the page.
   * It is never called when you change `pageIndex` yourself.
   *
   * @example
   * <Paginator.Root onPageIndexChange={(pageIndex, details) => console.log(pageIndex, details.reason)} length={237}>
   *   ...
   * </Paginator.Root>
   * @cckSemantic paginator.pageIndexChange
   * @cckParity The change callback of this component.
   */
  readonly onPageIndexChange?: ((pageIndex: number, details: PaginatorChangeDetails) => void) | undefined;
  /**
   * Items per page. Setting it makes the size controlled. When not set, the size comes from the config
   * `pageSize`, else the first of `pageSizeOptions`, else 50.
   *
   * @remarks When not set, it follows the config and the options until the user picks a size.
   *
   * @defaultValue 50
   * @cckSemantic paginator.pageSize
   */
  readonly pageSize?: number | undefined;
  /**
   * The start page size of a paginator that you do not control with `pageSize`. When not set, the size comes from
   * the config `pageSize`, else the first of `pageSizeOptions`, else 50.
   *
   * @remarks When not set, it follows the config and the options until the user picks a size.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultPageSize?: number | undefined;
  /**
   * Called when the user picks another page size, with the new size and a details object with the `reason` and
   * the `event`. It is never called when you change `pageSize` yourself, and a form reset keeps the size.
   *
   * @remarks
   * When the page changes with the size, `onPageSizeChange` is called first, then `onPageIndexChange`.
   *
   * @example
   * <Paginator.Root onPageSizeChange={(pageSize) => console.log(pageSize)} length={237}>
   *   ...
   * </Paginator.Root>
   * @cckSemantic paginator.pageSizeChange
   * @cckParity The change callback of this component.
   */
  readonly onPageSizeChange?: ((pageSize: number, details: PaginatorChangeDetails) => void) | undefined;
  /**
   * The count of all items.
   *
   * @defaultValue 0
   * @cckSemantic paginator.length
   */
  readonly length?: number | undefined;
  /**
   * The page sizes the user can pick, in any order. The current size is added when it is missing. With fewer than
   * two sizes, the size shows as plain text.
   *
   * @defaultValue []
   * @example
   * <Paginator.Root pageSizeOptions={[10, 25, 50, 100]} length={237}>
   *   ...
   * </Paginator.Root>
   * @cckSemantic paginator.pageSizeOptions
   */
  readonly pageSizeOptions?: readonly number[] | undefined;
  /**
   * Sizes the window of page items: it holds `2 * siblingCount + 1` pages, centered on the current page on the first
   * draw. It moves only when the current page leaves it. `siblingCount` is a whole number, 0 or more; with `0` the window holds one
   * page.
   *
   * @defaultValue 2
   * @cckSemantic paginator.siblingCount
   */
  readonly siblingCount?: number | undefined;
  /**
   * Whether the first and the last page always show in the list, with an ellipsis where pages are skipped.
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
   * <Paginator.Root
   *   labels={{ pageSize: 'Rows', range: (d) => `${d.format(d.start)} to ${d.format(d.end)} of ${d.format(d.length)}` }}
   *   length={237}
   * >
   *   ...
   * </Paginator.Root>
   * @cckSemantic paginator.labels
   */
  readonly labels?: Partial<PaginatorLabels> | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<PaginatorRenderProps, PaginatorRootState> | undefined;
}

/** Props of the {@link PaginatorPageSizeLabel}. Native `span` props pass through. It takes no children. */
export interface PaginatorPageSizeLabelProps extends Omit<ComponentPropsWithRef<'span'>, 'color' | 'children'> {
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: PartRender;
}

/** Props of the {@link PaginatorPageSize}. Native `div` props pass through. It takes no children. */
export interface PaginatorPageSizeProps extends Omit<ComponentPropsWithRef<'div'>, 'color' | 'children'> {
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: PartRender;
}

/** Props of the {@link PaginatorRangeLabel}. Native `div` props pass through. It takes no children. */
export interface PaginatorRangeLabelProps extends Omit<ComponentPropsWithRef<'div'>, 'color' | 'children'> {
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: PartRender;
}

/** Props of the {@link PaginatorControls}. Native `nav` props pass through. Name it with `aria-label` or `aria-labelledby`. */
export interface PaginatorControlsProps extends Omit<ComponentPropsWithRef<'nav'>, 'color'> {
  /**
   * The controls and the list: `Paginator.First`, `Paginator.Previous`, `Paginator.List`, `Paginator.Next` and
   * `Paginator.Last`, in the order you want. When not set, the nav is empty.
   *
   * @example
   * <Paginator.Controls>
   *   <Paginator.Previous />
   *   <Paginator.List />
   *   <Paginator.Next />
   * </Paginator.Controls>
   * @cckSemantic paginator.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The accessible name of the navigation landmark. When not set, the name is `labels.controls`. With more than
   * one paginator on a page, give each its own name.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly 'aria-label'?: string | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: PartRender;
}

/** Props of {@link PaginatorFirst}, {@link PaginatorPrevious}, {@link PaginatorNext} and {@link PaginatorLast}. Native `button` props pass through. */
export interface PaginatorControlProps extends Omit<ComponentPropsWithRef<'button'>, 'color'> {
  /**
   * Content that replaces the icon of the control. When not set, the control draws its icon.
   *
   * @example
   * <Paginator.Next>Next</Paginator.Next>
   * @cckSemantic paginator.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<PaginatorRenderProps, PaginatorButtonState> | undefined;
}

/** Props of the {@link PaginatorList}. Native `div` props pass through. */
export interface PaginatorListProps extends Omit<ComponentPropsWithRef<'div'>, 'color' | 'children'> {
  /**
   * What the list holds. When not set, the list draws the page items and the ellipses. Give a function of
   * `{ items }` (a list of `PaginatorPageItem`) to draw your own, or any nodes.
   *
   * @example
   * <Paginator.List>
   *   {({ items }) => items.map((item, index) =>
   *     item.type === 'page' ? <Paginator.Item key={index} pageIndex={item.pageIndex} /> : <Paginator.Ellipsis key={index} />,
   *   )}
   * </Paginator.List>
   * @cckSemantic paginator.default
   */
  readonly children?: ReactNode | ((state: PaginatorListState) => ReactNode) | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: PartRender;
}

/** What the function form of the `children` of the {@link PaginatorList} receives. */
export interface PaginatorListState {
  /** The items to draw: pages and ellipses, in order. */
  readonly items: readonly PaginatorPageItem[];
}

/** Props of the {@link PaginatorItem}. Native `button` props pass through. */
export interface PaginatorItemProps extends Omit<ComponentPropsWithRef<'button'>, 'color'> {
  /**
   * The page this item goes to, 0-based.
   *
   * @example
   * <Paginator.Item pageIndex={2} />
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly pageIndex: number;
  /**
   * Content that replaces the page number. When not set, the item shows `pageIndex + 1` in the locale of the app.
   *
   * @example
   * <Paginator.Item pageIndex={2}>Third</Paginator.Item>
   * @cckSemantic paginator.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<PaginatorRenderProps, PaginatorItemState> | undefined;
}

/** Props of the {@link PaginatorEllipsis}. Native `span` props pass through. */
export interface PaginatorEllipsisProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * Content that replaces the "…". When not set, the ellipsis shows "…".
   *
   * @example
   * <Paginator.Ellipsis>More</Paginator.Ellipsis>
   * @cckSemantic paginator.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: PartRender;
}

/** A Paginator part: a function component with its `displayName`. */
export interface PaginatorPart<P> {
  (props: P): ReactElement;
  displayName: string;
}
