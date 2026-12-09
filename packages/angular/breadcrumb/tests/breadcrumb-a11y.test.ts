import { render, screen } from '@testing-library/angular';
import { breadcrumbMeta } from '@cocokits/machines/breadcrumb';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { CckBreadcrumbImports } from '../index';
import { TRAIL } from './fixtures';

const imports = [...CckBreadcrumbImports];

const PLAIN = `
  <nav cckBreadcrumb>
    <ol cckBreadcrumbList>
      <li cckBreadcrumbItem><a cckBreadcrumbLink href="/">Home</a></li>
      <li cckBreadcrumbSeparator></li>
      <li cckBreadcrumbItem><a cckBreadcrumbLink href="/orders">Orders</a></li>
      <li cckBreadcrumbSeparator></li>
      <li cckBreadcrumbItem><cck-breadcrumb-page>Order</cck-breadcrumb-page></li>
    </ol>
  </nav>`;

describe('Breadcrumb accessibility', () => {
  it('is one navigation named "Breadcrumb" with one list item per item', async () => {
    await render(PLAIN, { imports });
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(document.querySelector('cck-breadcrumb-page')?.getAttribute('aria-current')).toBe('page');
    expect(breadcrumbMeta.keyboard).toEqual([]);
  });

  it('has no axe violations', async () => {
    const { container } = await render(PLAIN, { imports });
    expect((await axe(container)).violations).toEqual([]);
  });

  it('has no axe violations with the ellipsis in a named button', async () => {
    const { container } = await render(TRAIL, { imports });
    expect((await axe(container)).violations).toEqual([]);
    expect(screen.getByRole('button', { name: 'Show 2 hidden pages' })).toBeTruthy();
  });
});
