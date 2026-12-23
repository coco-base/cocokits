import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type { BreadcrumbLabels } from '@cocokits/machines/breadcrumb';

/**
 * The navigation landmark of the trail. It renders a `<nav>` that holds one `BreadcrumbList`. It is named "Breadcrumb"
 * by default; name it with `aria-label` or `aria-labelledby`, or change the default text with `labels`.
 *
 * Give each Breadcrumb on a page its own name. Native attributes fall through to the `<nav>`. The base has no state,
 * no event and no key: Tab and Enter are the native keys of the links.
 *
 * @example
 * <BreadcrumbRoot aria-label="Folder path">
 *   <BreadcrumbList>
 *     <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
 *     <BreadcrumbSeparator />
 *     <BreadcrumbItem><BreadcrumbEllipsis /></BreadcrumbItem>
 *     <BreadcrumbSeparator />
 *     <BreadcrumbItem><BreadcrumbPage>Orders</BreadcrumbPage></BreadcrumbItem>
 *   </BreadcrumbList>
 * </BreadcrumbRoot>
 *
 * @cckPart root
 */
export interface BreadcrumbRootProps {
  /**
   * The name of the landmark. It wins over `labels.root`; an empty string counts as not set. Write it as `aria-label`
   * in a template.
   *
   * @remarks The prop is the camel-case form of `aria-label`.
   * @cckSemantic breadcrumb.ariaLabel
   * @defaultValue The root label of the config, "Breadcrumb"
   */
  readonly ariaLabel?: string | undefined;
  /**
   * The id of the element that names the landmark. It is the `aria-labelledby` of the `<nav>`. When not set, the
   * landmark has `aria-label`, or the root label of the config.
   *
   * @cckSemantic breadcrumb.ariaLabelledBy
   */
  readonly ariaLabelledby?: string | undefined;
  /**
   * The built-in texts. Set only the ones you change: `root` is the name of the landmark when you give no
   * `aria-label` or `aria-labelledby`. It wins over the Breadcrumb provider and the app-wide `breadcrumb` key.
   *
   * @cckSemantic breadcrumb.labels
   * @cckParity An object prop in every framework.
   * @defaultValue The config, then { root: 'Breadcrumb' }
   */
  readonly labels?: Partial<BreadcrumbLabels> | undefined;
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class and ARIA. It is
   * ignored with `asChild`.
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
   * child keeps its own props and gets the class and the ARIA attributes of the part. When not set, the part renders
   * its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The ordered trail. It renders an `<ol>` that holds the items and the separators, as direct children. Keep the
 * element an `ol`: with `as` or `asChild`, the replacement must stay an `ol`.
 *
 * @example
 * <BreadcrumbList>
 *   <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
 * </BreadcrumbList>
 *
 * @cckPart list
 */
export interface BreadcrumbListProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class and ARIA. It is
   * ignored with `asChild`.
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
   * child keeps its own props and gets the class and the ARIA attributes of the part. When not set, the part renders
   * its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * One step of the trail. It renders an `<li>` that holds one link, the page, or an ellipsis with the control around it.
 * Keep the element an `li`: with `as` or `asChild`, the replacement must stay an `li`.
 *
 * @example
 * <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
 *
 * @cckPart item
 */
export interface BreadcrumbItemProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class and ARIA. It is
   * ignored with `asChild`.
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
   * child keeps its own props and gets the class and the ARIA attributes of the part. When not set, the part renders
   * its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * A link to a parent page. It renders an `<a>` and navigates natively; it adds no ARIA. Native attributes such as
 * `href` fall through.
 *
 * @remarks With `asChild`, it merges onto a router link, which must render an `<a>`. An icon-only link needs a name:
 * give it `aria-label`.
 *
 * @example
 * <BreadcrumbLink href="/orders">Orders</BreadcrumbLink>
 *
 * @example
 * <BreadcrumbLink as-child><RouterLink to="/orders">Orders</RouterLink></BreadcrumbLink>
 *
 * @cckPart link
 */
export interface BreadcrumbLinkProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class and ARIA. It is
   * ignored with `asChild`.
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
   * child keeps its own props and gets the class and the ARIA attributes of the part. When not set, the part renders
   * its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The current page, as text. It renders a `<span>` with `aria-current="page"`, always. It is not a link and takes
 * no focus.
 *
 * @remarks A current page that stays a link is a `BreadcrumbLink` with your own `aria-current="page"`.
 *
 * @example
 * <BreadcrumbPage>Order 1042</BreadcrumbPage>
 *
 * @cckPart page
 */
export interface BreadcrumbPageProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class and ARIA. It is
   * ignored with `asChild`.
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
   * child keeps its own props and gets the class and the ARIA attributes of the part. When not set, the part renders
   * its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The mark between two items. It renders an `<li>` with `aria-hidden="true"`, because only an `li` may sit in an
 * `ol`. Your content replaces the default icon; with none, it draws the icon the theme names, else `chevron-right`.
 *
 * @remarks Keep the element an `li`: with `as` or `asChild`, the replacement must stay an `li`.
 *
 * @example
 * <BreadcrumbSeparator />
 *
 * @example
 * <BreadcrumbSeparator>/</BreadcrumbSeparator>
 *
 * @cckPart separator
 */
export interface BreadcrumbSeparatorProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class and ARIA. It is
   * ignored with `asChild`.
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
   * child keeps its own props and gets the class and the ARIA attributes of the part. When not set, the part renders
   * its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The mark for pages you left out. It renders a `<span>` with `aria-hidden="true"`. Your content replaces the default
 * icon; with none, it draws the icon the theme names, else `more`.
 *
 * It is decorative: put it inside your own control (a Menu trigger) that carries the name, so the hidden pages
 * stay reachable.
 *
 * @example
 * <BreadcrumbItem><BreadcrumbEllipsis /></BreadcrumbItem>
 *
 * @cckPart ellipsis
 */
export interface BreadcrumbEllipsisProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class and ARIA. It is
   * ignored with `asChild`.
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
   * child keeps its own props and gets the class and the ARIA attributes of the part. When not set, the part renders
   * its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}
