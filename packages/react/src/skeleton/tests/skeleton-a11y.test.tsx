// @vitest-environment jsdom
import { cleanup, isInaccessible, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { Skeleton } from '../index';

afterEach(cleanup);

describe('Skeleton accessibility', () => {
  it.each([
    ['alone', <Skeleton key="a" />],
    [
      'in a busy region with a status',
      <section key="b" aria-busy="true" aria-label="Order">
        <p role="status">Loading the order</p>
        <Skeleton />
        <Skeleton />
      </section>,
    ],
    [
      'inside a heading and a button',
      <div key="c">
        <h2>
          Order <Skeleton />
        </h2>
        <button type="button">
          Save <Skeleton />
        </button>
      </div>,
    ],
  ])('has no axe violations: %s', async (_name, ui) => {
    const { container } = render(ui);
    expect((await axe(container)).violations).toEqual([]);
  });

  it('is hidden from the accessibility tree and has no role or tabindex', () => {
    render(<Skeleton data-testid="s" />);
    const element = screen.getByTestId('s');
    expect(element.getAttribute('aria-hidden')).toBe('true');
    expect(isInaccessible(element)).toBe(true);
    expect(element.getAttribute('role')).toBeNull();
    expect(element.getAttribute('tabindex')).toBeNull();
  });

  it('is not tabbable', async () => {
    render(
      <>
        <button type="button">First</button>
        <Skeleton />
        <button type="button">Second</button>
      </>,
    );
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe('First');
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe('Second');
  });
});
