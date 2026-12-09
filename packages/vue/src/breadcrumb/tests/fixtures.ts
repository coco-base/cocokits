import { h, type VNode } from 'vue';
import { defineThemeConfig, type ThemeConfig } from '@cocokits/shared';
import {
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbRoot,
  BreadcrumbSeparator,
} from '../index';

export { mountView, pick, view } from '../../internal/tests/mount-helpers';

/** A theme that names no option and no icon for the Breadcrumb, as the cocokits theme does. */
export const bareThemeConfig: ThemeConfig = defineThemeConfig({ name: 'bare', components: { breadcrumb: {} } });

/** A trail of three items and two separators: two links and the page. */
export function trail(rootProps: Record<string, unknown> = {}): VNode {
  return h(BreadcrumbRoot, rootProps, () =>
    h(BreadcrumbList, null, () => [
      h(BreadcrumbItem, null, () => h(BreadcrumbLink, { href: '/' }, () => 'Home')),
      h(BreadcrumbSeparator),
      h(BreadcrumbItem, null, () => h(BreadcrumbLink, { href: '/orders' }, () => 'Orders')),
      h(BreadcrumbSeparator),
      h(BreadcrumbItem, null, () => h(BreadcrumbPage, null, () => 'Order 1042')),
    ]),
  );
}

/** A trail with an ellipsis inside a button that carries the name. */
export function collapsedTrail(): VNode {
  return h(BreadcrumbRoot, null, () =>
    h(BreadcrumbList, null, () => [
      h(BreadcrumbItem, null, () => h(BreadcrumbLink, { href: '/' }, () => 'Home')),
      h(BreadcrumbSeparator),
      h(BreadcrumbItem, null, () =>
        h('button', { type: 'button', 'aria-label': 'Show 2 hidden pages' }, h(BreadcrumbEllipsis)),
      ),
      h(BreadcrumbSeparator),
      h(BreadcrumbItem, null, () => h(BreadcrumbPage, null, () => 'Order 1042')),
    ]),
  );
}
