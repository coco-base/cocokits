import { Component, effect, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { injectVirtualScroll } from '../src/index';
import { installLayout } from './virtual-layout';
import {
  cleanup,
  find,
  indexesIn,
  itemsOf,
  lengthOf,
  ParentBox,
  REAL,
  render,
  rowAt,
  seen,
  userScroll,
  whenStable,
} from './virtual-list';

let removeLayout: () => void = () => undefined;

beforeEach(() => {
  removeLayout = installLayout(() => REAL);
});

afterEach(() => {
  cleanup();
  removeLayout();
});

describe('injectVirtualScroll in its component tree', () => {
  it('attaches at the first render to a box of a parent component', async () => {
    const { container } = await render({ measured: true }, ParentBox);
    const box = find(container, '.box');
    expect(box.style.getPropertyValue('overflow-anchor')).toBe('none');
    expect(indexesIn(container)).toEqual([0, 1, 2, 3, 4]);
    await userScroll(box, 3200);
    expect(rowAt(container, 157).getBoundingClientRect().top).toBe(0);
  });

  it('renders once when the count grows, and not at all when nothing changed', async () => {
    const count = signal(50);
    const { container } = await render({ items: itemsOf(100), extra: { getCount: () => count() } });
    Object.assign(seen, { windows: [], reads: 0 });
    count.set(100);
    await whenStable();
    expect(seen.windows).toHaveLength(1);
    const { reads } = seen;
    // The same count again, and a render of the application.
    count.set(100);
    TestBed.tick();
    await whenStable();
    expect(seen.reads).toBe(reads);
    expect(lengthOf(container)).toBeGreaterThan(0);
  });

  it('asks for more when only the key of the last item is new', async () => {
    // No row reads the query.
    const query = signal('a');
    const onEndReached = vi.fn();
    const getKey = (index: number): string => `${query()} ${String(index)}`;
    await render({ items: itemsOf(3), extra: { onEndReached, getKey } });
    expect(onEndReached).toHaveBeenCalledTimes(1);
    query.set('b');
    await whenStable();
    expect(onEndReached).toHaveBeenCalledTimes(2);
  });

  it('follows a kept index that the template does not read', async () => {
    const active = signal(0);
    const { container } = await render({ extra: { getKeptIndexes: () => [active()] } });
    const shown = indexesIn(container);
    active.set(500);
    await whenStable();
    expect(indexesIn(container)).toEqual([...shown, 500]);
  });

  it('scrolls once when an effect of the app calls scrollToIndex', async () => {
    const count = signal(1000);
    await render({ extra: { getCount: () => count() } });
    const target = signal(5);
    const run = vi.fn(() => {
      seen.binding?.scrollToIndex(target(), 'start');
    });
    TestBed.runInInjectionContext(() => effect(run));
    await whenStable();
    count.set(999);
    await whenStable();
    expect(run).toHaveBeenCalledTimes(1);
    target.set(6);
    await whenStable();
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('asks for no key of an empty list', async () => {
    const getKey = vi.fn((index: number) => index);
    const { container, rerender } = await render({ items: [], extra: { getKey } });
    await rerender({ items: itemsOf(3), extra: { getKey } });
    expect(indexesIn(container)).toEqual([0, 1, 2]);
    await rerender({ items: [], extra: { getKey } });
    expect(indexesIn(container)).toEqual([]);
    expect(getKey).toHaveBeenCalled();
    expect(getKey).not.toHaveBeenCalledWith(-1);
  });

  it('reads an option that is a getter at each use', async () => {
    const active = signal(false);
    @Component({ template: `<p [hidden]="active()">{{ list.renderedWindow().indexes.join(' ') }}</p>` })
    class App {
      protected readonly active = active;
      protected readonly list = injectVirtualScroll({
        getScrollElement: () => null,
        getCount: () => 1000,
        itemSize: 20,
        get getKeptIndexes() {
          return active() ? () => [500] : undefined;
        },
      });
    }
    const { container } = await render({}, App);
    expect(container.textContent).toBe('0 1 2 3');
    active.set(true);
    await whenStable();
    expect(container.textContent).toBe('0 1 2 3 500');
  });
});
