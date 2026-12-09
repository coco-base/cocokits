// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { breadcrumbMeta } from '@cocokits/machines/breadcrumb';
import { Breadcrumb } from '../index';
import { Trail } from './fixtures';

afterEach(cleanup);

describe('Breadcrumb accessibility', () => {
  it('is one navigation named Breadcrumb whose list counts only the items', () => {
    render(<Trail />);
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.getByText('Order 42').getAttribute('aria-current')).toBe('page');
    expect(Object.values(breadcrumbMeta.roles).every((role) => role === null)).toBe(true);
  });

  it('has no axe violations', async () => {
    const { container } = render(<Trail />);
    expect((await axe(container)).violations).toEqual([]);
  });

  it('has no axe violations with the ellipsis inside a named button', async () => {
    const { container } = render(
      <Breadcrumb.Root aria-label="Folder path">
        <Breadcrumb.List>
          <Breadcrumb.Item>
            <Breadcrumb.Link href="/">Home</Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <button type="button" aria-label="Show 2 hidden pages">
              <Breadcrumb.Ellipsis />
            </button>
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Page>Here</Breadcrumb.Page>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>,
    );
    expect(screen.getByRole('button', { name: 'Show 2 hidden pages' })).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);
  });
});
