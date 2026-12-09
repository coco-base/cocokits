import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, RefCallback } from 'react';
import type { BreadcrumbLabels } from '@cocokits/machines/breadcrumb';
import type { RenderProp } from '../internal/render-element';

/** The state of every Breadcrumb part that the function form of `render` receives. The parts have no state. */
export type BreadcrumbState = Readonly<Record<string, never>>;

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass
 * all of them, `ref` and `children` included, to one element.
 */
export interface BreadcrumbRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color' | 'children'> {
  /** Any `data-*` attribute. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part and the `ref` of the rendered element. */
  readonly ref: RefCallback<HTMLElement>;
  /** The children of the part, as you wrote them. */
  readonly children: ReactNode;
}

/** A Breadcrumb part: a function component with its `displayName`. */
export interface BreadcrumbPart<P> {
  (props: P): ReactElement;
  displayName: string;
}

/** Props of the {@link BreadcrumbRoot}. Native `nav` props pass through, and `ref` reaches the element. */
export interface BreadcrumbRootProps extends Omit<ComponentPropsWithRef<'nav'>, 'color'> {
  /**
   * The list of the trail. When not set, the navigation is empty.
   *
   * @example
   * <Breadcrumb.Root aria-label="Folder path">
   *   <Breadcrumb.List>...</Breadcrumb.List>
   * </Breadcrumb.Root>
   * @cckSemantic breadcrumb.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The accessible name of the landmark. An empty text counts as not set. When not set, `aria-labelledby` names it,
   * else the root label of the config, "Breadcrumb".
   *
   * @remarks A page with more than one Breadcrumb needs a name for each.
   * @cckSemantic breadcrumb.ariaLabel
   * @cckParity A native attribute of the element.
   * @defaultValue The root label of the config, "Breadcrumb"
   */
  readonly 'aria-label'?: string | undefined;
  /**
   * The id of the element that names the landmark. It replaces the default name. When not set, `aria-label` or the
   * root label of the config names the landmark.
   *
   * @cckSemantic breadcrumb.ariaLabelledBy
   * @cckParity A native attribute of the element.
   */
  readonly 'aria-labelledby'?: string | undefined;
  /**
   * The texts of this Breadcrumb. Set only the ones you change; the others come from the config.
   *
   * @cckSemantic breadcrumb.labels
   * @defaultValue The config, then { root: 'Breadcrumb' }
   * @example
   * <Breadcrumb.Root labels={{ root: 'Brotkrumen' }}>...</Breadcrumb.Root>
   */
  readonly labels?: Partial<BreadcrumbLabels> | undefined;
  /**
   * Replaces the `<nav>` of the Root. Pass an element, or a function of the merged props and the
   * {@link BreadcrumbState}. When not set, the part renders its own `<nav>`.
   *
   * @remarks The function must pass all props on, `ref` and `children` included, to one element. Keep a `nav` or another landmark element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<BreadcrumbRenderProps, BreadcrumbState> | undefined;
}

/** Props of the {@link BreadcrumbList}. Native `ol` props pass through, and `ref` reaches the element. */
export interface BreadcrumbListProps extends Omit<ComponentPropsWithRef<'ol'>, 'color'> {
  /**
   * The items and the separators of the trail, as direct children. When not set, the list is empty.
   *
   * @example
   * <Breadcrumb.List>
   *   <Breadcrumb.Item>...</Breadcrumb.Item>
   *   <Breadcrumb.Separator />
   *   <Breadcrumb.Item>...</Breadcrumb.Item>
   * </Breadcrumb.List>
   * @cckSemantic breadcrumb.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the `<ol>` of the list. Pass an element, or a function of the merged props and the
   * {@link BreadcrumbState}. When not set, the part renders its own `<ol>`.
   *
   * @remarks The function must pass all props on, `ref` and `children` included, to one element. Keep an `ol`: only `li` elements are valid inside it.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<BreadcrumbRenderProps, BreadcrumbState> | undefined;
}

/** Props of the {@link BreadcrumbItem}. Native `li` props pass through, and `ref` reaches the element. */
export interface BreadcrumbItemProps extends Omit<ComponentPropsWithRef<'li'>, 'color'> {
  /**
   * One link, the current page, or an ellipsis with your own control around it. When not set, the step is empty.
   *
   * @example
   * <Breadcrumb.Item>
   *   <Breadcrumb.Link href="/orders">Orders</Breadcrumb.Link>
   * </Breadcrumb.Item>
   * @cckSemantic breadcrumb.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the `<li>` of the item. Pass an element, or a function of the merged props and the
   * {@link BreadcrumbState}. When not set, the part renders its own `<li>`.
   *
   * @remarks The function must pass all props on, `ref` and `children` included, to one element. Keep an `li`: it sits in an `ol`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<BreadcrumbRenderProps, BreadcrumbState> | undefined;
}

/** Props of the {@link BreadcrumbLink}. Native `a` props pass through, and `ref` reaches the element. */
export interface BreadcrumbLinkProps extends Omit<ComponentPropsWithRef<'a'>, 'color'> {
  /**
   * The text of the link, with an icon if you like. When not set, the link has no accessible name.
   *
   * @example
   * <Breadcrumb.Link href="/orders">Orders</Breadcrumb.Link>
   * @cckSemantic breadcrumb.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the `<a>` of the link, such as a router link. Pass an element, or a function of the merged props and
   * the {@link BreadcrumbState}. When not set, the part renders its own `<a>`.
   *
   * @remarks The function must pass all props on, `ref` and `children` included, to one element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<BreadcrumbRenderProps, BreadcrumbState> | undefined;
}

/** Props of the {@link BreadcrumbPage}. Native `span` props pass through, and `ref` reaches the element. */
export interface BreadcrumbPageProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * The text of the current page, with an icon if you like. When not set, the page is empty.
   *
   * @example
   * <Breadcrumb.Page>Order 1042</Breadcrumb.Page>
   * @cckSemantic breadcrumb.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the `<span>` of the current page. Pass an element, or a function of the merged props and the
   * {@link BreadcrumbState}. When not set, the part renders its own `<span>`.
   *
   * @remarks The function must pass all props on, `ref` and `children` included, to one element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<BreadcrumbRenderProps, BreadcrumbState> | undefined;
}

/** Props of the {@link BreadcrumbSeparator}. Native `li` props pass through, and `ref` reaches the element. */
export interface BreadcrumbSeparatorProps extends Omit<ComponentPropsWithRef<'li'>, 'color'> {
  /**
   * Your own mark between two items, such as a text. When not set, the separator draws an icon.
   *
   * @example
   * <Breadcrumb.Separator>/</Breadcrumb.Separator>
   * @cckSemantic breadcrumb.default
   */
  readonly children?: ReactNode;
  /**
   * Replaces the `<li>` of the separator. Pass an element, or a function of the merged props and the
   * {@link BreadcrumbState}. When not set, the part renders its own `<li>`.
   *
   * @remarks The function must pass all props on, `ref` and `children` included, to one element. Keep an `li`: it sits in an `ol`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<BreadcrumbRenderProps, BreadcrumbState> | undefined;
}

/** Props of the {@link BreadcrumbEllipsis}. Native `span` props pass through, and `ref` reaches the element. */
export interface BreadcrumbEllipsisProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * Your own mark for the pages you left out. When not set, the ellipsis draws an icon.
   *
   * @example
   * <Breadcrumb.Ellipsis>..</Breadcrumb.Ellipsis>
   * @cckSemantic breadcrumb.default
   */
  readonly children?: ReactNode;
  /**
   * Replaces the `<span>` of the ellipsis. Pass an element, or a function of the merged props and the
   * {@link BreadcrumbState}. When not set, the part renders its own `<span>`.
   *
   * @remarks The function must pass all props on, `ref` and `children` included, to one element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<BreadcrumbRenderProps, BreadcrumbState> | undefined;
}
