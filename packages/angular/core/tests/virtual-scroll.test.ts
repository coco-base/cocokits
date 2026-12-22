import { Component, ElementRef, inject, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { injectVirtualScroll } from '../src/index';
import { must } from './queries';

const VIEWPORT = 100;

@Component({
  selector: 'test-list',
  template: `
    <div class="box" [attr.data-count]="count()">
      <div class="items">
        @for (index of list.renderedWindow().indexes; track index) {
          <p class="item" [attr.data-index]="index"></p>
        }
      </div>
    </div>
  `,
})
class TestList {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly count = signal(1000);
  readonly list = injectVirtualScroll({
    getScrollElement: () => this.host.querySelector<HTMLElement>('.box'),
    getItemsElement: () => this.host.querySelector<HTMLElement>('.items'),
    getCount: () => this.count(),
    itemSize: 20,
    overscan: 1,
    initialViewportSize: VIEWPORT,
  });
}

@Component({
  imports: [TestList],
  template: `@if (shown()) {
    <test-list />
  }`,
})
class Host {
  readonly shown = signal(true);
}

async function mount(): Promise<{ fixture: ComponentFixture<Host>; list: TestList; box: HTMLElement }> {
  const fixture = TestBed.createComponent(Host);
  const box = (): HTMLElement => must((fixture.nativeElement as HTMLElement).querySelector('.box'));
  await fixture.whenStable();
  const debug = fixture.debugElement.query((node) => node.componentInstance instanceof TestList);
  return { fixture, list: debug.componentInstance as TestList, box: box() };
}

const indexes = (fixture: ComponentFixture<Host>): number[] =>
  Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.item')).map((item) =>
    Number(item.getAttribute('data-index')),
  );

afterEach(() => {
  TestBed.resetTestingModule();
});

describe('injectVirtualScroll', () => {
  it('renders the window of offset 0 with the initial viewport size', async () => {
    const { fixture, list } = await mount();
    expect(list.list.renderedWindow().range).toEqual({ start: 0, end: 6 });
    expect(indexes(fixture)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(list.list.renderedWindow().spaceAfter).toBe((1000 - 6) * 20);
  });

  it('creates the instance after the render and scrolls to an index', async () => {
    const { fixture, list, box } = await mount();
    Object.defineProperty(box, 'clientHeight', { get: () => VIEWPORT });
    const items = must(box.querySelector<HTMLElement>('.items'));
    items.getBoundingClientRect = () => ({ top: -box.scrollTop }) as DOMRect;
    box.getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
    list.list.scrollToIndex(500, 'start');
    await fixture.whenStable();
    expect(box.scrollTop).toBe(10_000);
    expect(indexes(fixture)).toEqual([499, 500, 501, 502, 503, 504, 505]);
    expect(box.style.overflowAnchor).toBe('none');
  });

  it('reads the count on every computation', async () => {
    const { fixture, list } = await mount();
    list.count.set(3);
    await fixture.whenStable();
    expect(list.list.renderedWindow().range).toEqual({ start: 0, end: 3 });
    expect(indexes(fixture)).toEqual([0, 1, 2]);
  });

  it('destroys the instance with the host', async () => {
    const { fixture, list, box } = await mount();
    const binding = list.list;
    fixture.componentInstance.shown.set(false);
    await fixture.whenStable();
    expect(box.style.overflowAnchor).toBe('');
    const before = binding.renderedWindow();
    binding.scrollToIndex(500, 'start');
    expect(binding.renderedWindow()).toBe(before);
    expect(box.scrollTop).toBe(0);
  });
});
