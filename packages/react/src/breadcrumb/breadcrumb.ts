import { BreadcrumbEllipsis } from './breadcrumb-ellipsis';
import { BreadcrumbItem } from './breadcrumb-item';
import { BreadcrumbLink } from './breadcrumb-link';
import { BreadcrumbList } from './breadcrumb-list';
import { BreadcrumbPage } from './breadcrumb-page';
import { BreadcrumbRoot } from './breadcrumb-root';
import { BreadcrumbSeparator } from './breadcrumb-separator';
import type {
  BreadcrumbEllipsisProps,
  BreadcrumbItemProps,
  BreadcrumbLinkProps,
  BreadcrumbListProps,
  BreadcrumbPageProps,
  BreadcrumbPart,
  BreadcrumbRootProps,
  BreadcrumbSeparatorProps,
} from './breadcrumb.types';

/** The shape of the {@link Breadcrumb} namespace. */
interface BreadcrumbNamespace {
  readonly Root: BreadcrumbPart<BreadcrumbRootProps>;
  readonly List: BreadcrumbPart<BreadcrumbListProps>;
  readonly Item: BreadcrumbPart<BreadcrumbItemProps>;
  readonly Link: BreadcrumbPart<BreadcrumbLinkProps>;
  readonly Page: BreadcrumbPart<BreadcrumbPageProps>;
  readonly Separator: BreadcrumbPart<BreadcrumbSeparatorProps>;
  readonly Ellipsis: BreadcrumbPart<BreadcrumbEllipsisProps>;
}

/**
 * The Breadcrumb parts as a namespace: `Breadcrumb.Root`, `List`, `Item`, `Link`, `Page`, `Separator` and
 * `Ellipsis`. A named navigation landmark with an ordered trail of links to the parent pages and the current page
 * last. You write every part.
 */
export const Breadcrumb: BreadcrumbNamespace = {
  Root: BreadcrumbRoot,
  List: BreadcrumbList,
  Item: BreadcrumbItem,
  Link: BreadcrumbLink,
  Page: BreadcrumbPage,
  Separator: BreadcrumbSeparator,
  Ellipsis: BreadcrumbEllipsis,
};
