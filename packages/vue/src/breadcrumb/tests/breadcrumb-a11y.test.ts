// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { collapsedTrail, mountView, trail } from './fixtures';

afterEach(cleanup);

describe('Breadcrumb accessibility', () => {
  it('has one navigation named "Breadcrumb"', () => {
    mountView(() => trail());
    expect(screen.getAllByRole('navigation')).toHaveLength(1);
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeDefined();
  });

  it('counts only the real items: separators are hidden', () => {
    mountView(() => trail());
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('marks the page as the current page', () => {
    mountView(() => trail());
    expect(screen.getByText('Order 1042').getAttribute('aria-current')).toBe('page');
  });

  it('names a button around the ellipsis by its own aria-label', () => {
    mountView(() => collapsedTrail());
    expect(screen.getByRole('button', { name: 'Show 2 hidden pages' })).toBeDefined();
  });

  it.each([
    ['a trail', trail],
    ['a trail with the ellipsis in a button', collapsedTrail],
  ])('has no axe violations: %s', async (_name, make) => {
    const { container } = mountView(() => make());
    expect((await axe(container)).violations).toEqual([]);
  });

  it('tabs from link to link and skips the page and the separators', async () => {
    mountView(() => trail());
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe('Home');
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe('Orders');
    await userEvent.tab();
    expect(document.activeElement).toBe(document.body);
  });
});
