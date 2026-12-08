// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { breadcrumbAnatomy } from '@cocokits/machines/breadcrumb';
import { Breadcrumb, BreadcrumbPage, BreadcrumbSeparator } from '../index';
import { Trail } from './fixtures';

afterEach(cleanup);

const { classes } = breadcrumbAnatomy;
const attributeNames = (element: Element): string[] => element.getAttributeNames().sort();

describe('Breadcrumb parts', () => {
  it('renders the seven parts on their elements with their classes and no extra attributes', () => {
    render(
      <Breadcrumb.Root data-testid="root">
        <Breadcrumb.List data-testid="list">
          <Breadcrumb.Item data-testid="item">
            <Breadcrumb.Link href="/x" data-testid="link">
              X
            </Breadcrumb.Link>
            <Breadcrumb.Ellipsis data-testid="ellipsis">..</Breadcrumb.Ellipsis>
          </Breadcrumb.Item>
          <Breadcrumb.Separator data-testid="separator">/</Breadcrumb.Separator>
          <Breadcrumb.Item>
            <Breadcrumb.Page data-testid="page">Y</Breadcrumb.Page>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>,
    );
    const expected = [
      ['root', 'NAV', classes.root, ['aria-label', 'class', 'data-testid']],
      ['list', 'OL', classes.list, ['class', 'data-testid']],
      ['item', 'LI', classes.item, ['class', 'data-testid']],
      ['link', 'A', classes.link, ['class', 'data-testid', 'href']],
      ['page', 'SPAN', classes.page, ['aria-current', 'class', 'data-testid']],
      ['separator', 'LI', classes.separator, ['aria-hidden', 'class', 'data-testid']],
      ['ellipsis', 'SPAN', classes.ellipsis, ['aria-hidden', 'class', 'data-testid']],
    ] as const;
    for (const [id, tag, className, attributes] of expected) {
      const element = screen.getByTestId(id);
      expect(element.tagName, id).toBe(tag);
      expect(element.className, id).toBe(className);
      expect(attributeNames(element), id).toEqual([...attributes]);
    }
    expect(classes).toEqual({
      root: 'cck-breadcrumb',
      list: 'cck-breadcrumb__list',
      item: 'cck-breadcrumb__item',
      link: 'cck-breadcrumb__link',
      page: 'cck-breadcrumb__page',
      separator: 'cck-breadcrumb__separator',
      ellipsis: 'cck-breadcrumb__ellipsis',
    });
  });

  it('nests the list in the root and the items and separators in the list', () => {
    render(<Trail />);
    const root = screen.getByRole('navigation');
    expect([...root.children].map((child) => child.className)).toEqual([classes.list]);
    const list = root.firstElementChild;
    expect([...(list?.children ?? [])].map((child) => child.className)).toEqual([
      classes.item,
      classes.separator,
      classes.item,
      classes.separator,
      classes.item,
    ]);
  });

  it('keeps the author class, id and title next to the part class', () => {
    render(
      <Breadcrumb.Root className="mine" id="r" title="t">
        <Breadcrumb.List className="mine" id="l" title="t" />
      </Breadcrumb.Root>,
    );
    for (const id of ['r', 'l']) {
      const element = document.getElementById(id);
      expect(element?.className.split(' ')).toContain('mine');
      expect(element?.getAttribute('title')).toBe('t');
    }
    expect(document.getElementById('r')?.className).toBe(`${classes.root} mine`);
  });

  it('marks the page with aria-current and never lets the author replace it', () => {
    render(<BreadcrumbPage aria-current="false">Here</BreadcrumbPage>);
    expect(screen.getByText('Here').getAttribute('aria-current')).toBe('page');
  });

  it('renders a part alone, without a root', () => {
    render(<BreadcrumbSeparator data-testid="alone">/</BreadcrumbSeparator>);
    expect(screen.getByTestId('alone').className).toBe(classes.separator);
  });

  it('keeps the link free of ARIA, and an author aria-current stays', () => {
    render(
      <Breadcrumb.Link href="/x" aria-current="page">
        X
      </Breadcrumb.Link>,
    );
    expect(attributeNames(screen.getByRole('link')).sort()).toEqual(['aria-current', 'class', 'href']);
  });
});

describe('Breadcrumb name of the landmark', () => {
  const rows = [
    ['nothing', {}, 'Breadcrumb', null],
    ['aria-label', { 'aria-label': 'Folder path' }, 'Folder path', null],
    ['aria-labelledby', { 'aria-labelledby': 'where' }, null, 'where'],
    ['both', { 'aria-label': 'Folder path', 'aria-labelledby': 'where' }, 'Folder path', 'where'],
    ['empty aria-label', { 'aria-label': '' }, 'Breadcrumb', null],
  ] as const;

  it.each(rows)('%s', (_name, props, label, labelledBy) => {
    render(<Trail {...props} />);
    const nav = screen.getByRole('navigation');
    expect(nav.getAttribute('aria-label')).toBe(label);
    expect(nav.getAttribute('aria-labelledby')).toBe(labelledBy);
    expect(nav.hasAttribute('labels')).toBe(false);
  });

  it('changes the rendered attributes in place', () => {
    const { rerender } = render(<Trail />);
    const nav = screen.getByRole('navigation');
    rerender(<Trail aria-label="One" />);
    expect(screen.getByRole('navigation')).toBe(nav);
    expect(nav.getAttribute('aria-label')).toBe('One');
    rerender(<Trail aria-labelledby="x" />);
    expect(nav.getAttribute('aria-label')).toBeNull();
    expect(nav.getAttribute('aria-labelledby')).toBe('x');
    rerender(<Trail labels={{ root: 'Brot' }} />);
    expect(nav.getAttribute('aria-label')).toBe('Brot');
    expect(nav.getAttribute('aria-labelledby')).toBeNull();
  });
});
