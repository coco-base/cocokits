// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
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
import { mountView, pick, trail } from './fixtures';

afterEach(cleanup);

const forbidden = (element: Element): string[] =>
  element
    .getAttributeNames()
    .filter((name) => ['tabindex', 'style', 'role'].includes(name) || name.startsWith('data-'));

describe('Breadcrumb parts', () => {
  it('renders the seven parts on their elements with their classes', () => {
    const { container } = mountView(() =>
      h(BreadcrumbRoot, null, () =>
        h(BreadcrumbList, null, () => [
          h(BreadcrumbItem, null, () => [h(BreadcrumbLink, { href: '/' }, () => 'Home'), h(BreadcrumbEllipsis)]),
          h(BreadcrumbSeparator),
          h(BreadcrumbItem, null, () => h(BreadcrumbPage, null, () => 'Now')),
        ]),
      ),
    );
    const expected: readonly [string, string][] = [
      ['.cck-breadcrumb', 'NAV'],
      ['.cck-breadcrumb__list', 'OL'],
      ['.cck-breadcrumb__item', 'LI'],
      ['.cck-breadcrumb__link', 'A'],
      ['.cck-breadcrumb__page', 'SPAN'],
      ['.cck-breadcrumb__separator', 'LI'],
      ['.cck-breadcrumb__ellipsis', 'SPAN'],
    ];
    for (const [selector, tag] of expected) {
      const part = pick(container, selector);
      expect(part.tagName, selector).toBe(tag);
      expect(forbidden(part), selector).toEqual([]);
    }
  });

  it('nests the list in the root and the items and separators in the list', () => {
    const { container } = mountView(() => trail());
    const list = pick(container, '.cck-breadcrumb__list');
    expect(list.parentElement).toBe(pick(container, '.cck-breadcrumb'));
    expect([...list.children].map((child) => child.className)).toEqual([
      'cck-breadcrumb__item',
      'cck-breadcrumb__separator',
      'cck-breadcrumb__item',
      'cck-breadcrumb__separator',
      'cck-breadcrumb__item',
    ]);
    expect(pick(container, '.cck-breadcrumb__link').parentElement?.className).toBe('cck-breadcrumb__item');
    expect(pick(container, '.cck-breadcrumb__page').parentElement?.className).toBe('cck-breadcrumb__item');
  });

  it('keeps the author class, id and title beside the part class, and passes href', () => {
    const { container } = mountView(() =>
      h(BreadcrumbRoot, { id: 'r', class: 'mine', title: 't' }, () =>
        h(BreadcrumbList, { id: 'l', class: 'mine' }, () =>
          h(BreadcrumbItem, { id: 'i', class: 'mine' }, () => [
            h(BreadcrumbLink, { id: 'k', class: 'mine', title: 'k', href: '/x' }, () => 'X'),
            h(BreadcrumbPage, { id: 'p', class: 'mine', title: 'p' }),
            h(BreadcrumbSeparator, { id: 's', class: 'mine' }),
            h(BreadcrumbEllipsis, { id: 'e', class: 'mine' }),
          ]),
        ),
      ),
    );
    for (const [id, className] of [
      ['r', 'cck-breadcrumb'],
      ['l', 'cck-breadcrumb__list'],
      ['i', 'cck-breadcrumb__item'],
      ['k', 'cck-breadcrumb__link'],
      ['p', 'cck-breadcrumb__page'],
      ['s', 'cck-breadcrumb__separator'],
      ['e', 'cck-breadcrumb__ellipsis'],
    ] as const) {
      const part = pick(container, `#${id}`);
      expect(part.classList.contains(className), id).toBe(true);
      expect(part.classList.contains('mine'), id).toBe(true);
    }
    expect(pick(container, '#k').getAttribute('href')).toBe('/x');
    expect(pick(container, '#k').title).toBe('k');
  });

  it('renders a part alone, with its class', () => {
    const { container } = mountView(() => [
      h(BreadcrumbLink, { href: '/' }, () => 'Home'),
      h(BreadcrumbPage, null, () => 'Now'),
      h(BreadcrumbSeparator),
    ]);
    expect(pick(container, '.cck-breadcrumb__link').textContent).toBe('Home');
    expect(pick(container, '.cck-breadcrumb__page').getAttribute('aria-current')).toBe('page');
    expect(pick(container, '.cck-breadcrumb__separator').getAttribute('aria-hidden')).toBe('true');
  });

  it('always sets aria-current on the page, even when the author sets another value', () => {
    const { container } = mountView(() => h(BreadcrumbPage, { 'aria-current': 'step' }, () => 'Now'));
    expect(pick(container, '.cck-breadcrumb__page').getAttribute('aria-current')).toBe('page');
  });

  it('adds no ARIA to the link and keeps the author aria-current', () => {
    const { container } = mountView(() => [
      h(BreadcrumbLink, { href: '/a' }, () => 'A'),
      h(BreadcrumbLink, { href: '/b', 'aria-current': 'page', id: 'b' }, () => 'B'),
    ]);
    const [plain] = container.querySelectorAll('.cck-breadcrumb__link');
    expect(plain.getAttributeNames().filter((name) => name.startsWith('aria-'))).toEqual([]);
    expect(pick(container, '#b').getAttribute('aria-current')).toBe('page');
  });
});

describe('Breadcrumb name of the landmark', () => {
  const nav = (container: Element): HTMLElement => pick(container, '.cck-breadcrumb');

  it.each<[string, Record<string, unknown>, string | null, string | null]>([
    ['nothing', {}, 'Breadcrumb', null],
    ['aria-label', { 'aria-label': 'Folder path' }, 'Folder path', null],
    ['aria-labelledby', { 'aria-labelledby': 'where' }, null, 'where'],
    ['both', { 'aria-label': 'Folder path', 'aria-labelledby': 'where' }, 'Folder path', 'where'],
    ['an empty aria-label', { 'aria-label': '' }, 'Breadcrumb', null],
  ])('follows the name table for %s', (_name, props, label, labelledby) => {
    const { container } = mountView(() => trail(props));
    expect(nav(container).getAttribute('aria-label')).toBe(label);
    expect(nav(container).getAttribute('aria-labelledby')).toBe(labelledby);
  });

  it('changes the rendered attributes in place when aria-label, aria-labelledby or labels change', async () => {
    const label = ref<string | undefined>(undefined);
    const labelledby = ref<string | undefined>(undefined);
    const labels = ref<{ root: string } | undefined>(undefined);
    const { container } = mountView(() =>
      trail({ 'aria-label': label.value, 'aria-labelledby': labelledby.value, labels: labels.value }),
    );
    const root = nav(container);
    expect(root.getAttribute('aria-label')).toBe('Breadcrumb');
    labels.value = { root: 'Brotkrumen' };
    await nextTick();
    expect(root.getAttribute('aria-label')).toBe('Brotkrumen');
    label.value = 'Folder path';
    await nextTick();
    expect(root.getAttribute('aria-label')).toBe('Folder path');
    label.value = undefined;
    labelledby.value = 'where';
    await nextTick();
    expect(root.getAttribute('aria-label')).toBeNull();
    expect(root.getAttribute('aria-labelledby')).toBe('where');
    expect(nav(container)).toBe(root);
  });
});
