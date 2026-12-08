// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { defineComponent, h, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbRoot,
  BreadcrumbSeparator,
} from '../index';
import { mountView, pick } from './fixtures';

afterEach(cleanup);

interface PartCase {
  readonly name: string;
  readonly part: (props: Record<string, unknown>, children: () => VNode) => VNode;
  readonly selector: string;
  readonly as: string;
  readonly attrs: readonly string[];
}

const cases: readonly PartCase[] = [
  {
    name: 'root',
    part: (props, children) => h(BreadcrumbRoot, props, children),
    selector: '.cck-breadcrumb',
    as: 'div',
    attrs: ['aria-label'],
  },
  {
    name: 'list',
    part: (props, children) => h(BreadcrumbList, props, children),
    selector: '.cck-breadcrumb__list',
    as: 'ul',
    attrs: [],
  },
  {
    name: 'item',
    part: (props, children) => h(BreadcrumbItem, props, children),
    selector: '.cck-breadcrumb__item',
    as: 'div',
    attrs: [],
  },
  {
    name: 'link',
    part: (props, children) => h(BreadcrumbLink, props, children),
    selector: '.cck-breadcrumb__link',
    as: 'button',
    attrs: [],
  },
  {
    name: 'page',
    part: (props, children) => h(BreadcrumbPage, props, children),
    selector: '.cck-breadcrumb__page',
    as: 'strong',
    attrs: ['aria-current'],
  },
  {
    name: 'separator',
    part: (props, children) => h(BreadcrumbSeparator, props, children),
    selector: '.cck-breadcrumb__separator',
    as: 'div',
    attrs: ['aria-hidden'],
  },
  {
    name: 'ellipsis',
    part: (props, children) => h(BreadcrumbEllipsis, props, children),
    selector: '.cck-breadcrumb__ellipsis',
    as: 'em',
    attrs: ['aria-hidden'],
  },
];

describe.each(cases)('Breadcrumb $name as and asChild', ({ part, selector, as, attrs }) => {
  it('renders the tag given to as, with the class and ARIA', () => {
    const { container } = mountView(() => part({ as, id: 'x' }, () => h('span', 'text')));
    const element = pick(container, selector);
    expect(element.tagName).toBe(as.toUpperCase());
    expect(element.id).toBe('x');
    for (const name of attrs) expect(element.hasAttribute(name), name).toBe(true);
  });

  it('asChild merges the class and ARIA onto the child and keeps its own class', () => {
    const { container } = mountView(() => part({ asChild: true }, () => h(as, { class: 'own', id: 'child' }, 'text')));
    const element = pick(container, selector);
    expect(element.tagName).toBe(as.toUpperCase());
    expect(element.id).toBe('child');
    expect(element.classList.contains('own')).toBe(true);
    for (const name of attrs) expect(element.hasAttribute(name), name).toBe(true);
  });
});

describe('Breadcrumb link merged onto a link component', () => {
  it('gives a router-like link the class and href', () => {
    const RouterLink = defineComponent({
      props: { to: { type: String, required: true } },
      setup:
        (props, { slots, attrs }) =>
        () =>
          h('a', { ...attrs, href: props.to }, slots.default?.()),
    });
    const { container } = mountView(() =>
      h(BreadcrumbLink, { asChild: true }, () => h(RouterLink, { to: '/orders' }, () => 'Orders')),
    );
    const link = pick(container, '.cck-breadcrumb__link');
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/orders');
  });

  it('keeps the icon of an empty separator and ellipsis with asChild', () => {
    const { container } = mountView(() => [
      h(BreadcrumbSeparator, { asChild: true }, () => h('li')),
      h(BreadcrumbEllipsis, { asChild: true }, () => h('span')),
    ]);
    expect(container.querySelectorAll('.cck-svg-icon')).toHaveLength(2);
  });
});
