// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { collapsibleMeta } from '@cocokits/machines/collapsible';
import { drawnIconsIn, withPartIcons } from '../../internal/tests/part-icon-fixtures';
import { Example } from './fixtures';

afterEach(cleanup);

describe('Collapsible accessibility (axe)', () => {
  it('has no violations when closed and when open', async () => {
    const { container } = render(<Example />);
    expect((await axe(container)).violations).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect((await axe(container)).violations).toEqual([]);
  });

  it('has no violations when disabled, closed and open', async () => {
    const first = render(<Example disabled />);
    expect((await axe(first.container)).violations).toEqual([]);
    first.unmount();
    const second = render(<Example disabled defaultOpen />);
    expect((await axe(second.container)).violations).toEqual([]);
  });

  it('has no violations with force-mounted closed content and a theme icon', async () => {
    const { container } = render(withPartIcons(<Example forceMount />));
    expect(drawnIconsIn(container)).toContain('chevron-down');
    expect((await axe(container)).violations).toEqual([]);
  });

  it('follows the APG disclosure pattern: a button with aria-expanded and no role on the content', () => {
    render(<Example defaultOpen />);
    const button = screen.getByRole('button', { name: 'Details' });
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById(button.getAttribute('aria-controls') ?? '')?.hasAttribute('role')).toBe(false);
    expect(collapsibleMeta.apg).toContain('/patterns/disclosure/');
  });
});
