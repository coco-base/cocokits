// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createElement, createRef, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { breadcrumbAnatomy } from '@cocokits/machines/breadcrumb';
import { Breadcrumb, type BreadcrumbRenderProps } from '../index';

afterEach(cleanup);

const { classes } = breadcrumbAnatomy;

type Case = readonly [
  string,
  string,
  string,
  (render: ReactElement | ((props: BreadcrumbRenderProps) => ReactElement)) => ReactElement,
  Record<string, string>,
];

const cases: readonly Case[] = [
  [
    'root',
    'section',
    classes.root,
    (r) => <Breadcrumb.Root data-testid="p" render={r} />,
    { 'aria-label': 'Breadcrumb' },
  ],
  ['list', 'ul', classes.list, (r) => <Breadcrumb.List data-testid="p" render={r} />, {}],
  ['item', 'div', classes.item, (r) => <Breadcrumb.Item data-testid="p" render={r} />, {}],
  ['link', 'button', classes.link, (r) => <Breadcrumb.Link data-testid="p" render={r} />, {}],
  ['page', 'strong', classes.page, (r) => <Breadcrumb.Page data-testid="p" render={r} />, { 'aria-current': 'page' }],
  [
    'separator',
    'div',
    classes.separator,
    (r) => <Breadcrumb.Separator data-testid="p" render={r} />,
    { 'aria-hidden': 'true' },
  ],
  [
    'ellipsis',
    'em',
    classes.ellipsis,
    (r) => <Breadcrumb.Ellipsis data-testid="p" render={r} />,
    { 'aria-hidden': 'true' },
  ],
];

describe('Breadcrumb render prop', () => {
  it.each(cases)(
    '%s: the element form replaces the element and keeps class, ARIA and its own props',
    (_part, tag, className, make, aria) => {
      const own = createRef<HTMLElement>();
      render(make(createElement(tag, { ref: own, className: 'mine', id: 'own' })));
      const element = screen.getByTestId('p');
      expect(element.tagName).toBe(tag.toUpperCase());
      expect(element.className).toBe(`${className} mine`);
      expect(element.id).toBe('own');
      expect(own.current).toBe(element);
      for (const [name, value] of Object.entries(aria)) expect(element.getAttribute(name)).toBe(value);
    },
  );

  it.each(cases)(
    '%s: the function form receives class, ARIA, ref and children',
    (_part, tag, className, make, aria) => {
      let seen: BreadcrumbRenderProps | undefined;
      render(
        make((props) => {
          seen = props;
          const { ref, ...rest } = props;
          return createElement(tag, { ...rest, ref });
        }),
      );
      expect(seen?.className).toBe(className);
      expect(typeof seen?.ref).toBe('function');
      expect(screen.getByTestId('p').tagName).toBe(tag.toUpperCase());
      for (const [name, value] of Object.entries(aria)) expect(screen.getByTestId('p').getAttribute(name)).toBe(value);
    },
  );

  it('keeps the children and the ref of a part rendered by a link component', () => {
    const ref = createRef<HTMLAnchorElement>();
    function RouterLink({ to, ...rest }: { to: string; className?: string; children?: React.ReactNode }) {
      return <a href={to} {...rest} />;
    }
    render(
      <Breadcrumb.Link ref={ref} render={<RouterLink to="/orders" />}>
        Orders
      </Breadcrumb.Link>,
    );
    const link = screen.getByRole('link', { name: 'Orders' });
    expect(link.className).toBe(classes.link);
    expect(link.getAttribute('href')).toBe('/orders');
    expect(ref.current).toBe(link);
  });
});
