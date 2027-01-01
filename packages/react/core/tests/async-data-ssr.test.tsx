// @vitest-environment node
import { useRef, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAsyncData, useLoadingAnnouncer } from '../src/index';

function City({ items }: { readonly items: readonly string[] | Promise<readonly string[]> }): ReactElement {
  const ref = useRef<HTMLInputElement>(null);
  const { data, loading } = useAsyncData({ input: items });
  const described = useLoadingAnnouncer({
    ref,
    loading,
    descriptionId: 'city-loading',
    description: 'Loading…',
    announcement: (name) => `${name}: loading`,
  });
  return (
    <label>
      City
      <input
        ref={ref}
        placeholder={data?.join()}
        aria-busy={loading || undefined}
        aria-describedby={described ? 'city-loading' : undefined}
      />
    </label>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('the data loading hooks on the server', () => {
  it('have no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('render a Promise as loading, follow nothing, and create no description, region or timer', () => {
    const items = Promise.resolve(['Berlin']);
    const then = vi.spyOn(items, 'then');
    const html = renderToString(<City items={items} />);
    expect(html).toBe('<label>City<input aria-busy="true"/></label>');
    expect(then).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('render a value at once', () => {
    expect(renderToString(<City items={['Berlin']} />)).toBe('<label>City<input placeholder="Berlin"/></label>');
  });
});
