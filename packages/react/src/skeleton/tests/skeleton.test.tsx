// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Skeleton } from '../index';

afterEach(cleanup);

describe('Skeleton', () => {
  it('renders an empty span with the class and aria-hidden true', () => {
    render(<Skeleton data-testid="s" />);
    const element = screen.getByTestId('s');
    expect(element.tagName).toBe('SPAN');
    expect(element.className).toBe('cck-skeleton');
    expect(element.getAttribute('aria-hidden')).toBe('true');
    expect(element.childNodes.length).toBe(0);
    expect(element.getAttribute('role')).toBeNull();
  });

  it('replaces an author aria-hidden by true', () => {
    render(<Skeleton data-testid="s" aria-hidden="false" />);
    expect(screen.getByTestId('s').getAttribute('aria-hidden')).toBe('true');
  });

  it('adds the author class and keeps id, style, hidden and data attributes', () => {
    render(<Skeleton data-testid="s" className="mine" id="x" style={{ width: 40 }} hidden data-extra="1" />);
    const element = screen.getByTestId('s');
    expect(element.className).toBe('cck-skeleton mine');
    expect(element.id).toBe('x');
    expect(element.style.width).toBe('40px');
    expect(element.hidden).toBe(true);
    expect(element.getAttribute('data-extra')).toBe('1');
  });

  it('forwards the ref to the span', () => {
    const ref = createRef<HTMLSpanElement>();
    render(<Skeleton ref={ref} />);
    expect(ref.current?.tagName).toBe('SPAN');
  });

  it('has a displayName', () => {
    expect(Skeleton.displayName).toBe('Skeleton');
  });
});
